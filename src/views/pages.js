import { escapeHtml } from './layout.js';
import {
  VIRAL_PRODUCTS,
  STATUS_META,
  getPairCompatibility,
  makePairSlug,
  evaluateRoutine,
} from '../data/compatibilityEngine.js';

function formatEur(val) {
  return `${Number(val || 0).toFixed(2).replace('.', ',')} €`;
}

function pricePer10ml(price, vol) {
  const v = Number(vol) || 30;
  return (Number(price) / v) * 10;
}

export function makeBrandSlug(name) {
  return String(name || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/['’]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function buildBrandDirectory(dupes = []) {
  const map = new Map();
  const ensure = (brandName) => {
    const clean = String(brandName || '').trim();
    const slug = makeBrandSlug(clean);
    if (!slug) return null;
    if (!map.has(slug)) {
      map.set(slug, { slug, name: clean, asOriginal: [], asDupe: [], allDupes: [] });
    }
    return map.get(slug);
  };
  for (const d of dupes) {
    const orig = ensure(d.originalBrand);
    if (orig) {
      orig.asOriginal.push(d);
      if (!orig.allDupes.some((x) => x.slug === d.slug)) orig.allDupes.push(d);
    }
    const alt = ensure(d.dupeBrand);
    if (alt) {
      alt.asDupe.push(d);
      if (!alt.allDupes.some((x) => x.slug === d.slug)) alt.allDupes.push(d);
    }
  }
  return Array.from(map.values()).sort((a, b) => a.name.localeCompare(b.name, 'fr'));
}

export function computeDupeMetrics(dupe) {
  const orig10 = pricePer10ml(dupe.originalPrice, dupe.originalVolumeMl);
  const dupe10 = pricePer10ml(dupe.dupePrice, dupe.dupeVolumeMl);
  const savingsEur = Math.max(0, dupe.originalPrice - dupe.dupePrice);
  const savingsPct = orig10 > 0 ? Math.max(0, Math.round(((orig10 - dupe10) / orig10) * 100)) : 0;
  const priceRatio = dupe10 > 0 ? orig10 / dupe10 : 0;
  const ratioLabel =
    priceRatio >= 2
      ? `Prix ÷ ${priceRatio >= 10 ? Math.round(priceRatio) : priceRatio.toFixed(1).replace('.', ',')}`
      : '';
  const barDupePct = orig10 > 0 ? Math.min(100, Math.max(4, Math.round((dupe10 / orig10) * 100))) : 100;
  const totalVotes = (dupe.agreeCount || 0) + (dupe.disagreeCount || 0);
  const agreePct = totalVotes > 0 ? Math.round(((dupe.agreeCount || 0) / totalVotes) * 100) : 100;
  return { orig10, dupe10, savingsEur, savingsPct, priceRatio, ratioLabel, barDupePct, totalVotes, agreePct };
}

export function buildDupeFaq(dupe, active) {
  const m = computeDupeMetrics(dupe);
  const actName = active ? active.name : dupe.activeSlug;
  const timingText = active
    ? active.timing === 'matin'
      ? 'plutôt le matin'
      : active.timing === 'soir'
        ? 'plutôt le soir'
        : 'matin et/ou soir'
    : 'selon ta tolérance';
  return [
    {
      q: `Est-ce que ${dupe.dupeBrand} ${dupe.dupeName} est un vrai dupe de ${dupe.originalBrand} ${dupe.originalName} ?`,
      a: `Ils partagent une approche proche autour de l’actif ${actName} (score de similitude estimé à ${dupe.similarityScore} %, approuvé par ${m.agreePct} % des votes). ${dupe.keyDifferences}`,
    },
    {
      q: `Combien économises-tu vraiment au 10 ml ?`,
      a: `Ramené au 10 ml, ${dupe.originalBrand} revient à environ ${formatEur(m.orig10)} contre ${formatEur(m.dupe10)} pour ${dupe.dupeBrand}, soit -${m.savingsPct} % au 10 ml${m.ratioLabel ? ` (${m.ratioLabel})` : ''}. Prix indicatifs · prix et disponibilité en temps réel sur le site marchand.`,
    },
    {
      q: `Comment intégrer ce dupe dans ta routine ?`,
      a: `L’actif ${actName} s’utilise ${timingText}.${active?.photosensitizing ? ' Applique un SPF 30 à 50+ chaque matin.' : ''} Vérifie toujours la compatibilité avec tes autres sérums dans le vérificateur avant de superposer.`,
    },
    {
      q: `Où trouver ${dupe.dupeBrand} ${dupe.dupeName} facilement en France ?`,
      a: ['Aroma-Zone', 'CeraVe', 'The Ordinary', 'Byoma', 'Q+A'].includes(dupe.dupeBrand)
        ? `${dupe.dupeBrand} se trouve facilement en France (boutique officielle, parapharmacie, Sephora ou Amazon.fr) sans frais de douane. Sur Amazon, privilégie « Vendu et expédié par Amazon » pour plus de sérénité.`
        : `${dupe.dupeBrand} est disponible sur Amazon.fr, chez Sephora selon les références ou sur des boutiques européennes spécialisées. Privilégie toujours un vendeur expédiant depuis l’UE pour éviter les délais longs et la TVA à l’arrivée.`,
    },
  ];
}

export function buildActiveFaq(active) {
  const timingLabel =
    active.timing === 'matin' ? 'le matin' : active.timing === 'soir' ? 'le soir' : 'matin et soir';
  return [
    {
      q: `À quel moment appliquer ${active.name} ?`,
      a: `${active.name} s’applique idéalement ${timingLabel}. ${active.tips}`,
    },
    {
      q: `Quel dosage de ${active.name} choisir pour débuter ?`,
      a: `La concentration usuelle se situe autour de ${active.idealConcentration}. Commence doucement (2 à 3 fois par semaine si l’actif est puissant) et observe la réaction de ta peau.`,
    },
    {
      q: `Faut-il une crème solaire avec ${active.name} ?`,
      a: active.photosensitizing
        ? `Oui, ${active.name} est photosensibilisant : un SPF 30 à 50+ chaque matin est indispensable pour protéger ta peau et préserver les résultats.`
        : `Non, ${active.name} n’est pas photosensibilisant, mais un SPF quotidien reste recommandé pour protéger ta barrière cutanée et prévenir les taches.`,
    },
  ];
}

export function buildRoutineFaq(routine) {
  return [
    {
      q: `À qui s’adresse la routine « ${routine.title} » ?`,
      a: `Elle est pensée pour les peaux « ${routine.skinType} » avec un budget indicatif de ${routine.budget}. Les actifs choisis sont compatibles entre eux pour limiter les irritations.`,
    },
    {
      q: `En combien de temps vois-tu des résultats ?`,
      a: `L’hydratation et le confort s’améliorent souvent dès la première semaine. Pour la texture de peau, les imperfections ou les taches, compte en général 4 à 8 semaines d’utilisation régulière.`,
    },
    {
      q: `Faut-il absolument appliquer tous les produits dès le premier jour ?`,
      a: `Non : introduis un seul nouvel actif à la fois (tous les 5 à 7 jours) pour vérifier que ta peau le tolère bien, et garde un nettoyant doux ainsi qu’un SPF le matin.`,
    },
  ];
}

const DUPE_GROUP_MAP = new Map([
  ['Essence Lactée', 'Hydratation & Barrière'],
  ['Lotion Barrière', 'Hydratation & Barrière'],
  ['Crème Barrière', 'Hydratation & Barrière'],
  ['Sérum Hydratant', 'Hydratation & Barrière'],
  ['Hydratation Quotidienne', 'Hydratation & Barrière'],
  ['Soin Apaisant', 'Hydratation & Barrière'],
  ['Sérum Éclat', 'Éclat & Taches'],
  ['Sérum Glow', 'Éclat & Taches'],
  ['Sérum Anti-Taches', 'Éclat & Taches'],
  ['Soin Rougeurs', 'Éclat & Taches'],
  ['Sérum Ferments', 'Éclat & Taches'],
  ['Exfoliant Pores', 'Pores & Acides'],
  ['Sérum Pores & Sébum', 'Pores & Acides'],
  ['Exfoliant Doux', 'Pores & Acides'],
  ['Lotion Exfoliante', 'Pores & Acides'],
  ['Sérum Rétinal', 'Rétinol & Rétinal'],
  ['Sérum Rétinol', 'Rétinol & Rétinal'],
  ['Soin Peptides', 'Peptides & PDRN'],
  ['Soin PDRN', 'Peptides & PDRN'],
  ['Soin PDRN 2027', 'Peptides & PDRN'],
  ['Peptides de Cuivre', 'Peptides & PDRN'],
  ['Solaire Invisible', 'Solaire SPF'],
]);

const DUPE_GROUP_ORDER = [
  'Hydratation & Barrière',
  'Éclat & Taches',
  'Pores & Acides',
  'Rétinol & Rétinal',
  'Peptides & PDRN',
  'Solaire SPF',
  'Autres soins',
];

function getDupeFilterGroup(dupe) {
  return DUPE_GROUP_MAP.get(dupe?.category) || 'Autres soins';
}

function getToleranceBadge(active) {
  const w = Number(active?.irritationWeight ?? 0);
  if (w === 0) return { label: 'Peau sensible : Doux', tone: 'gentle' };
  if (w === 1) return { label: 'Tolérance : Modéré', tone: 'moderate' };
  return { label: 'Actif puissant : Progressif', tone: 'progressive' };
}

function getDupeTraitFlags(dupe, active) {
  const fragranceFree = dupe.slug !== 'estee-lauder-anr-vs-missha-time-revolution';
  const gentle = Boolean(fragranceFree && (active ? Number(active.irritationWeight) === 0 : false));
  const under15 = Number(dupe.dupePrice) < 15;
  return { fragranceFree, gentle, under15 };
}

function renderDupeVesselSvg(category) {
  const c = String(category || '').toLowerCase();
  let paths = '<path d="M10 3h4v3l1 2v11a2 2 0 01-2 2h-2a2 2 0 01-2-2V8l1-2V3z"/><path d="M9 12h6"/>';
  if (c.includes('crème') || c.includes('barrière') && !c.includes('lotion') && !c.includes('essence') || c.includes('rougeurs') && !c.includes('sérum')) {
    // Pot crème générique
    paths = '<rect x="5" y="9" width="14" height="10" rx="2"/><path d="M6 9V7a1 1 0 011-1h10a1 1 0 011 1v2"/><path d="M5 13h14"/>';
  } else if (c.includes('solaire') || c.includes('spf') || c.includes('apaisant')) {
    // Tube générique
    paths = '<path d="M7 3h10l-1.5 13h-7L7 3z"/><path d="M9.5 16h5v4h-5z"/><path d="M8.5 7h7"/>';
  } else if (c.includes('lotion') || c.includes('essence') || c.includes('toner') || c.includes('pdrn') || c.includes('exfoliant')) {
    // Flacon lotion/toner générique
    paths = '<rect x="7" y="7" width="10" height="14" rx="2"/><path d="M9.5 7V4a1 1 0 011-1h3a1 1 0 011 1v3"/><path d="M7 12h10"/>';
  }
  return `<svg class="dupe-vessel-icon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths}</svg>`;
}

export function renderDupeCard(dupe, activeMap, { showDetailLink = true, hasAwin = false } = {}) {
  const m = computeDupeMetrics(dupe);
  const act = activeMap.get(dupe.activeSlug);
  const actName = act ? act.name : dupe.activeSlug;
  const groupName = getDupeFilterGroup(dupe);
  const traits = getDupeTraitFlags(dupe, act);

  const merchantLinks = [];
  if (dupe.amazonUrl) {
    merchantLinks.push({ label: 'Voir le prix sur Amazon', shortLabel: 'Amazon', href: `/go/${escapeHtml(dupe.slug)}/amazon` });
  }
  const showOtherMerchants = hasAwin || !dupe.amazonUrl;
  if (showOtherMerchants && dupe.sephoraUrl) {
    merchantLinks.push({ label: 'Voir le prix sur Sephora', shortLabel: 'Sephora', href: `/go/${escapeHtml(dupe.slug)}/sephora` });
  }
  if (showOtherMerchants && dupe.nocibeUrl) {
    merchantLinks.push({ label: 'Voir le prix sur Nocibé', shortLabel: 'Nocibé', href: `/go/${escapeHtml(dupe.slug)}/nocibe` });
  }
  const primaryMerchant = merchantLinks[0] || null;
  const secondaryMerchants = merchantLinks.slice(1);

  return `<article class="dupe-card" data-dupe-slug="${escapeHtml(dupe.slug)}" data-category="${escapeHtml(dupe.category)}" data-group="${escapeHtml(groupName)}" data-active="${escapeHtml(dupe.activeSlug)}" data-fragrance-free="${traits.fragranceFree ? '1' : '0'}" data-gentle="${traits.gentle ? '1' : '0'}" data-under15="${traits.under15 ? '1' : '0'}">
    <div class="dupe-top">
      <span class="dupe-kicker-wrap">${renderDupeVesselSvg(dupe.category)}<span class="card-kicker">${escapeHtml(dupe.category)} · ${escapeHtml(actName)}</span></span>
      <span class="saving-badge">-${m.savingsPct}% au 10 ml</span>
    </div>
    <div class="dupe-versus">
      <div class="dupe-side is-original-side">
        <div class="dupe-side-main">
          <span class="dupe-role">Soin culte</span>
          <div class="dupe-brand">${escapeHtml(dupe.originalBrand)}</div>
          <div class="dupe-prod">${escapeHtml(dupe.originalName)}</div>
        </div>
        <div class="dupe-price-col">
          <div class="dupe-price is-original">${formatEur(dupe.originalPrice)}</div>
          <div class="dupe-unit">${formatEur(m.orig10)}/10ml · ${dupe.originalVolumeMl}ml</div>
        </div>
      </div>
      <div class="dupe-divider" aria-hidden="true"><span class="divider-mobile">↓ Alternative</span><span class="divider-desktop">→</span></div>
      <div class="dupe-side is-dupe-side">
        <div class="dupe-side-main">
          <span class="dupe-role is-dupe-role">Dupe vérifié</span>
          <div class="dupe-brand">${escapeHtml(dupe.dupeBrand)}</div>
          <div class="dupe-prod">${escapeHtml(dupe.dupeName)}</div>
        </div>
        <div class="dupe-price-col">
          <div class="dupe-price is-dupe">${formatEur(dupe.dupePrice)}</div>
          <div class="dupe-unit">${formatEur(m.dupe10)}/10ml · ${dupe.dupeVolumeMl}ml</div>
        </div>
      </div>
    </div>
    <p class="pair-result-body">${escapeHtml(dupe.summary)}</p>
    <div class="dupe-cta-group">
      ${primaryMerchant ? `<a href="${primaryMerchant.href}" rel="sponsored nofollow noopener" target="_blank" class="btn-primary dupe-cta-main">${primaryMerchant.label}</a>` : ''}
      ${
        secondaryMerchants.length || showDetailLink
          ? `<div class="dupe-cta-secondary">
              ${secondaryMerchants.map((ml) => `<a href="${ml.href}" rel="sponsored nofollow noopener" target="_blank" class="btn-secondary btn-compact">${ml.shortLabel}</a>`).join('')}
              ${showDetailLink ? `<a href="/dupes/${escapeHtml(dupe.slug)}" class="btn-secondary btn-compact">Analyse →</a>` : ''}
            </div>`
          : ''
      }
    </div>
    <div class="dupe-vote-row">
      <span class="card-kicker mono" data-vote-summary="${escapeHtml(dupe.slug)}">
        Similitude ${dupe.similarityScore}% · ${m.agreePct}% d’accord (${m.totalVotes})
      </span>
      <div class="vote-btns">
        <button type="button" class="vote-btn" data-vote-btn data-slug="${escapeHtml(dupe.slug)}" data-verdict="agree" aria-pressed="false">Vrai dupe (${dupe.agreeCount})</button>
        <button type="button" class="vote-btn" data-vote-btn data-slug="${escapeHtml(dupe.slug)}" data-verdict="disagree" aria-pressed="false">Bof (${dupe.disagreeCount})</button>
      </div>
    </div>
  </article>`;
}

function pickRecommendedDupes(selectedSlugs, dupes, limit = 2) {
  const slugSet = new Set(selectedSlugs || []);
  const matching = (dupes || [])
    .filter((d) => slugSet.has(d.activeSlug))
    .map((d) => ({ dupe: d, metrics: computeDupeMetrics(d) }))
    .sort((a, b) => b.metrics.savingsPct - a.metrics.savingsPct || (b.dupe.agreeCount || 0) - (a.dupe.agreeCount || 0));

  const picked = [];
  const usedActives = new Set();
  for (const item of matching) {
    if (picked.length >= limit) break;
    if (!usedActives.has(item.dupe.activeSlug)) {
      picked.push(item);
      usedActives.add(item.dupe.activeSlug);
    }
  }
  for (const item of matching) {
    if (picked.length >= limit) break;
    if (!picked.includes(item)) picked.push(item);
  }
  return picked;
}

function renderVerdictDupeItem({ dupe, metrics }) {
  let merchantKey = '';
  let merchantName = '';
  if (dupe.amazonUrl) {
    merchantKey = 'amazon';
    merchantName = 'Amazon';
  } else if (dupe.sephoraUrl) {
    merchantKey = 'sephora';
    merchantName = 'Sephora';
  } else if (dupe.nocibeUrl) {
    merchantKey = 'nocibe';
    merchantName = 'Nocibé';
  }
  const slug = escapeHtml(dupe.slug);
  return `<article class="verdict-dupe-item">
    <div class="verdict-dupe-top">
      <span class="card-kicker">${escapeHtml(dupe.dupeBrand)} vs ${escapeHtml(dupe.originalBrand)}</span>
      <span class="saving-badge">-${metrics.savingsPct}%</span>
    </div>
    <p class="verdict-dupe-title">${escapeHtml(dupe.dupeName)}</p>
    <div class="verdict-dupe-prices">
      <strong class="mono">${formatEur(dupe.dupePrice)}</strong>
      <span class="verdict-orig-ref">vs ${formatEur(dupe.originalPrice)}</span>
      <span class="dupe-unit">${formatEur(metrics.dupe10)}/10ml</span>
    </div>
    <div class="verdict-dupe-actions">
      ${merchantKey ? `<a href="/go/${slug}/${merchantKey}" rel="sponsored nofollow noopener" target="_blank" class="btn-primary btn-compact">Voir le prix sur ${merchantName}</a>` : ''}
      <a href="/dupes/${slug}" class="btn-secondary btn-compact">Comparer</a>
    </div>
  </article>`;
}

export function renderHomePage({ actives, dupes, routines, guides = [], preselected = [], hasAwin = false }) {
  const activeMap = new Map(actives.map((a) => [a.slug, a]));
  const families = ['Tous', 'Nouveautés', ...new Set(actives.map((a) => a.family))];
  const initialSlugs = preselected.length ? preselected : ['niacinamide', 'retinol', 'ceramides'];
  const initialEval = evaluateRoutine(initialSlugs, activeMap);
  const recommendedDupes = pickRecommendedDupes(initialSlugs, dupes, 2);

  const popularPairs = [
    ['retinol', 'vitamine-c'],
    ['retinol', 'niacinamide'],
    ['niacinamide', 'acide-glycolique'],
    ['retinol', 'acide-salicylique'],
    ['vitamine-c', 'peptides-de-cuivre'],
    ['pdrn', 'peptides'],
    ['acide-tranexamique', 'niacinamide'],
    ['retinal', 'ectoine'],
  ].filter(([a, b]) => activeMap.has(a) && activeMap.has(b));

  const featuredDupes = dupes.slice(0, 4);

  return `
  <section class="hero-apothecary">
    <p class="eyebrow">Vérificateur skincare indépendant</p>
    <h1>Mélange tes actifs sans fragiliser ta peau.</h1>
    <p class="lead">Vérifie en 2 secondes si tes sérums vont bien ensemble, protège ta barrière cutanée et trouve des dupes moins chers au 10 ml.</p>
    <div class="hero-meta-row" role="region" aria-label="Repères du catalogue" tabindex="0">
      <span class="meta-tag">${actives.length} actifs</span>
      <span class="meta-tag">${VIRAL_PRODUCTS.length} produits viraux</span>
      <span class="meta-tag">${dupes.length} dupes vérifiés</span>
    </div>
  </section>

  <section class="checker-grid" id="checker-app" aria-label="Vérificateur de routine skincare">
    <div class="surface">
      <h2>Compose ta routine</h2>
      <p class="pair-result-body">Recherche un flacon tendance (The Ordinary, Aroma-Zone, Anua, Medicube…) ou sélectionne directement tes actifs.</p>

      <search>
        <div class="search-box">
          <svg class="search-icon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="11" cy="11" r="8"/><path d="M21 21l-4.35-4.35"/></svg>
          <label for="checker-search-input" class="visually-hidden">Rechercher un actif ou un produit skincare</label>
          <input type="search" id="checker-search-input" class="search-input" placeholder="Ex : Anua, rétinol, PDRN…" autocomplete="off">
        </div>
      </search>
      <ul id="product-suggestions" class="product-suggestions" hidden aria-label="Suggestions de produits et d’actifs"></ul>

      <div class="tray-header">
        <span class="tray-count" id="tray-count">${initialEval.selectedActives.length} actif${initialEval.selectedActives.length > 1 ? 's' : ''} sélectionné${initialEval.selectedActives.length > 1 ? 's' : ''}</span>
        <a href="#checker-results" class="tray-jump-link" id="tray-jump-link">Verdict : ${initialEval.barrierScore}/100 ↓</a>
      </div>

      <div id="selected-tray" class="selected-tray" aria-live="polite">
        ${initialEval.selectedActives
          .map(
            (a) =>
              `<button type="button" class="selected-pill" data-remove-active="${escapeHtml(a.slug)}" aria-label="Retirer ${escapeHtml(a.name)}">${escapeHtml(a.name)} <span aria-hidden="true">×</span></button>`
          )
          .join('')}
      </div>

      <div class="family-tabs" role="group" aria-label="Filtrer par famille d’actifs">
        ${families
          .map(
            (f, i) =>
              `<button type="button" class="chip${i === 0 ? ' is-active' : ''}" data-family-filter="${escapeHtml(f)}">${escapeHtml(f)}</button>`
          )
          .join('')}
      </div>

      <div id="active-picker-grid" class="active-picker-grid is-collapsed-mobile">
        ${actives
          .map((a) => {
            const selected = initialSlugs.includes(a.slug);
            return `<button type="button" class="active-chip" data-toggle-active="${escapeHtml(a.slug)}" data-family="${escapeHtml(a.family)}" data-trend="${a.isTrend2027 ? '1' : '0'}" aria-pressed="${selected ? 'true' : 'false'}">
              <span>${escapeHtml(a.name)}</span>
              ${a.family === 'Nouveaux actifs' ? '<span class="trend-dot">Nouveau</span>' : ''}
            </button>`;
          })
          .join('')}
      </div>

      <button type="button" id="toggle-all-actives-btn" class="btn-expand-actives" aria-expanded="false">
        Voir les ${actives.length} actifs
      </button>

      <div class="quick-combos">
        <span class="quick-label">Tests rapides :</span>
        <button type="button" class="chip" data-preset="retinol,acide-glycolique,ceramides">Rétinol + Glycolique</button>
        <button type="button" class="chip" data-preset="vitamine-c,niacinamide,spf">Duo éclat matin</button>
        <button type="button" class="chip" data-preset="pdrn,peptides,ectoine,ceramides">Glow K-Beauty</button>
        <button type="button" class="chip" data-preset="clear">Tout effacer</button>
      </div>
    </div>

    <div class="checker-results-col">
      <div class="surface" id="checker-results" aria-live="polite">
        <div class="dupe-top">
          <h2 style="margin:0">Verdict</h2>
          <span class="status-badge ${initialEval.overallMeta.badgeClass}" id="overall-badge">${initialEval.overallMeta.icon} ${escapeHtml(initialEval.overallMeta.label)}</span>
        </div>

        <div class="barrier-card">
          <div class="barrier-meter">
            <strong id="barrier-label">${escapeHtml(initialEval.barrierLabel)}</strong>
            <div class="barrier-bar-track">
              <div id="barrier-fill" class="barrier-bar-fill${initialEval.barrierTone === 'warn' ? ' is-warn' : initialEval.barrierTone === 'danger' ? ' is-danger' : ''}" style="--score-pct:${initialEval.barrierScore}%"></div>
            </div>
          </div>
          <div class="barrier-num" id="barrier-score">${initialEval.barrierScore}/100</div>
        </div>

        <ul id="routine-alerts" class="alert-list"${initialEval.alerts.length ? '' : ' hidden'}>
          ${initialEval.alerts.map((al) => `<li>⚠ ${escapeHtml(al)}</li>`).join('')}
        </ul>

        <div class="schedule-grid" id="routine-schedule">
          <div class="schedule-col is-morning">
            <h3>☀ Matin</h3>
            <ol id="morning-steps">
              ${initialEval.morning.length ? initialEval.morning.map((a) => `<li>${escapeHtml(a.name)}</li>`).join('') : '<li>Nettoyant doux &amp; crème</li>'}
            </ol>
          </div>
          <div class="schedule-col is-evening">
            <h3>☾ Soir</h3>
            <ol id="evening-steps">
              ${initialEval.evening.length ? initialEval.evening.map((a) => `<li>${escapeHtml(a.name)}</li>`).join('') : '<li>Nettoyant doux &amp; crème</li>'}
            </ol>
          </div>
        </div>

        <p id="evening-alt-note" class="evening-alt-note"${initialEval.eveningAlt.length ? '' : ' hidden'}>
          ${initialEval.eveningAlt.length ? `<strong>Un autre soir (en alternance) :</strong> ${initialEval.eveningAlt.map((a) => escapeHtml(a.name)).join(', ')}.` : ''}
        </p>

        <div class="btn-row">
          <button type="button" id="save-routine-btn" class="btn-primary">Sauvegarder dans Ma Trousse</button>
          <button type="button" id="open-share-card-btn" class="btn-secondary">Fiche Pinterest / Story</button>
        </div>

        <ul id="pair-results" class="pair-result-list">
          ${initialEval.pairs
            .map(
              (p) => `<li class="pair-result-card">
                <div class="pair-result-head">
                  <a href="/melanger/${escapeHtml(p.pairSlug)}" class="pair-result-title">${escapeHtml(p.aName)} + ${escapeHtml(p.bName)}</a>
                  <span class="status-badge ${p.meta.badgeClass}">${p.meta.icon} ${escapeHtml(p.meta.shortLabel)}</span>
                </div>
                <p class="pair-result-body">${escapeHtml(p.headline)}</p>
              </li>`
            )
            .join('')}
        </ul>

        <section id="verdict-dupes-box" class="verdict-dupes-box"${recommendedDupes.length ? '' : ' hidden'} aria-label="Alternatives recommandées pour ta routine">
          <div class="verdict-dupes-head">
            <h3>Dupes compatibles moins chers</h3>
            <span class="card-kicker">Liens partenaires</span>
          </div>
          <div id="verdict-dupes-list" class="verdict-dupes-list">
            ${recommendedDupes.map((item) => renderVerdictDupeItem(item)).join('')}
          </div>
        </section>
      </div>
    </div>
  </section>

  <div id="mobile-verdict-bar" class="mobile-verdict-bar" aria-live="polite">
    <div class="mvb-info">
      <span class="mvb-badge" id="mvb-badge">${initialEval.overallMeta.icon} ${escapeHtml(initialEval.overallMeta.label)}</span>
      <span class="mvb-meta mono" id="mvb-score">Barrière ${initialEval.barrierScore}/100 · ${initialEval.selectedActives.length} actifs</span>
    </div>
    <a href="#checker-results" class="mvb-cta" id="mvb-jump-btn">Verdict ↓</a>
  </div>

  <section class="section-block">
    <div class="section-head">
      <div>
        <p class="eyebrow">Associations les plus recherchées</p>
        <h2>Peut-on les mélanger&nbsp;?</h2>
      </div>
      <a href="/actifs" class="section-link">Explorer les ${actives.length} actifs →</a>
    </div>
    <ul class="compat-matrix-list">
      ${popularPairs
        .map(([slugA, slugB]) => {
          const a = activeMap.get(slugA);
          const b = activeMap.get(slugB);
          const res = getPairCompatibility(a, b);
          return `<li>
            <a href="/melanger/${escapeHtml(makePairSlug(slugA, slugB))}">
              <span>${escapeHtml(a.name)} &amp; ${escapeHtml(b.name)}</span>
              <span class="status-badge ${res.meta.badgeClass}">${res.meta.icon} ${escapeHtml(res.meta.shortLabel)}</span>
            </a>
          </li>`;
        })
        .join('')}
    </ul>
  </section>

  <section class="section-block">
    <div class="section-head">
      <div>
        <p class="eyebrow">Même actif, prix apaisé</p>
        <h2>Dupes d’actifs plébiscités</h2>
      </div>
      <a href="/dupes" class="section-link">Voir les ${dupes.length} comparatifs →</a>
    </div>
    <div class="cards-grid">
      ${featuredDupes.map((d) => renderDupeCard(d, activeMap, { hasAwin })).join('')}
    </div>
  </section>

  <section class="section-block">
    <div class="section-head">
      <div>
        <p class="eyebrow">Routines prêtes à l’emploi</p>
        <h2>Commencer simple &amp; petit budget</h2>
      </div>
      <a href="/routines" class="section-link">Toutes les routines →</a>
    </div>
    <div class="cards-grid">
      ${routines
        .map(
          (r) => `<a href="/routines/${escapeHtml(r.slug)}" class="card-link">
            <span class="card-kicker">${escapeHtml(r.budget)} · ${escapeHtml(r.skinType)}</span>
            <h3>${escapeHtml(r.title)}</h3>
            <p class="pair-result-body">${escapeHtml(r.subtitle)}</p>
          </a>`
        )
        .join('')}
    </div>
  </section>

  ${
    guides.length
      ? `<section class="section-block">
          <div class="section-head">
            <div>
              <p class="eyebrow">Analyses &amp; conseils pratiques</p>
              <h2>Guides comparatifs &amp; routines</h2>
            </div>
            <a href="/guides" class="section-link">Tous les guides →</a>
          </div>
          <div class="cards-grid">
            ${guides
              .slice(0, 4)
              .map(
                (g) => `<a href="/guides/${escapeHtml(g.slug)}" class="card-link">
                  <span class="card-kicker">${escapeHtml(g.kicker)} · ${escapeHtml(g.readTime)}</span>
                  <h3>${escapeHtml(g.title)}</h3>
                  <p class="pair-result-body">${escapeHtml(g.description)}</p>
                </a>`
              )
              .join('')}
          </div>
        </section>`
      : ''
  }
  `;
}

export function renderPairPage({ activeA, activeB, compatibility, relatedDupes, actives, hasAwin = false }) {
  const activeMap = new Map(actives.map((a) => [a.slug, a]));
  const evalRes = evaluateRoutine([activeA.slug, activeB.slug], activeMap);

  const othersA = actives
    .filter((x) => x.slug !== activeA.slug && x.slug !== activeB.slug)
    .slice(0, 6);

  return `
  <nav class="breadcrumb" aria-label="Fil d’Ariane">
    <ol>
      <li><a href="/">Accueil</a></li>
      <li><a href="/actifs">Actifs</a></li>
      <li><a href="/actifs/${escapeHtml(activeA.slug)}">${escapeHtml(activeA.name)}</a></li>
      <li aria-current="page">${escapeHtml(activeA.name)} + ${escapeHtml(activeB.name)}</li>
    </ol>
  </nav>

  <article class="pair-hero">
    <div class="pair-verdict-banner is-${compatibility.status}">
      <span class="status-badge ${compatibility.meta.badgeClass}" style="align-self:flex-start">${compatibility.meta.icon} ${escapeHtml(compatibility.meta.label)}</span>
      <h1>Peut-on mélanger ${escapeHtml(activeA.name)} et ${escapeHtml(activeB.name)}&nbsp;?</h1>
      <p style="margin:0;font-weight:600;font-size:1.05rem">${escapeHtml(compatibility.headline)}</p>
      <p class="pair-result-body" style="color:var(--ink)">${escapeHtml(compatibility.reason)}</p>
      <p class="card-kicker" style="margin:4px 0 0">Côté pH &amp; texture : ${escapeHtml(compatibility.phNote)}</p>
    </div>

    <section class="surface">
      <h2>Comment les intégrer dans ta routine&nbsp;?</h2>
      <p>${escapeHtml(compatibility.routineAdvice)}</p>
      <div class="schedule-grid">
        <div class="schedule-col is-morning">
          <h3>☀ Routine matin conseillée</h3>
          <ol>
            ${evalRes.morning.length ? evalRes.morning.map((a) => `<li>${escapeHtml(a.name)}</li>`).join('') : '<li>Nettoyant doux, crème hydratante et SPF</li>'}
          </ol>
        </div>
        <div class="schedule-col is-evening">
          <h3>☾ Routine soir conseillée</h3>
          <ol>
            ${evalRes.evening.length ? evalRes.evening.map((a) => `<li>${escapeHtml(a.name)}</li>`).join('') : '<li>Nettoyant doux et crème aux céramides</li>'}
          </ol>
        </div>
      </div>
      ${
        evalRes.eveningAlt.length
          ? `<p class="pair-result-body" style="margin-top:10px"><strong>En alternance (un autre soir) :</strong> ${evalRes.eveningAlt.map((a) => escapeHtml(a.name)).join(', ')}.</p>`
          : ''
      }
      <div class="btn-row">
        <a href="/?actifs=${escapeHtml(`${activeA.slug},${activeB.slug}`)}" class="btn-primary">Tester avec d’autres actifs</a>
        <button type="button" id="open-share-card-btn" class="btn-secondary">Créer une fiche Pinterest</button>
      </div>
    </section>

    <div class="cards-grid">
      <section class="surface">
        <span class="card-kicker">${escapeHtml(activeA.family)}</span>
        <h2>${escapeHtml(activeA.name)}</h2>
        <p class="pair-result-body"><strong>INCI :</strong> ${escapeHtml(activeA.inci)}</p>
        <p>${escapeHtml(activeA.shortBenefit)}</p>
        <p class="pair-result-body"><strong>Dosage usuel :</strong> ${escapeHtml(activeA.idealConcentration)}</p>
        <a href="/actifs/${escapeHtml(activeA.slug)}" class="section-link">Fiche complète ${escapeHtml(activeA.name)} →</a>
      </section>
      <section class="surface">
        <span class="card-kicker">${escapeHtml(activeB.family)}</span>
        <h2>${escapeHtml(activeB.name)}</h2>
        <p class="pair-result-body"><strong>INCI :</strong> ${escapeHtml(activeB.inci)}</p>
        <p>${escapeHtml(activeB.shortBenefit)}</p>
        <p class="pair-result-body"><strong>Dosage usuel :</strong> ${escapeHtml(activeB.idealConcentration)}</p>
        <a href="/actifs/${escapeHtml(activeB.slug)}" class="section-link">Fiche complète ${escapeHtml(activeB.name)} →</a>
      </section>
    </div>

    ${
      relatedDupes.length
        ? `<section class="section-block">
            <h2>Dupes &amp; alternatives contenant ces actifs</h2>
            <div class="cards-grid">
              ${relatedDupes.map((d) => renderDupeCard(d, activeMap, { hasAwin })).join('')}
            </div>
          </section>`
        : ''
    }

    <section class="surface section-block">
      <h2>Questions fréquentes</h2>
      <div class="faq-list">
        <details name="faq">
          <summary>Peut-on utiliser ${escapeHtml(activeA.name)} et ${escapeHtml(activeB.name)} le même jour ?</summary>
          <p>${escapeHtml(compatibility.routineAdvice)}</p>
        </details>
        <details name="faq">
          <summary>Dans quel ordre appliquer ${escapeHtml(activeA.name)} et ${escapeHtml(activeB.name)} ?</summary>
          <p>En règle générale, applique toujours la texture la plus légère et fluide en premier (toner, essence, sérum fin), puis la plus riche (émulsion, crème, huile). Si tu dois les espacer, place l’antioxydant le matin et l’actif rénovateur ou exfoliant le soir.</p>
        </details>
        <details name="faq">
          <summary>Faut-il un SPF avec ce duo ?</summary>
          <p>${activeA.photosensitizing || activeB.photosensitizing ? 'Oui, au moins un de ces actifs est photosensibilisant : une protection solaire SPF 30 à 50+ chaque matin est indispensable.' : 'Même si ces deux actifs ne sont pas photosensibilisants, un SPF quotidien reste le meilleur geste pour préserver les résultats sur le teint et la barrière cutanée.'}</p>
        </details>
      </div>
    </section>

    <section class="section-block">
      <h2>Autres combinaisons avec ${escapeHtml(activeA.name)}</h2>
      <ul class="compat-matrix-list">
        ${othersA
          .map((o) => {
            const res = getPairCompatibility(activeA, o);
            return `<li>
              <a href="/melanger/${escapeHtml(makePairSlug(activeA.slug, o.slug))}">
                <span>${escapeHtml(activeA.name)} + ${escapeHtml(o.name)}</span>
                <span class="status-badge ${res.meta.badgeClass}">${res.meta.icon} ${escapeHtml(res.meta.shortLabel)}</span>
              </a>
            </li>`;
          })
          .join('')}
      </ul>
    </section>
  </article>
  `;
}

export function renderActifsIndexPage({ actives }) {
  const trends = actives.filter((a) => a.isTrend2027);
  const classics = actives.filter((a) => !a.isTrend2027);
  const families = ['Tous', 'Nouveautés', ...new Set(actives.map((a) => a.family))];

  const renderCard = (a) => {
    const kicker = escapeHtml(a.family);
    return `<a href="/actifs/${escapeHtml(a.slug)}" class="card-link" data-active-card data-name="${escapeHtml(a.name.toLowerCase())}" data-inci="${escapeHtml(a.inci.toLowerCase())}" data-family="${escapeHtml(a.family)}" data-trend="${a.isTrend2027 ? '1' : '0'}">
      <span class="card-kicker">${kicker}</span>
      <h3>${escapeHtml(a.name)}</h3>
      <p class="pair-result-body">${escapeHtml(a.shortBenefit)}</p>
    </a>`;
  };

  return `
  <section class="hero-apothecary">
    <p class="eyebrow">Guide des actifs</p>
    <h1>Les ${actives.length} actifs skincare essentiels</h1>
    <p class="lead">Concentrations usuelles, moment d’application, tolérance et compatibilité détaillée avec chacun des autres actifs.</p>
  </section>

  <search>
    <div class="search-box">
      <svg class="search-icon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="11" cy="11" r="8"/><path d="M21 21l-4.35-4.35"/></svg>
      <label for="actifs-search-input" class="visually-hidden">Rechercher un actif ou ingrédient INCI</label>
      <input type="search" id="actifs-search-input" class="search-input" placeholder="Chercher un actif ou INCI…" autocomplete="off">
    </div>
  </search>

  <div class="family-tabs" role="group" aria-label="Filtrer les actifs par famille">
    ${families
      .map(
        (f, i) =>
          `<button type="button" class="chip${i === 0 ? ' is-active' : ''}" data-actifs-family="${escapeHtml(f)}">${escapeHtml(f)}</button>`
      )
      .join('')}
  </div>

  <div id="actifs-empty" class="surface-tinted" hidden>
    <p style="margin:0 0 10px">Aucun actif ne correspond à cette recherche.</p>
    <button type="button" class="btn-secondary btn-compact" data-request-missing-term="actifs">Demander cet actif</button>
  </div>

  <section class="section-block" id="actifs-section-trends" style="margin-top:16px">
    <h2>Nouveaux actifs en vogue</h2>
    <div class="cards-grid cards-grid-3">
      ${trends.map(renderCard).join('')}
    </div>
  </section>

  <section class="section-block" id="actifs-section-classics">
    <h2>Les piliers dermatologiques</h2>
    <div class="cards-grid cards-grid-3">
      ${classics.map(renderCard).join('')}
    </div>
  </section>
  `;
}

export function renderActifDetailPage({ active, actives, relatedDupes, hasAwin = false }) {
  const activeMap = new Map(actives.map((a) => [a.slug, a]));
  const timingLabel = active.timing === 'matin' ? 'Matin' : active.timing === 'soir' ? 'Soir' : 'Matin & Soir';
  const others = actives.filter((x) => x.slug !== active.slug);

  return `
  <nav class="breadcrumb" aria-label="Fil d’Ariane">
    <ol>
      <li><a href="/">Accueil</a></li>
      <li><a href="/actifs">Actifs</a></li>
      <li aria-current="page">${escapeHtml(active.name)}</li>
    </ol>
  </nav>

  <article>
    <section class="surface">
      <p class="eyebrow">${escapeHtml(active.family)}</p>
      <h1>${escapeHtml(active.name)}</h1>
      <p class="lead">${escapeHtml(active.shortBenefit)}</p>
      <p>${escapeHtml(active.description)}</p>
      <div class="hero-meta-row" style="margin-top:16px">
        <span class="meta-tag">INCI : ${escapeHtml(active.inci)}</span>
        <span class="meta-tag">Moment : ${timingLabel}</span>
        <span class="meta-tag">Dosage : ${escapeHtml(active.idealConcentration)}</span>
        ${active.photosensitizing ? '<span class="meta-tag">SPF matin requis</span>' : ''}
      </div>
      <div class="surface-tinted" style="margin-top:14px">
        <strong>Conseil d’application :</strong> ${escapeHtml(active.tips)}
      </div>
      <div class="btn-row">
        <a href="/?actifs=${escapeHtml(active.slug)}" class="btn-primary">Tester dans le vérificateur</a>
      </div>
    </section>

    <section class="section-block">
      <h2>Compatibilité de ${escapeHtml(active.name)} avec les autres actifs</h2>
      <ul class="compat-matrix-list">
        ${others
          .map((o) => {
            const res = getPairCompatibility(active, o);
            return `<li>
              <a href="/melanger/${escapeHtml(makePairSlug(active.slug, o.slug))}">
                <span>${escapeHtml(o.name)}</span>
                <span class="status-badge ${res.meta.badgeClass}">${res.meta.icon} ${escapeHtml(res.meta.shortLabel)}</span>
              </a>
            </li>`;
          })
          .join('')}
      </ul>
    </section>

    ${
      relatedDupes.length
        ? `<section class="section-block">
            <h2>Dupes &amp; soins au ${escapeHtml(active.name)}</h2>
            <div class="cards-grid">
              ${relatedDupes.map((d) => renderDupeCard(d, activeMap, { hasAwin })).join('')}
            </div>
          </section>`
        : ''
    }

    <section class="surface section-block">
      <h2>Questions fréquentes sur ${escapeHtml(active.name)}</h2>
      <div class="faq-list">
        ${buildActiveFaq(active)
          .map(
            (item) => `<details name="faq">
              <summary>${escapeHtml(item.q)}</summary>
              <p>${escapeHtml(item.a)}</p>
            </details>`
          )
          .join('')}
      </div>
    </section>
  </article>
  `;
}

export function renderDupesIndexPage({ dupes, actives, hasAwin = false }) {
  const activeMap = new Map(actives.map((a) => [a.slug, a]));
  const presentGroups = new Set(dupes.map((d) => getDupeFilterGroup(d)));
  const categories = ['Toutes', ...DUPE_GROUP_ORDER.filter((g) => presentGroups.has(g))];

  return `
  <section class="hero-apothecary">
    <p class="eyebrow">Comparateur indépendant</p>
    <h1>Dupes d’actifs skincare</h1>
    <p class="lead">Même molécule clé, prix au 10 ml transparent et avis de la communauté pour savoir si l’alternative vaut vraiment le soin culte.</p>
    <div class="dupes-quick-nav">
      <a href="/top-dupes" class="chip">Classement Top dupes →</a>
      <a href="/marques" class="chip">Parcourir par marque →</a>
    </div>
  </section>

  <search>
    <div class="search-box">
      <svg class="search-icon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="11" cy="11" r="8"/><path d="M21 21l-4.35-4.35"/></svg>
      <label for="dupes-search-input" class="visually-hidden">Filtrer les dupes par marque, soin ou actif</label>
      <input type="search" id="dupes-search-input" class="search-input" placeholder="Marque, soin ou actif (Rhode, SPF…)" autocomplete="off">
    </div>
  </search>

  <div class="family-tabs" role="group" aria-label="Filtrer par catégorie de dupe">
    ${categories
      .map(
        (c, i) =>
          `<button type="button" class="chip${i === 0 ? ' is-active' : ''}" data-dupe-filter="${escapeHtml(c)}">${escapeHtml(c)}</button>`
      )
      .join('')}
  </div>

  <div class="dupes-trait-filters" role="group" aria-label="Affiner par préférence">
    <button type="button" class="trait-chip" data-dupe-trait="gentle" aria-pressed="false">Peau sensible</button>
    <button type="button" class="trait-chip" data-dupe-trait="fragranceFree" aria-pressed="false">Sans parfum</button>
    <button type="button" class="trait-chip" data-dupe-trait="under15" aria-pressed="false">&lt; 15 €</button>
  </div>

  <div id="dupes-empty" class="surface-tinted" hidden>
    <p style="margin:0 0 10px">Aucun comparatif ne correspond à cette recherche.</p>
    <button type="button" class="btn-secondary btn-compact" data-request-missing-term="dupes">Demander ce dupe</button>
  </div>

  <p class="card-kicker" style="margin:0 0 12px">Prix indicatifs · Prix &amp; disponibilité en temps réel sur le site marchand · Liens partenaires</p>

  <div class="cards-grid" id="dupes-list">
    ${dupes.map((d) => renderDupeCard(d, activeMap, { hasAwin })).join('')}
  </div>
  `;
}

export function renderDupeDetailPage({ dupe, active, otherDupes, actives, hasAwin = false }) {
  const activeMap = new Map(actives.map((a) => [a.slug, a]));
  const m = computeDupeMetrics(dupe);
  const sharedActives = Array.isArray(dupe.sharedActives) ? dupe.sharedActives : [];
  const diffPoints = Array.isArray(dupe.diffPoints) && dupe.diffPoints.length
    ? dupe.diffPoints
    : [dupe.keyDifferences].filter(Boolean);
  const origBrandSlug = makeBrandSlug(dupe.originalBrand);
  const dupeBrandSlug = makeBrandSlug(dupe.dupeBrand);
  const faqItems = buildDupeFaq(dupe, active);

  // P4 : pont de compatibilité avec l'actif principal
  let compatAvoidOrSpace = [];
  let compatSynergies = [];
  if (active) {
    const others = actives
      .filter((x) => x.slug !== active.slug)
      .map((other) => ({ other, res: getPairCompatibility(active, other) }));
    compatAvoidOrSpace = others
      .filter((x) => x.res.status === 'eviter' || x.res.status === 'espacer')
      .sort((a, b) => (a.res.status === 'eviter' ? -1 : 1) - (b.res.status === 'eviter' ? -1 : 1))
      .slice(0, 2);
    compatSynergies = others
      .filter((x) => x.res.status === 'synergie')
      .slice(0, 2);
  }

  return `
  <nav class="breadcrumb" aria-label="Fil d’Ariane">
    <ol>
      <li><a href="/">Accueil</a></li>
      <li><a href="/dupes">Dupes</a></li>
      <li aria-current="page">${escapeHtml(dupe.dupeBrand)} vs ${escapeHtml(dupe.originalBrand)}</li>
    </ol>
  </nav>

  <article>
    <p class="eyebrow">${escapeHtml(dupe.category)} · -${m.savingsPct} % au 10 ml${m.ratioLabel ? ` · ${escapeHtml(m.ratioLabel)}` : ''}</p>
    <h1>Dupe ${escapeHtml(dupe.originalBrand)} ${escapeHtml(dupe.originalName)}</h1>
    <p class="lead">Comparatif complet entre ${escapeHtml(dupe.originalBrand)} ${escapeHtml(dupe.originalName)} et ${escapeHtml(dupe.dupeBrand)} ${escapeHtml(dupe.dupeName)} (actifs proches à ${dupe.similarityScore} %).</p>

    ${renderDupeCard(dupe, activeMap, { showDetailLink: false, hasAwin })}

    <section class="surface section-block unit-price-visual" aria-label="Comparaison visuelle du prix au 10 ml">
      <div class="dupe-top">
        <h2 style="margin:0;font-size:1.05rem">Prix réel au 10 ml</h2>
        <div class="dupe-meta-pills">
          ${active ? `<span class="tolerance-pill is-${getToleranceBadge(active).tone}">${escapeHtml(getToleranceBadge(active).label)}</span>` : ''}
          ${m.ratioLabel ? `<span class="ratio-pill mono">${escapeHtml(m.ratioLabel)}</span>` : `<span class="saving-badge">-${m.savingsPct}% au 10 ml</span>`}
        </div>
      </div>
      <div class="unit-bar-row">
        <div class="unit-bar-meta">
          <span><strong>${escapeHtml(dupe.originalBrand)}</strong> (${dupe.originalVolumeMl} ml)</span>
          <span class="mono">${formatEur(m.orig10)} / 10 ml</span>
        </div>
        <div class="unit-bar-track">
          <div class="unit-bar-fill is-original" style="width:100%"></div>
        </div>
      </div>
      <div class="unit-bar-row">
        <div class="unit-bar-meta">
          <span><strong>${escapeHtml(dupe.dupeBrand)}</strong> (${dupe.dupeVolumeMl} ml)</span>
          <span class="mono is-dupe-ink">${formatEur(m.dupe10)} / 10 ml</span>
        </div>
        <div class="unit-bar-track">
          <div class="unit-bar-fill is-dupe" style="width:${m.barDupePct}%"></div>
        </div>
      </div>
      <p class="card-kicker" style="margin:6px 0 0">Prix indicatifs · Prix &amp; disponibilité en temps réel sur le site marchand · ${m.agreePct} % des ${m.totalVotes} avis confirment ce dupe</p>
    </section>

    <div class="btn-row">
      <button type="button" id="open-share-card-btn" class="btn-secondary">Fiche Pinterest / Story</button>
      <a href="/top-dupes" class="btn-secondary">Classement Top dupes</a>
    </div>

    <section class="surface section-block">
      <h2>Ce qu’ils ont en commun vs ce qui change</h2>
      <div class="dupe-diff-grid">
        <div class="diff-col is-shared">
          <h3>En commun</h3>
          <ul class="diff-list">
            ${
              sharedActives.length
                ? sharedActives.map((s) => `<li><strong>${escapeHtml(s.name)}</strong>${s.role ? ` — ${escapeHtml(s.role)}` : ''}</li>`).join('')
                : `<li><strong>${escapeHtml(active ? active.name : dupe.activeSlug)}</strong> — actif principal partagé</li>`
            }
          </ul>
        </div>
        <div class="diff-col is-diff">
          <h3>Ce qui change vraiment</h3>
          <ul class="diff-list">
            ${diffPoints.map((pt) => `<li>${escapeHtml(pt)}</li>`).join('')}
          </ul>
        </div>
      </div>
      <p class="science-limits-card">
        <strong>À savoir (honnêteté formule) :</strong> le score de similitude (${dupe.similarityScore} %) compare les actifs clés déclarés et les retours communauté. Deux formules peuvent aussi varier par le pH, la texture, le parfum ou la concentration exacte quand la marque ne la publie pas. Marques établies uniquement : sur Amazon, privilégie « Vendu et expédié par Amazon » (ou Sephora / Nocibé) pour éviter les vendeurs tiers non agréés.
      </p>
      <div class="dupes-quick-nav" style="margin-top:14px">
        ${origBrandSlug ? `<a href="/marques/${escapeHtml(origBrandSlug)}" class="chip">Tous les dupes ${escapeHtml(dupe.originalBrand)}</a>` : ''}
        ${dupeBrandSlug && dupeBrandSlug !== origBrandSlug ? `<a href="/marques/${escapeHtml(dupeBrandSlug)}" class="chip">Tous les soins ${escapeHtml(dupe.dupeBrand)}</a>` : ''}
      </div>
    </section>

    ${
      active
        ? `<section class="surface section-block compat-bridge-card">
            <h2>Peut-on l’associer à ta routine&nbsp;?</h2>
            <p class="pair-result-body">L’actif star de ce duo est <strong>${escapeHtml(active.name)}</strong>. Voici les principales associations à retenir avant de superposer :</p>
            ${
              compatAvoidOrSpace.length
                ? `<div class="compat-bridge-group">
                    <span class="card-kicker">À éviter ou espacer</span>
                    <div class="compat-bridge-pills">
                      ${compatAvoidOrSpace
                        .map(
                          (x) => `<a href="/melanger/${escapeHtml(makePairSlug(active.slug, x.other.slug))}" class="status-badge ${x.res.meta.badgeClass}">${x.res.meta.icon} ${escapeHtml(active.name)} + ${escapeHtml(x.other.name)}</a>`
                        )
                        .join('')}
                    </div>
                  </div>`
                : ''
            }
            ${
              compatSynergies.length
                ? `<div class="compat-bridge-group">
                    <span class="card-kicker">Belles synergies</span>
                    <div class="compat-bridge-pills">
                      ${compatSynergies
                        .map(
                          (x) => `<a href="/melanger/${escapeHtml(makePairSlug(active.slug, x.other.slug))}" class="status-badge ${x.res.meta.badgeClass}">${x.res.meta.icon} ${escapeHtml(active.name)} + ${escapeHtml(x.other.name)}</a>`
                        )
                        .join('')}
                    </div>
                  </div>`
                : ''
            }
            <div class="btn-row">
              <a href="/?actifs=${escapeHtml(active.slug)}" class="btn-primary">Vérifier dans ma routine</a>
              <a href="/actifs/${escapeHtml(active.slug)}" class="btn-secondary">Fiche ${escapeHtml(active.name)}</a>
            </div>
          </section>`
        : ''
    }

    <section class="surface section-block">
      <h2>Questions fréquentes</h2>
      <div class="faq-list">
        ${faqItems
          .map(
            (item) => `<details name="faq">
              <summary>${escapeHtml(item.q)}</summary>
              <p>${escapeHtml(item.a)}</p>
            </details>`
          )
          .join('')}
      </div>
    </section>

    <section class="surface-tinted section-block request-dupe-box">
      <h2 style="margin:0 0 6px;font-size:1.05rem">Tu cherches un autre dupe&nbsp;?</h2>
      <p class="pair-result-body">Indique le nom d’un soin viral : on priorise les comparatifs les plus demandés.</p>
      <form class="request-dupe-form" data-request-dupe-form>
        <label for="request-dupe-input" class="visually-hidden">Nom du soin à comparer</label>
        <input id="request-dupe-input" type="text" name="term" maxlength="48" placeholder="Ex : Charlotte Tilbury, Sol de Janeiro…" required>
        <button type="submit" class="btn-primary">Proposer</button>
      </form>
    </section>

    ${
      otherDupes.length
        ? `<section class="section-block">
            <h2>Autres dupes à découvrir</h2>
            <div class="cards-grid">
              ${otherDupes.slice(0, 4).map((d) => renderDupeCard(d, activeMap, { hasAwin })).join('')}
            </div>
          </section>`
        : ''
    }
  </article>
  `;
}

export function renderTopDupesPage({ dupes, actives, hasAwin = false }) {
  const activeMap = new Map(actives.map((a) => [a.slug, a]));
  const ranked = dupes
    .map((d) => ({ dupe: d, metrics: computeDupeMetrics(d) }))
    .sort((a, b) => b.metrics.savingsPct - a.metrics.savingsPct || b.dupe.similarityScore - a.dupe.similarityScore);

  return `
  <nav class="breadcrumb" aria-label="Fil d’Ariane">
    <ol>
      <li><a href="/">Accueil</a></li>
      <li><a href="/dupes">Dupes</a></li>
      <li aria-current="page">Top dupes</li>
    </ol>
  </nav>

  <section class="hero-apothecary">
    <p class="eyebrow">Classement au 10 ml</p>
    <h1>Top ${ranked.length} des plus grosses économies skincare</h1>
    <p class="lead">Tous nos comparatifs classés de la plus forte réduction au 10 ml à la plus douce, avec prix indicatifs constatés en boutique.</p>
    <div class="dupes-quick-nav">
      <a href="/dupes" class="chip">Filtrer par catégorie</a>
      <a href="/marques" class="chip">Parcourir par marque →</a>
    </div>
  </section>

  <div class="cards-grid">
    ${ranked
      .map(
        (item, idx) => `<div class="top-dupe-wrap">
          <div class="top-dupe-meta">
            <span class="top-rank-badge mono">#${idx + 1}</span>
            ${item.metrics.ratioLabel ? `<span class="ratio-pill mono">${escapeHtml(item.metrics.ratioLabel)}</span>` : ''}
            <span class="card-kicker">-${item.metrics.savingsPct} % au 10 ml</span>
          </div>
          ${renderDupeCard(item.dupe, activeMap, { hasAwin })}
        </div>`
      )
      .join('')}
  </div>
  `;
}

export function renderBrandsIndexPage({ brands }) {
  return `
  <nav class="breadcrumb" aria-label="Fil d’Ariane">
    <ol>
      <li><a href="/">Accueil</a></li>
      <li><a href="/dupes">Dupes</a></li>
      <li aria-current="page">Marques</li>
    </ol>
  </nav>

  <section class="hero-apothecary">
    <p class="eyebrow">Index des marques</p>
    <h1>Dupes skincare par marque</h1>
    <p class="lead">Retrouve en un tap toutes les marques cultes et leurs alternatives accessibles comparées au 10 ml en France.</p>
    <div class="dupes-quick-nav">
      <a href="/top-dupes" class="chip">Classement Top dupes →</a>
      <a href="/dupes" class="chip">Tous les comparatifs</a>
    </div>
  </section>

  <div class="brand-grid">
    ${brands
      .map((b) => {
        const parts = [];
        if (b.asOriginal.length) parts.push(`${b.asOriginal.length} soin${b.asOriginal.length > 1 ? 's' : ''} culte${b.asOriginal.length > 1 ? 's' : ''}`);
        if (b.asDupe.length) parts.push(`${b.asDupe.length} alternative${b.asDupe.length > 1 ? 's' : ''}`);
        return `<a href="/marques/${escapeHtml(b.slug)}" class="card-link">
          <span class="card-kicker">${escapeHtml(parts.join(' · ') || 'Marque skincare')}</span>
          <h2>${escapeHtml(b.name)}</h2>
          <span class="section-link" style="margin-top:auto">Voir ${b.allDupes.length} comparatif${b.allDupes.length > 1 ? 's' : ''} →</span>
        </a>`;
      })
      .join('')}
  </div>
  `;
}

export function renderBrandDetailPage({ brand, actives, otherBrands = [], hasAwin = false }) {
  const activeMap = new Map(actives.map((a) => [a.slug, a]));
  const totalCount = brand.allDupes.length;
  return `
  <nav class="breadcrumb" aria-label="Fil d’Ariane">
    <ol>
      <li><a href="/">Accueil</a></li>
      <li><a href="/marques">Marques</a></li>
      <li aria-current="page">${escapeHtml(brand.name)}</li>
    </ol>
  </nav>

  <section class="hero-apothecary">
    <p class="eyebrow">Marque skincare</p>
    <h1>Dupes ${escapeHtml(brand.name)}</h1>
    <p class="lead">${totalCount} comparatif${totalCount > 1 ? 's' : ''} vérifié${totalCount > 1 ? 's' : ''} autour de ${escapeHtml(brand.name)} : actifs proches, prix au 10 ml et votes communauté.</p>
    <div class="dupes-quick-nav">
      <a href="/top-dupes" class="chip">Top dupes</a>
      <a href="/marques" class="chip">Toutes les marques</a>
    </div>
  </section>

  ${
    brand.asOriginal.length
      ? `<section class="section-block">
          <h2>Alternatives moins chères à ${escapeHtml(brand.name)}</h2>
          <div class="cards-grid">
            ${brand.asOriginal.map((d) => renderDupeCard(d, activeMap, { hasAwin })).join('')}
          </div>
        </section>`
      : ''
  }

  ${
    brand.asDupe.length
      ? `<section class="section-block">
          <h2>Soins cultes remplacés par ${escapeHtml(brand.name)}</h2>
          <div class="cards-grid">
            ${brand.asDupe.map((d) => renderDupeCard(d, activeMap, { hasAwin })).join('')}
          </div>
        </section>`
      : ''
  }

  ${
    otherBrands.length
      ? `<section class="section-block">
          <h2>Autres marques comparées</h2>
          <div class="dupes-quick-nav">
            ${otherBrands.slice(0, 12).map((b) => `<a href="/marques/${escapeHtml(b.slug)}" class="chip">${escapeHtml(b.name)}</a>`).join('')}
          </div>
        </section>`
      : ''
  }
  `;
}

export function renderRoutinesIndexPage({ routines, actives }) {
  const activeMap = new Map(actives.map((a) => [a.slug, a]));
  return `
  <section class="hero-apothecary">
    <p class="eyebrow">Routines prêtes à l’emploi</p>
    <h1>Routines complètes petit budget</h1>
    <p class="lead">Des combinaisons cohérentes d’actifs compatibles pour cibler un besoin précis sans multiplier les flacons.</p>
  </section>
  <div class="cards-grid">
    ${routines
      .map(
        (r) => `<a href="/routines/${escapeHtml(r.slug)}" class="card-link">
          <span class="card-kicker">${escapeHtml(r.budget)} · ${escapeHtml(r.skinType)}</span>
          <h2>${escapeHtml(r.title)}</h2>
          <p class="pair-result-body">${escapeHtml(r.subtitle)}</p>
          <p class="card-kicker" style="margin-top:4px">${r.activeSlugs.map((s) => escapeHtml(activeMap.get(s)?.name || s)).join(' · ')}</p>
        </a>`
      )
      .join('')}
  </div>
  `;
}

export function renderRoutineDetailPage({ routine, actives, relatedDupes = [], hasAwin = false }) {
  const activeMap = new Map(actives.map((a) => [a.slug, a]));
  return `
  <nav class="breadcrumb" aria-label="Fil d’Ariane">
    <ol>
      <li><a href="/">Accueil</a></li>
      <li><a href="/routines">Routines</a></li>
      <li aria-current="page">${escapeHtml(routine.title)}</li>
    </ol>
  </nav>
  <article class="surface">
    <p class="eyebrow">${escapeHtml(routine.budget)} · ${escapeHtml(routine.skinType)}</p>
    <h1>${escapeHtml(routine.title)}</h1>
    <p class="lead">${escapeHtml(routine.subtitle)}</p>

    <div class="schedule-grid">
      <div class="schedule-col">
        <h3>☀ Routine du matin</h3>
        <ol>${routine.morningSteps.map((s) => `<li>${escapeHtml(s)}</li>`).join('')}</ol>
      </div>
      <div class="schedule-col">
        <h3>☾ Routine du soir</h3>
        <ol>${routine.eveningSteps.map((s) => `<li>${escapeHtml(s)}</li>`).join('')}</ol>
      </div>
    </div>

    <ul class="alert-list" style="margin-top:16px">
      ${routine.warnings.map((w) => `<li>${escapeHtml(w)}</li>`).join('')}
    </ul>

    <div class="btn-row">
      <a href="/?actifs=${escapeHtml(routine.activeSlugs.join(','))}" class="btn-primary">Ouvrir dans le vérificateur</a>
    </div>

    <section class="section-block">
      <h2>Actifs inclus</h2>
      <div class="cards-grid cards-grid-3">
        ${routine.activeSlugs
          .map((slug) => {
            const a = activeMap.get(slug);
            if (!a) return '';
            return `<a href="/actifs/${escapeHtml(a.slug)}" class="card-link">
              <span class="card-kicker">${escapeHtml(a.family)}</span>
              <h3>${escapeHtml(a.name)}</h3>
              <p class="pair-result-body">${escapeHtml(a.shortBenefit)}</p>
            </a>`;
          })
          .join('')}
      </div>
    </section>

    ${
      relatedDupes.length
        ? `<section class="section-block">
            <h2>Produits &amp; dupes associés à cette routine</h2>
            <p class="card-kicker" style="margin:0 0 12px">Prix indicatifs · Prix &amp; disponibilité en temps réel sur le site marchand · Liens partenaires</p>
            <div class="cards-grid">
              ${relatedDupes.map((d) => renderDupeCard(d, activeMap, { hasAwin })).join('')}
            </div>
          </section>`
        : ''
    }

    <section class="section-block">
      <h2>Questions fréquentes</h2>
      <div class="faq-list">
        ${buildRoutineFaq(routine)
          .map(
            (item) => `<details name="faq">
              <summary>${escapeHtml(item.q)}</summary>
              <p>${escapeHtml(item.a)}</p>
            </details>`
          )
          .join('')}
      </div>
    </section>
  </article>
  `;
}

export function renderTroussePage() {
  return `
  <section class="hero-apothecary">
    <p class="eyebrow">Ton espace personnel</p>
    <h1>Ma Trousse Skincare</h1>
    <p class="lead">Retrouve toutes tes routines enregistrées, leur score barrière cutanée et recharge-les en un tap quand tu ajoutes un nouveau sérum.</p>
  </section>

  <section class="surface" id="trousse-app">
    <div id="trousse-signed-out">
      <h2>Synchronise ta trousse</h2>
      <p class="pair-result-body">Connecte-toi avec Google pour enregistrer et retrouver tes routines sur ton téléphone à tout moment.</p>
      <div class="btn-row">
        <button type="button" id="trousse-signin-btn" class="btn-primary">Continuer avec Google</button>
        <a href="/" class="btn-secondary">Retour au vérificateur</a>
      </div>
    </div>

    <div id="trousse-signed-in" hidden>
      <div class="dupe-top" style="margin-bottom:14px">
        <h2 style="margin:0">Tes routines sauvegardées</h2>
        <button type="button" id="trousse-signout-btn" class="btn-ghost">Se déconnecter</button>
      </div>
      <div id="trousse-list" class="cards-grid"></div>
      <p id="trousse-empty" class="pair-result-body" hidden>Tu n’as pas encore sauvegardé de routine. Compose ta sélection sur la page d’accueil puis appuie sur « Sauvegarder dans Ma Trousse ».</p>
    </div>
  </section>
  `;
}

export function renderAdminPage({ actives, dupes }) {
  const totalClicks = dupes.reduce((sum, d) => sum + (d.clickCount || 0), 0);
  const totalVotes = dupes.reduce((sum, d) => sum + (d.agreeCount || 0) + (d.disagreeCount || 0), 0);

  return `
  <section class="hero-apothecary">
    <p class="eyebrow">Gestion mobile</p>
    <h1>Espace éditeur</h1>
    <p class="lead">Ajoute un dupe viral, mets à jour tes identifiants d’affiliation ou consulte les clics directement depuis ton téléphone.</p>
  </section>

  <div class="stats-strip">
    <div class="stat-tile">
      <div class="stat-value">${dupes.length}</div>
      <div class="stat-label">${dupes.length > 1 ? 'Dupes publiés' : 'Dupe publié'}</div>
    </div>
    <div class="stat-tile">
      <div class="stat-value">${totalClicks}</div>
      <div class="stat-label">${totalClicks > 1 ? 'Clics marchands' : 'Clic marchand'}</div>
    </div>
    <div class="stat-tile">
      <div class="stat-value">${totalVotes}</div>
      <div class="stat-label">${totalVotes > 1 ? 'Votes communauté' : 'Vote communauté'}</div>
    </div>
  </div>

  <section class="surface" id="admin-gate">
    <h2>Accès réservé</h2>
    <p class="pair-result-body">Connecte-toi avec le compte Google administrateur pour modifier le catalogue et les liens affiliés.</p>
    <div class="btn-row">
      <button type="button" id="admin-signin-btn" class="btn-primary">Continuer avec Google</button>
    </div>
    <p id="admin-gate-error" class="pair-result-body" style="color:var(--brick);margin-top:10px" hidden></p>
  </section>

  <div id="admin-panel" hidden>
    <section class="surface">
      <div class="gsc-head">
        <h2>Indexation Google &amp; Pinterest</h2>
        <div class="seo-pills-row">
          <span id="seo-gsc-status" class="gsc-status-pill">Google inactif</span>
          <span id="seo-pinterest-status" class="gsc-status-pill">Pinterest inactif</span>
        </div>
      </div>
      <p class="gsc-hint">
        Colle ton code ou ta balise HTML de vérification (Google ou Pinterest) puis soumets le sitemap :
        <strong class="mono">https://formuleclaire.cloud.run/sitemap.xml</strong>
      </p>
      <form id="admin-seo-form" class="form-grid">
        <div class="field">
          <label for="seo-gsc-token">Balise Google Search Console (<code>google-site-verification</code>)</label>
          <input id="seo-gsc-token" name="googleSiteVerification" type="text" placeholder="Colle le code ou <meta name=&quot;google-site-verification&quot; ...>" autocomplete="off">
        </div>
        <div class="field">
          <label for="seo-pinterest-token">Balise Pinterest (<code>p:domain_verify</code>)</label>
          <input id="seo-pinterest-token" name="pinterestDomainVerify" type="text" placeholder="Colle le code ou <meta name=&quot;p:domain_verify&quot; ...>" autocomplete="off">
        </div>
        <div>
          <button type="submit" class="btn-primary">Enregistrer les balises SEO</button>
        </div>
      </form>
    </section>

    <section class="surface section-block">
      <h2>Insights trafic &amp; recherches (RGPD, sans cookies)</h2>
      <p class="gsc-hint">Repère les produits viraux demandés et les pages qui attirent le plus de visiteuses pour prioriser tes prochains dupes.</p>
      <div class="admin-insights-grid">
        <div class="insight-block">
          <h3>Recherches sans résultat</h3>
          <div id="admin-zero-searches"><p class="insight-empty">Aucune recherche manquante enregistrée pour le moment.</p></div>
        </div>
        <div class="insight-block">
          <h3>Recherches les plus fréquentes</h3>
          <div id="admin-top-searches"><p class="insight-empty">Aucune recherche enregistrée pour le moment.</p></div>
        </div>
        <div class="insight-block insight-block-wide">
          <h3>Pages les plus consultées</h3>
          <div id="admin-top-pages"><p class="insight-empty">Les vues apparaîtront au fil des visites.</p></div>
        </div>
      </div>
    </section>

    <section class="surface section-block">
      <h2>Identifiants d’affiliation</h2>
      <form id="admin-affiliate-form" class="form-grid form-grid-2">
        <div class="field">
          <label for="aff-amazon">Tag Amazon Partenaires FR</label>
          <input id="aff-amazon" name="amazonTag" type="text" placeholder="ex : formuleclaire-21">
        </div>
        <div class="field">
          <label for="aff-awin">ID éditeur Awin</label>
          <input id="aff-awin" name="awinPublisherId" type="text" placeholder="ex : 123456">
        </div>
        <div class="field">
          <label for="aff-sephora">Merchant ID Sephora (Awin)</label>
          <input id="aff-sephora" name="sephoraMerchantId" type="text" value="6964">
        </div>
        <div class="field">
          <label for="aff-nocibe">Merchant ID Nocibé (Awin)</label>
          <input id="aff-nocibe" name="nocibeMerchantId" type="text" placeholder="Optionnel">
        </div>
        <div class="field" style="grid-column:1 / -1">
          <label for="aff-disclosure">Mention de transparence (pied de page)</label>
          <textarea id="aff-disclosure" name="disclosureNote"></textarea>
        </div>
        <div style="grid-column:1 / -1">
          <button type="submit" class="btn-primary">Enregistrer la configuration</button>
        </div>
      </form>
    </section>

    <section class="surface section-block">
      <h2>Ajouter ou modifier un dupe</h2>
      <form id="admin-dupe-form" class="form-grid form-grid-2">
        <div class="field">
          <label for="dupe-slug">Slug URL (ex: rhode-vs-byoma)</label>
          <input id="dupe-slug" name="slug" type="text" required>
        </div>
        <div class="field">
          <label for="dupe-active">Actif principal</label>
          <select id="dupe-active" name="activeSlug" required>
            ${actives.map((a) => `<option value="${escapeHtml(a.slug)}">${escapeHtml(a.name)}</option>`).join('')}
          </select>
        </div>
        <div class="field">
          <label for="dupe-cat">Catégorie</label>
          <input id="dupe-cat" name="category" type="text" placeholder="Sérum Éclat" required>
        </div>
        <div class="field">
          <label for="dupe-sim">Score de similitude (0–100)</label>
          <input id="dupe-sim" name="similarityScore" type="number" min="0" max="100" value="85" required>
        </div>
        <div class="field">
          <label for="dupe-orig-brand">Marque originale</label>
          <input id="dupe-orig-brand" name="originalBrand" type="text" required>
        </div>
        <div class="field">
          <label for="dupe-orig-name">Nom produit original</label>
          <input id="dupe-orig-name" name="originalName" type="text" required>
        </div>
        <div class="field">
          <label for="dupe-orig-price">Prix original (€)</label>
          <input id="dupe-orig-price" name="originalPrice" type="number" step="0.01" required>
        </div>
        <div class="field">
          <label for="dupe-orig-vol">Contenance originale (ml)</label>
          <input id="dupe-orig-vol" name="originalVolumeMl" type="number" value="30" required>
        </div>
        <div class="field">
          <label for="dupe-brand">Marque dupe</label>
          <input id="dupe-brand" name="dupeBrand" type="text" required>
        </div>
        <div class="field">
          <label for="dupe-name">Nom produit dupe</label>
          <input id="dupe-name" name="dupeName" type="text" required>
        </div>
        <div class="field">
          <label for="dupe-price">Prix dupe (€)</label>
          <input id="dupe-price" name="dupePrice" type="number" step="0.01" required>
        </div>
        <div class="field">
          <label for="dupe-vol">Contenance dupe (ml)</label>
          <input id="dupe-vol" name="dupeVolumeMl" type="number" value="30" required>
        </div>
        <div class="field" style="grid-column:1 / -1">
          <label for="dupe-summary">Résumé comparatif</label>
          <textarea id="dupe-summary" name="summary" required></textarea>
        </div>
        <div class="field" style="grid-column:1 / -1">
          <label for="dupe-diff">Différences clés</label>
          <textarea id="dupe-diff" name="keyDifferences"></textarea>
        </div>
        <div class="field">
          <label for="dupe-amazon">URL Amazon FR ou ASIN (ex : B0...)</label>
          <input id="dupe-amazon" name="amazonUrl" type="text" placeholder="ex : B08XYZ1234 ou https://www.amazon.fr/dp/...">
        </div>
        <div class="field">
          <label for="dupe-sephora">URL Sephora FR</label>
          <input id="dupe-sephora" name="sephoraUrl" type="url">
        </div>
        <div class="field" style="grid-column:1 / -1">
          <label for="dupe-nocibe">URL Nocibé</label>
          <input id="dupe-nocibe" name="nocibeUrl" type="url">
        </div>
        <div style="grid-column:1 / -1">
          <button type="submit" class="btn-primary">Publier le dupe</button>
        </div>
      </form>
    </section>

    <section class="surface section-block">
      <h2>Liens Amazon directs (ASIN)</h2>
      <p class="gsc-hint">Colle un ASIN (ex : <code>B0…</code>) ou une URL produit Amazon.fr pour passer un dupe en lien direct <code>/dp/</code>.</p>
      <div id="admin-amazon-links" class="admin-link-list"></div>
    </section>

    <section class="surface section-block">
      <h2>Dupes existants &amp; clics</h2>
      <div class="table-wrap" role="region" tabindex="0" aria-label="Liste des dupes et statistiques">
        <table class="clean-table">
          <caption>Liste des comparatifs enregistrés</caption>
          <thead>
            <tr>
              <th scope="col">Comparatif</th>
              <th scope="col">Clics</th>
              <th scope="col">Votes</th>
              <th scope="col">Action</th>
            </tr>
          </thead>
          <tbody id="admin-dupes-tbody"></tbody>
        </table>
      </div>
    </section>
  </div>
  `;
}

export function renderGuidesIndexPage({ guides = [] }) {
  return `
  <section class="hero-apothecary">
    <p class="eyebrow">Dossiers éditoriaux</p>
    <h1>Guides skincare &amp; comparatifs dupes</h1>
    <p class="lead">Des analyses concrètes en français pour choisir les bons actifs, éviter les mélanges irritants et économiser au 10 ml.</p>
  </section>
  <div class="cards-grid">
    ${guides
      .map(
        (g) => `<a href="/guides/${escapeHtml(g.slug)}" class="card-link">
          <span class="card-kicker">${escapeHtml(g.kicker)} · ${escapeHtml(g.readTime)}</span>
          <h2>${escapeHtml(g.title)}</h2>
          <p class="pair-result-body">${escapeHtml(g.description)}</p>
          <p class="card-kicker" style="margin-top:6px">${escapeHtml(g.updatedLabel)}</p>
        </a>`
      )
      .join('')}
  </div>
  `;
}

export function renderGuideDetailPage({ guide, featuredDupes = [], otherGuides = [], actives = [], hasAwin = false }) {
  const activeMap = new Map(actives.map((a) => [a.slug, a]));
  const firstSection = guide.sections[0] || null;
  const remainingSections = guide.sections.slice(1);
  const topDupes = featuredDupes.slice(0, 2);
  const moreDupes = featuredDupes.slice(2, 4);

  const renderSection = (s) => `
    <section class="surface guide-section">
      <h2>${escapeHtml(s.heading)}</h2>
      ${(s.paragraphs || []).map((p) => `<p>${escapeHtml(p)}</p>`).join('')}
      ${
        Array.isArray(s.bullets) && s.bullets.length
          ? `<ul class="guide-bullets">${s.bullets.map((b) => `<li>${escapeHtml(b)}</li>`).join('')}</ul>`
          : ''
      }
    </section>
  `;

  return `
  <nav class="breadcrumb" aria-label="Fil d’Ariane">
    <ol>
      <li><a href="/">Accueil</a></li>
      <li><a href="/guides">Guides</a></li>
      <li aria-current="page">${escapeHtml(guide.kicker)}</li>
    </ol>
  </nav>

  <article class="guide-article">
    <header class="surface">
      <div class="guide-meta-row">
        <span class="meta-tag">${escapeHtml(guide.kicker)}</span>
        <span class="meta-tag">${escapeHtml(guide.readTime)}</span>
        <span class="meta-tag">${escapeHtml(guide.updatedLabel)}</span>
      </div>
      <h1>${escapeHtml(guide.title)}</h1>
      <p class="lead">${escapeHtml(guide.lead)}</p>
      <div class="guide-takeaway">
        <strong>En bref</strong>
        ${escapeHtml(guide.keyTakeaway)}
      </div>
      <div class="btn-row">
        <a href="/?actifs=${escapeHtml(guide.checkerPreset)}" class="btn-primary">Tester cette routine dans le vérificateur</a>
        <a href="/dupes" class="btn-secondary">Voir tous les dupes</a>
      </div>
    </header>

    ${firstSection ? renderSection(firstSection) : ''}

    ${
      topDupes.length
        ? `<section class="section-block" style="margin-top:0">
            <h2>Sélection rapide &amp; prix au 10 ml</h2>
            <p class="card-kicker" style="margin:0 0 12px">Prix indicatifs · Prix &amp; disponibilité en temps réel sur le site marchand · Liens partenaires</p>
            <div class="cards-grid">
              ${topDupes.map((d) => renderDupeCard(d, activeMap, { hasAwin })).join('')}
            </div>
          </section>`
        : ''
    }

    ${remainingSections.map(renderSection).join('')}

    ${
      moreDupes.length
        ? `<section class="section-block" style="margin-top:0">
            <h2>Autres alternatives recommandées</h2>
            <p class="card-kicker" style="margin:0 0 12px">Prix indicatifs · Prix &amp; disponibilité en temps réel sur le site marchand · Liens partenaires</p>
            <div class="cards-grid">
              ${moreDupes.map((d) => renderDupeCard(d, activeMap, { hasAwin })).join('')}
            </div>
          </section>`
        : ''
    }

    ${
      Array.isArray(guide.relatedPairs) && guide.relatedPairs.length
        ? `<section class="surface">
            <h2>Associations d’actifs à vérifier</h2>
            <p class="pair-result-body">Consulte le verdict détaillé matin / soir pour chaque duo :</p>
            <div class="guide-pairs-row">
              ${guide.relatedPairs
                .map((rp) => `<a href="/melanger/${escapeHtml(rp.slug)}" class="chip">${escapeHtml(rp.label)} →</a>`)
                .join('')}
            </div>
          </section>`
        : ''
    }

    ${
      Array.isArray(guide.faq) && guide.faq.length
        ? `<section class="surface">
            <h2>Questions fréquentes</h2>
            <div class="faq-list">
              ${guide.faq
                .map(
                  (item) => `<details name="faq">
                    <summary>${escapeHtml(item.q)}</summary>
                    <p>${escapeHtml(item.a)}</p>
                  </details>`
                )
                .join('')}
            </div>
          </section>`
        : ''
    }

    ${
      otherGuides.length
        ? `<section class="section-block" style="margin-top:0">
            <h2>Autres guides à lire</h2>
            <div class="cards-grid">
              ${otherGuides
                .map(
                  (g) => `<a href="/guides/${escapeHtml(g.slug)}" class="card-link">
                    <span class="card-kicker">${escapeHtml(g.kicker)} · ${escapeHtml(g.readTime)}</span>
                    <h3>${escapeHtml(g.title)}</h3>
                  </a>`
                )
                .join('')}
            </div>
          </section>`
        : ''
    }
  </article>
  `;
}

export function renderLegalPage({ disclosureNote }) {
  const amazonPhrase = 'En tant que Partenaire Amazon, je réalise un bénéfice sur les achats remplissant les conditions requises.';
  const fullDisclosure = disclosureNote.includes('Partenaire Amazon')
    ? disclosureNote
    : `${disclosureNote} ${amazonPhrase}`;
  return `
  <article class="surface">
    <p class="eyebrow">Transparence &amp; Conformité</p>
    <h1>Mentions légales, disclaimer cosmétique et confidentialité</h1>

    <h2>Avertissement cosmétique</h2>
    <p>Les informations proposées sur <strong>Formule Claire</strong> sont fournies à titre purement informatif et pédagogique sur les ingrédients cosmétiques courants. Elles ne constituent en aucun cas un avis médical, un diagnostic dermatologique ni une prescription. En cas d’acné sévère, d’eczéma, de rosacée, de grossesse, d’allaitement ou de réaction cutanée persistante, consulte un dermatologue ou un pharmacien.</p>

    <h2>Transparence sur l’affiliation</h2>
    <p><strong>${escapeHtml(fullDisclosure)}</strong></p>
    <p>Les prix affichés sur les fiches comparatives sont des <strong>prix indicatifs constatés en boutique</strong> et peuvent évoluer librement sur les sites marchands (Amazon, Sephora, Nocibé). Ils ne constituent pas un relevé tarifaire en temps réel. Les scores de similitude reposent sur les actifs clés déclarés et les retours communautaires.</p>

    <h2>Données personnelles (RGPD)</h2>
    <p>Tu peux utiliser le vérificateur de routine et consulter l’ensemble des fiches sans créer de compte. Lorsque tu choisis de te connecter avec Google, nous utilisons uniquement ton identifiant et ton adresse e-mail afin de sauvegarder tes routines personnelles dans « Ma Trousse » et d’éviter les votes multiples sur les dupes. Tu peux supprimer tes routines à tout moment depuis ta trousse.</p>
  </article>
  `;
}
