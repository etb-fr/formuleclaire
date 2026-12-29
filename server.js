import express from 'express';
import compression from 'compression';
import path from 'node:path';
import {
  ADMIN_EMAIL,
  ensureSeeded,
  getActives,
  getDupes,
  getAffiliateConfig,
  getSiteSeoConfig,
  updateSiteSeoConfig,
  recordSearchQuery,
  getSearchStats,
  recordPageView,
  getTopPages,
  getAdminAuth,
  decorateAffiliateUrl,
  recordDupeClick,
  submitDupeVote,
  upsertDupe,
  updateDupeAffiliateLinks,
  deleteDupe,
  updateActive,
  updateAffiliateConfig,
  getIndexNowState,
  markIndexNowSubmitted,
} from './src/services/firestoreService.js';
import {
  evaluateRoutine,
  getPairCompatibility,
  makePairSlug,
  parsePairSlug,
  VIRAL_PRODUCTS,
} from './src/data/compatibilityEngine.js';
import { ROUTINE_GUIDES } from './src/data/routinesGuides.js';
import { SEO_GUIDES } from './src/data/seoGuides.js';
import { renderLayout } from './src/views/layout.js';
import {
  makeBrandSlug,
  buildBrandDirectory,
  buildDupeFaq,
  buildActiveFaq,
  buildRoutineFaq,
  renderHomePage,
  renderPairPage,
  renderActifsIndexPage,
  renderActifDetailPage,
  renderDupesIndexPage,
  renderDupeDetailPage,
  renderTopDupesPage,
  renderBrandsIndexPage,
  renderBrandDetailPage,
  renderRoutinesIndexPage,
  renderRoutineDetailPage,
  renderGuidesIndexPage,
  renderGuideDetailPage,
  renderTroussePage,
  renderAdminPage,
  renderLegalPage,
} from './src/views/pages.js';

const app = express();
app.disable('x-powered-by');
app.set('trust proxy', 1);
app.use(compression());
app.use(express.json({ limit: '256kb' }));
app.use(express.static(path.resolve('public'), { maxAge: '1h', index: false }));

function getBaseUrl(req) {
  const proto = req.get('x-forwarded-proto') || req.protocol || 'https';
  const host = req.get('x-forwarded-host') || req.get('host') || 'localhost:8080';
  return `${proto}://${host}`;
}

function isHumanRequest(req) {
  const ua = req.get('user-agent') || '';
  return !/bot|crawl|spider|slurp|bingpreview|lighthouse|headless|curl|wget|facebookexternalhit|pinterest/i.test(ua);
}

const telemetryRateBuckets = new Map();
function allowTelemetry(ip) {
  const key = String(ip || 'unknown');
  const now = Date.now();
  const windowMs = 60_000;
  let bucket = telemetryRateBuckets.get(key);
  if (!bucket || now > bucket.resetAt) {
    bucket = { count: 0, resetAt: now + windowMs };
    telemetryRateBuckets.set(key, bucket);
    if (telemetryRateBuckets.size > 1000) {
      for (const [k, v] of telemetryRateBuckets.entries()) {
        if (now > v.resetAt) telemetryRateBuckets.delete(k);
      }
    }
  }
  bucket.count += 1;
  return bucket.count <= 25;
}

async function verifyBearerToken(req) {
  const header = req.get('authorization') || '';
  if (!header.startsWith('Bearer ')) return null;
  const token = header.slice(7).trim();
  if (!token) return null;
  try {
    return await getAdminAuth().verifyIdToken(token);
  } catch {
    return null;
  }
}

async function requireAuth(req, res, next) {
  const decoded = await verifyBearerToken(req);
  if (!decoded) {
    return res.status(401).json({ error: 'Authentification requise.' });
  }
  req.user = decoded;
  return next();
}

async function requireAdmin(req, res, next) {
  const decoded = await verifyBearerToken(req);
  if (!decoded) {
    return res.status(401).json({ error: 'Authentification requise.' });
  }
  if (decoded.email !== ADMIN_EMAIL || decoded.email_verified !== true) {
    return res.status(403).json({ error: 'Accès administrateur refusé.' });
  }
  req.user = decoded;
  return next();
}

// --- ROUTES SSR PRINCIPALES ---

app.get('/', async (req, res) => {
  const [actives, dupes, aff, seo] = await Promise.all([
    getActives(),
    getDupes(),
    getAffiliateConfig(),
    getSiteSeoConfig(),
  ]);
  const validSet = new Set(actives.map((a) => a.slug));
  const rawPre = String(req.query.actifs || '').split(',').map((s) => s.trim()).filter((s) => validSet.has(s));
  const baseUrl = getBaseUrl(req);
  if (isHumanRequest(req)) recordPageView('/');

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'WebApplication',
    name: 'Formule Claire',
    url: baseUrl,
    applicationCategory: 'HealthApplication',
    operatingSystem: 'All',
    inLanguage: 'fr-FR',
    description: 'Vérificateur gratuit de compatibilité d’actifs skincare, score barrière cutanée et comparateur de dupes d’actifs.',
  };

  const compactDupes = dupes.map((d) => ({
    slug: d.slug,
    activeSlug: d.activeSlug,
    category: d.category,
    originalBrand: d.originalBrand,
    originalName: d.originalName,
    originalPrice: d.originalPrice,
    originalVolumeMl: d.originalVolumeMl,
    dupeBrand: d.dupeBrand,
    dupeName: d.dupeName,
    dupePrice: d.dupePrice,
    dupeVolumeMl: d.dupeVolumeMl,
    amazonUrl: d.amazonUrl,
    sephoraUrl: d.sephoraUrl,
    nocibeUrl: d.nocibeUrl,
    agreeCount: d.agreeCount,
    disagreeCount: d.disagreeCount,
  }));

  const html = renderLayout({
    title: 'Formule Claire — Vérificateur skincare & Dupes d’actifs',
    description:
      'Vérifie gratuitement si tes actifs skincare sont compatibles (rétinol, vitamine C, niacinamide, PDRN, ectoïne…), calcule ton score barrière cutanée et compare les meilleurs dupes.',
    canonicalPath: '/',
    baseUrl,
    activeNav: 'verifier',
    jsonLd,
    disclosureNote: aff.disclosureNote,
    googleSiteVerification: seo.googleSiteVerification,
    pinterestDomainVerify: seo.pinterestDomainVerify,
    pageData: {
      page: 'home',
      actives,
      dupes: compactDupes,
      products: VIRAL_PRODUCTS,
      preselected: rawPre.slice(0, 12),
    },
    body: renderHomePage({ actives, dupes, routines: ROUTINE_GUIDES, guides: SEO_GUIDES, preselected: rawPre, hasAwin: Boolean(aff.awinPublisherId) }),
  });
  res.status(200).send(html);
});

app.get('/melanger/:pairSlug', async (req, res) => {
  const [actives, dupes, aff, seo] = await Promise.all([getActives(), getDupes(), getAffiliateConfig(), getSiteSeoConfig()]);
  const validSet = new Set(actives.map((a) => a.slug));
  const parsed = parsePairSlug(req.params.pairSlug, validSet);
  if (!parsed) {
    return res.status(404).send(
      renderLayout({
        title: 'Combinaison introuvable',
        description: 'Cette association d’actifs n’existe pas dans notre base.',
        canonicalPath: req.path,
        baseUrl: getBaseUrl(req),
        disclosureNote: aff.disclosureNote,
        googleSiteVerification: seo.googleSiteVerification,
    pinterestDomainVerify: seo.pinterestDomainVerify,
        body: '<section class="surface"><h1>Combinaison introuvable</h1><p>Retournez au vérificateur pour sélectionner deux actifs valides.</p><a href="/" class="btn-primary">Ouvrir le vérificateur</a></section>',
      })
    );
  }

  if (req.params.pairSlug !== parsed.canonical) {
    return res.redirect(301, `/melanger/${parsed.canonical}`);
  }

  const canonicalPath = `/melanger/${parsed.canonical}`;
  if (isHumanRequest(req)) recordPageView(canonicalPath);

  const activeMap = new Map(actives.map((a) => [a.slug, a]));
  const activeA = activeMap.get(parsed.a);
  const activeB = activeMap.get(parsed.b);
  const compatibility = getPairCompatibility(activeA, activeB);
  const evalRes = evaluateRoutine([activeA.slug, activeB.slug], activeMap);
  const relatedDupes = dupes.filter((d) => d.activeSlug === activeA.slug || d.activeSlug === activeB.slug).slice(0, 4);
  const baseUrl = getBaseUrl(req);

  const jsonLd = [
    {
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: [
        {
          '@type': 'Question',
          name: `Peut-on mélanger ${activeA.name} et ${activeB.name} ?`,
          acceptedAnswer: {
            '@type': 'Answer',
            text: `${compatibility.meta.label}. ${compatibility.reason} ${compatibility.routineAdvice}`,
          },
        },
      ],
    },
    {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Accueil', item: `${baseUrl}/` },
        { '@type': 'ListItem', position: 2, name: 'Actifs', item: `${baseUrl}/actifs` },
        { '@type': 'ListItem', position: 3, name: `${activeA.name} + ${activeB.name}`, item: `${baseUrl}${canonicalPath}` },
      ],
    },
  ];

  const html = renderLayout({
    title: `Peut-on mélanger ${activeA.name} et ${activeB.name} ?`,
    description: `${compatibility.meta.label} : ${compatibility.headline}. Ordre d’application matin et soir et alternatives accessibles.`,
    canonicalPath,
    baseUrl,
    activeNav: 'verifier',
    jsonLd,
    disclosureNote: aff.disclosureNote,
    googleSiteVerification: seo.googleSiteVerification,
    pinterestDomainVerify: seo.pinterestDomainVerify,
    pageData: {
      page: 'pair',
      actives: [activeA, activeB],
      pair: {
        aSlug: activeA.slug,
        bSlug: activeB.slug,
        aName: activeA.name,
        bName: activeB.name,
        pairSlug: parsed.canonical,
        status: compatibility.status,
        label: compatibility.meta.label,
        headline: compatibility.headline,
        routineAdvice: compatibility.routineAdvice,
        phNote: compatibility.phNote,
        needsSpf: Boolean(activeA.photosensitizing || activeB.photosensitizing),
        morning: evalRes.morning.map((x) => x.name),
        evening: evalRes.evening.map((x) => x.name),
        eveningAlt: evalRes.eveningAlt.map((x) => x.name),
      },
    },
    body: renderPairPage({ activeA, activeB, compatibility, relatedDupes, actives, hasAwin: Boolean(aff.awinPublisherId) }),
  });
  return res.status(200).send(html);
});

app.get('/actifs', async (req, res) => {
  const [actives, aff, seo] = await Promise.all([getActives(), getAffiliateConfig(), getSiteSeoConfig()]);
  if (isHumanRequest(req)) recordPageView('/actifs');
  const html = renderLayout({
    title: 'Les 24 actifs skincare expliqués (dont PDRN, Ectoïne, Rétinal)',
    description: 'Guide apothicaire des 24 actifs skincare essentiels et nouveaux actifs en vogue : dosages, moment d’application et compatibilités.',
    canonicalPath: '/actifs',
    baseUrl: getBaseUrl(req),
    activeNav: 'actifs',
    disclosureNote: aff.disclosureNote,
    googleSiteVerification: seo.googleSiteVerification,
    pinterestDomainVerify: seo.pinterestDomainVerify,
    body: renderActifsIndexPage({ actives }),
  });
  res.status(200).send(html);
});

app.get('/actifs/:slug', async (req, res) => {
  const [actives, dupes, aff, seo] = await Promise.all([getActives(), getDupes(), getAffiliateConfig(), getSiteSeoConfig()]);
  const active = actives.find((a) => a.slug === req.params.slug);
  if (!active) {
    return res.status(404).send(
      renderLayout({
        title: 'Actif introuvable',
        description: 'Fiche actif introuvable.',
        canonicalPath: req.path,
        baseUrl: getBaseUrl(req),
        activeNav: 'actifs',
        disclosureNote: aff.disclosureNote,
        googleSiteVerification: seo.googleSiteVerification,
    pinterestDomainVerify: seo.pinterestDomainVerify,
        body: '<section class="surface"><h1>Actif introuvable</h1><a href="/actifs" class="btn-primary">Voir tous les actifs</a></section>',
      })
    );
  }
  const canonicalPath = `/actifs/${active.slug}`;
  if (isHumanRequest(req)) recordPageView(canonicalPath);
  const relatedDupes = dupes.filter((d) => d.activeSlug === active.slug);
  const baseUrl = getBaseUrl(req);
  const activeFaq = buildActiveFaq(active);
  const jsonLd = [
    {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Accueil', item: `${baseUrl}/` },
        { '@type': 'ListItem', position: 2, name: 'Actifs', item: `${baseUrl}/actifs` },
        { '@type': 'ListItem', position: 3, name: active.name, item: `${baseUrl}${canonicalPath}` },
      ],
    },
    {
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: activeFaq.map((item) => ({
        '@type': 'Question',
        name: item.q,
        acceptedAnswer: { '@type': 'Answer', text: item.a },
      })),
    },
  ];
  const html = renderLayout({
    title: `${active.name} : bienfaits, dosage et compatibilités`,
    description: `${active.shortBenefit} Découvre avec quels actifs mélanger ${active.name} et lesquels éviter.`,
    canonicalPath,
    baseUrl,
    activeNav: 'actifs',
    jsonLd,
    disclosureNote: aff.disclosureNote,
    googleSiteVerification: seo.googleSiteVerification,
    pinterestDomainVerify: seo.pinterestDomainVerify,
    body: renderActifDetailPage({ active, actives, relatedDupes, hasAwin: Boolean(aff.awinPublisherId) }),
  });
  return res.status(200).send(html);
});

app.get('/dupes', async (req, res) => {
  const [actives, dupes, aff, seo] = await Promise.all([getActives(), getDupes(), getAffiliateConfig(), getSiteSeoConfig()]);
  if (isHumanRequest(req)) recordPageView('/dupes');
  const html = renderLayout({
    title: 'Dupes d’actifs skincare : même molécule, prix réduit',
    description: 'Comparateur indépendant de dupes skincare en France : prix au 10 ml, économie réelle et votes de la communauté.',
    canonicalPath: '/dupes',
    baseUrl: getBaseUrl(req),
    activeNav: 'dupes',
    disclosureNote: aff.disclosureNote,
    googleSiteVerification: seo.googleSiteVerification,
    pinterestDomainVerify: seo.pinterestDomainVerify,
    pageData: { page: 'dupes' },
    body: renderDupesIndexPage({ dupes, actives, hasAwin: Boolean(aff.awinPublisherId) }),
  });
  res.status(200).send(html);
});

app.get('/dupes/:slug', async (req, res) => {
  const [actives, dupes, aff, seo] = await Promise.all([getActives(), getDupes(), getAffiliateConfig(), getSiteSeoConfig()]);
  const dupe = dupes.find((d) => d.slug === req.params.slug);
  if (!dupe) {
    return res.status(404).send(
      renderLayout({
        title: 'Dupe introuvable',
        description: 'Comparatif introuvable.',
        canonicalPath: req.path,
        baseUrl: getBaseUrl(req),
        activeNav: 'dupes',
        disclosureNote: aff.disclosureNote,
        googleSiteVerification: seo.googleSiteVerification,
    pinterestDomainVerify: seo.pinterestDomainVerify,
        body: '<section class="surface"><h1>Comparatif introuvable</h1><a href="/dupes" class="btn-primary">Voir tous les dupes</a></section>',
      })
    );
  }
  const canonicalPath = `/dupes/${dupe.slug}`;
  if (isHumanRequest(req)) recordPageView(canonicalPath);
  const active = actives.find((a) => a.slug === dupe.activeSlug);
  const otherDupes = dupes.filter((d) => d.slug !== dupe.slug);
  const baseUrl = getBaseUrl(req);
  const dupeFaq = buildDupeFaq(dupe, active);
  const jsonLd = [
    {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Accueil', item: `${baseUrl}/` },
        { '@type': 'ListItem', position: 2, name: 'Dupes', item: `${baseUrl}/dupes` },
        { '@type': 'ListItem', position: 3, name: `${dupe.dupeBrand} vs ${dupe.originalBrand}`, item: `${baseUrl}${canonicalPath}` },
      ],
    },
    {
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: dupeFaq.map((item) => ({
        '@type': 'Question',
        name: item.q,
        acceptedAnswer: { '@type': 'Answer', text: item.a },
      })),
    },
  ];
  const html = renderLayout({
    title: `Dupe ${dupe.originalBrand} ${dupe.originalName} : ${dupe.dupeBrand} ${dupe.dupeName}`,
    description: dupe.summary,
    canonicalPath,
    baseUrl,
    activeNav: 'dupes',
    jsonLd,
    disclosureNote: aff.disclosureNote,
    googleSiteVerification: seo.googleSiteVerification,
    pinterestDomainVerify: seo.pinterestDomainVerify,
    pageData: {
      page: 'dupe-detail',
      dupe: {
        slug: dupe.slug,
        category: dupe.category,
        activeName: active ? active.name : dupe.activeSlug,
        originalBrand: dupe.originalBrand,
        originalName: dupe.originalName,
        originalPrice: dupe.originalPrice,
        originalVolumeMl: dupe.originalVolumeMl,
        dupeBrand: dupe.dupeBrand,
        dupeName: dupe.dupeName,
        dupePrice: dupe.dupePrice,
        dupeVolumeMl: dupe.dupeVolumeMl,
        similarityScore: dupe.similarityScore,
        summary: dupe.summary,
        agreeCount: dupe.agreeCount,
        disagreeCount: dupe.disagreeCount,
      },
    },
    body: renderDupeDetailPage({ dupe, active, otherDupes, actives, hasAwin: Boolean(aff.awinPublisherId) }),
  });
  return res.status(200).send(html);
});

app.get('/top-dupes', async (req, res) => {
  const [actives, dupes, aff, seo] = await Promise.all([getActives(), getDupes(), getAffiliateConfig(), getSiteSeoConfig()]);
  if (isHumanRequest(req)) recordPageView('/top-dupes');
  const baseUrl = getBaseUrl(req);
  const ranked = [...dupes].sort((a, b) => {
    const aOrig10 = (Number(a.originalPrice) / (Number(a.originalVolumeMl) || 30)) * 10;
    const aDupe10 = (Number(a.dupePrice) / (Number(a.dupeVolumeMl) || 30)) * 10;
    const aPct = aOrig10 > 0 ? ((aOrig10 - aDupe10) / aOrig10) * 100 : 0;
    const bOrig10 = (Number(b.originalPrice) / (Number(b.originalVolumeMl) || 30)) * 10;
    const bDupe10 = (Number(b.dupePrice) / (Number(b.dupeVolumeMl) || 30)) * 10;
    const bPct = bOrig10 > 0 ? ((bOrig10 - bDupe10) / bOrig10) * 100 : 0;
    return bPct - aPct || (b.similarityScore || 0) - (a.similarityScore || 0);
  });
  const jsonLd = [
    {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Accueil', item: `${baseUrl}/` },
        { '@type': 'ListItem', position: 2, name: 'Dupes', item: `${baseUrl}/dupes` },
        { '@type': 'ListItem', position: 3, name: 'Top dupes', item: `${baseUrl}/top-dupes` },
      ],
    },
    {
      '@context': 'https://schema.org',
      '@type': 'ItemList',
      name: 'Top dupes skincare par économie au 10 ml',
      itemListElement: ranked.slice(0, 25).map((d, idx) => ({
        '@type': 'ListItem',
        position: idx + 1,
        name: `${d.dupeBrand} ${d.dupeName} (dupe ${d.originalBrand} ${d.originalName})`,
        url: `${baseUrl}/dupes/${d.slug}`,
      })),
    },
  ];
  const html = renderLayout({
    title: 'Top dupes skincare : classement des plus grosses économies au 10 ml',
    description: 'Classement complet des dupes skincare disponibles en France, triés par réduction réelle au 10 ml.',
    canonicalPath: '/top-dupes',
    baseUrl,
    activeNav: 'dupes',
    jsonLd,
    disclosureNote: aff.disclosureNote,
    googleSiteVerification: seo.googleSiteVerification,
    pinterestDomainVerify: seo.pinterestDomainVerify,
    body: renderTopDupesPage({ dupes, actives, hasAwin: Boolean(aff.awinPublisherId) }),
  });
  res.status(200).send(html);
});

app.get('/marques', async (req, res) => {
  const [dupes, aff, seo] = await Promise.all([getDupes(), getAffiliateConfig(), getSiteSeoConfig()]);
  if (isHumanRequest(req)) recordPageView('/marques');
  const brands = buildBrandDirectory(dupes);
  const baseUrl = getBaseUrl(req);
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Accueil', item: `${baseUrl}/` },
      { '@type': 'ListItem', position: 2, name: 'Dupes', item: `${baseUrl}/dupes` },
      { '@type': 'ListItem', position: 3, name: 'Marques', item: `${baseUrl}/marques` },
    ],
  };
  const html = renderLayout({
    title: 'Dupes skincare par marque : index complet',
    description: 'Parcours toutes les marques cultes et alternatives accessibles (Rhode, COSRX, Byoma, The Ordinary, La Roche-Posay…) comparées au 10 ml.',
    canonicalPath: '/marques',
    baseUrl,
    activeNav: 'dupes',
    jsonLd,
    disclosureNote: aff.disclosureNote,
    googleSiteVerification: seo.googleSiteVerification,
    pinterestDomainVerify: seo.pinterestDomainVerify,
    body: renderBrandsIndexPage({ brands }),
  });
  res.status(200).send(html);
});

app.get('/marques/:slug', async (req, res) => {
  const [actives, dupes, aff, seo] = await Promise.all([getActives(), getDupes(), getAffiliateConfig(), getSiteSeoConfig()]);
  const brands = buildBrandDirectory(dupes);
  const requestedSlug = makeBrandSlug(req.params.slug);
  const brand = brands.find((b) => b.slug === requestedSlug);
  const baseUrl = getBaseUrl(req);
  if (!brand) {
    return res.status(404).send(
      renderLayout({
        title: 'Marque introuvable',
        description: 'Cette marque n’est pas encore dans notre comparateur.',
        canonicalPath: req.path,
        baseUrl,
        activeNav: 'dupes',
        disclosureNote: aff.disclosureNote,
        googleSiteVerification: seo.googleSiteVerification,
        pinterestDomainVerify: seo.pinterestDomainVerify,
        body: '<section class="surface"><h1>Marque introuvable</h1><a href="/marques" class="btn-primary">Voir toutes les marques</a></section>',
      })
    );
  }
  const canonicalPath = `/marques/${brand.slug}`;
  if (req.params.slug !== brand.slug) {
    return res.redirect(301, canonicalPath);
  }
  if (isHumanRequest(req)) recordPageView(canonicalPath);
  const otherBrands = brands.filter((b) => b.slug !== brand.slug);
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Accueil', item: `${baseUrl}/` },
      { '@type': 'ListItem', position: 2, name: 'Marques', item: `${baseUrl}/marques` },
      { '@type': 'ListItem', position: 3, name: brand.name, item: `${baseUrl}${canonicalPath}` },
    ],
  };
  const html = renderLayout({
    title: `Dupes ${brand.name} : comparatifs et prix au 10 ml`,
    description: `Tous les dupes skincare et comparatifs autour de ${brand.name} en France : actifs proches, prix au 10 ml et votes communauté.`,
    canonicalPath,
    baseUrl,
    activeNav: 'dupes',
    jsonLd,
    disclosureNote: aff.disclosureNote,
    googleSiteVerification: seo.googleSiteVerification,
    pinterestDomainVerify: seo.pinterestDomainVerify,
    body: renderBrandDetailPage({ brand, actives, otherBrands, hasAwin: Boolean(aff.awinPublisherId) }),
  });
  return res.status(200).send(html);
});

app.get('/routines', async (req, res) => {
  const [actives, aff, seo] = await Promise.all([getActives(), getAffiliateConfig(), getSiteSeoConfig()]);
  if (isHumanRequest(req)) recordPageView('/routines');
  const html = renderLayout({
    title: 'Routines skincare petit budget',
    description: 'Quatre routines prêtes à l’emploi (imperfections, taches, barrière cutanée, K-Beauty petit budget) avec des actifs compatibles.',
    canonicalPath: '/routines',
    baseUrl: getBaseUrl(req),
    activeNav: 'routines',
    disclosureNote: aff.disclosureNote,
    googleSiteVerification: seo.googleSiteVerification,
    pinterestDomainVerify: seo.pinterestDomainVerify,
    body: renderRoutinesIndexPage({ routines: ROUTINE_GUIDES, actives }),
  });
  res.status(200).send(html);
});

app.get('/routines/:slug', async (req, res) => {
  const [actives, dupes, aff, seo] = await Promise.all([getActives(), getDupes(), getAffiliateConfig(), getSiteSeoConfig()]);
  const routine = ROUTINE_GUIDES.find((r) => r.slug === req.params.slug);
  if (!routine) {
    return res.status(404).send(
      renderLayout({
        title: 'Routine introuvable',
        description: 'Guide introuvable.',
        canonicalPath: req.path,
        baseUrl: getBaseUrl(req),
        activeNav: 'routines',
        disclosureNote: aff.disclosureNote,
        googleSiteVerification: seo.googleSiteVerification,
    pinterestDomainVerify: seo.pinterestDomainVerify,
        body: '<section class="surface"><h1>Routine introuvable</h1><a href="/routines" class="btn-primary">Voir toutes les routines</a></section>',
      })
    );
  }
  const canonicalPath = `/routines/${routine.slug}`;
  if (isHumanRequest(req)) recordPageView(canonicalPath);
  const relatedDupes = dupes.filter((d) => routine.activeSlugs.includes(d.activeSlug)).slice(0, 4);
  const baseUrl = getBaseUrl(req);
  const routineFaq = buildRoutineFaq(routine);
  const jsonLd = [
    {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Accueil', item: `${baseUrl}/` },
        { '@type': 'ListItem', position: 2, name: 'Routines', item: `${baseUrl}/routines` },
        { '@type': 'ListItem', position: 3, name: routine.title, item: `${baseUrl}${canonicalPath}` },
      ],
    },
    {
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: routineFaq.map((item) => ({
        '@type': 'Question',
        name: item.q,
        acceptedAnswer: { '@type': 'Answer', text: item.a },
      })),
    },
  ];
  const html = renderLayout({
    title: `${routine.title} (${routine.budget})`,
    description: routine.subtitle,
    canonicalPath,
    baseUrl,
    activeNav: 'routines',
    jsonLd,
    disclosureNote: aff.disclosureNote,
    googleSiteVerification: seo.googleSiteVerification,
    pinterestDomainVerify: seo.pinterestDomainVerify,
    body: renderRoutineDetailPage({ routine, actives, relatedDupes, hasAwin: Boolean(aff.awinPublisherId) }),
  });
  return res.status(200).send(html);
});

app.get('/guides', async (req, res) => {
  const [aff, seo] = await Promise.all([getAffiliateConfig(), getSiteSeoConfig()]);
  if (isHumanRequest(req)) recordPageView('/guides');
  const html = renderLayout({
    title: 'Guides skincare & comparatifs dupes en France',
    description:
      'Guides complets pour choisir les meilleurs dupes skincare en France, construire une routine K-Beauty petit budget, réussir le skin cycling et éviter les mélanges irritants.',
    canonicalPath: '/guides',
    baseUrl: getBaseUrl(req),
    activeNav: 'routines',
    disclosureNote: aff.disclosureNote,
    googleSiteVerification: seo.googleSiteVerification,
    pinterestDomainVerify: seo.pinterestDomainVerify,
    body: renderGuidesIndexPage({ guides: SEO_GUIDES }),
  });
  res.status(200).send(html);
});

app.get('/guides/:slug', async (req, res) => {
  const [actives, dupes, aff, seo] = await Promise.all([getActives(), getDupes(), getAffiliateConfig(), getSiteSeoConfig()]);
  const guide = SEO_GUIDES.find((g) => g.slug === req.params.slug);
  if (!guide) {
    return res.status(404).send(
      renderLayout({
        title: 'Guide introuvable',
        description: 'Guide éditorial introuvable.',
        canonicalPath: req.path,
        baseUrl: getBaseUrl(req),
        activeNav: 'routines',
        disclosureNote: aff.disclosureNote,
        googleSiteVerification: seo.googleSiteVerification,
        pinterestDomainVerify: seo.pinterestDomainVerify,
        body: '<section class="surface"><h1>Guide introuvable</h1><a href="/guides" class="btn-primary">Voir tous les guides</a></section>',
      })
    );
  }

  const canonicalPath = `/guides/${guide.slug}`;
  if (isHumanRequest(req)) recordPageView(canonicalPath);
  const dupeBySlug = new Map(dupes.map((d) => [d.slug, d]));
  const featuredDupes = (guide.featuredDupeSlugs || []).map((s) => dupeBySlug.get(s)).filter(Boolean);
  const otherGuides = SEO_GUIDES.filter((g) => g.slug !== guide.slug);
  const baseUrl = getBaseUrl(req);

  const jsonLd = [
    {
      '@context': 'https://schema.org',
      '@type': 'Article',
      headline: guide.title,
      description: guide.description,
      inLanguage: 'fr-FR',
      mainEntityOfPage: `${baseUrl}${canonicalPath}`,
      author: { '@type': 'Organization', name: 'Formule Claire' },
      publisher: { '@type': 'Organization', name: 'Formule Claire', url: baseUrl },
    },
    {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Accueil', item: `${baseUrl}/` },
        { '@type': 'ListItem', position: 2, name: 'Guides', item: `${baseUrl}/guides` },
        { '@type': 'ListItem', position: 3, name: guide.title, item: `${baseUrl}${canonicalPath}` },
      ],
    },
  ];
  if (Array.isArray(guide.faq) && guide.faq.length) {
    jsonLd.push({
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: guide.faq.map((item) => ({
        '@type': 'Question',
        name: item.q,
        acceptedAnswer: { '@type': 'Answer', text: item.a },
      })),
    });
  }

  const html = renderLayout({
    title: guide.metaTitle || guide.title,
    description: guide.description,
    canonicalPath,
    baseUrl,
    activeNav: 'routines',
    jsonLd,
    disclosureNote: aff.disclosureNote,
    googleSiteVerification: seo.googleSiteVerification,
    pinterestDomainVerify: seo.pinterestDomainVerify,
    body: renderGuideDetailPage({
      guide,
      featuredDupes,
      otherGuides,
      actives,
      hasAwin: Boolean(aff.awinPublisherId),
    }),
  });
  return res.status(200).send(html);
});

app.get('/trousse', async (req, res) => {
  const [actives, aff, seo] = await Promise.all([getActives(), getAffiliateConfig(), getSiteSeoConfig()]);
  const html = renderLayout({
    title: 'Ma Trousse Skincare',
    description: 'Enregistre tes routines skincare personnelles et vérifie instantanément chaque nouvel actif.',
    canonicalPath: '/trousse',
    baseUrl: getBaseUrl(req),
    activeNav: 'trousse',
    disclosureNote: aff.disclosureNote,
    googleSiteVerification: seo.googleSiteVerification,
    pinterestDomainVerify: seo.pinterestDomainVerify,
    pageData: { page: 'trousse', actives },
    body: renderTroussePage(),
  });
  res.status(200).send(html);
});

app.get('/admin', async (req, res) => {
  const [actives, dupes, aff, seo] = await Promise.all([getActives(), getDupes(), getAffiliateConfig(), getSiteSeoConfig()]);
  const html = renderLayout({
    title: 'Espace éditeur',
    description: 'Administration Formule Claire.',
    canonicalPath: '/admin',
    baseUrl: getBaseUrl(req),
    activeNav: '',
    disclosureNote: aff.disclosureNote,
    googleSiteVerification: seo.googleSiteVerification,
    pinterestDomainVerify: seo.pinterestDomainVerify,
    pageData: { page: 'admin' },
    body: renderAdminPage({ actives, dupes }),
  });
  res.status(200).send(html);
});

app.get('/mentions-legales', async (req, res) => {
  const [aff, seo] = await Promise.all([getAffiliateConfig(), getSiteSeoConfig()]);
  const html = renderLayout({
    title: 'Mentions légales et transparence',
    description: 'Avertissement cosmétique, politique d’affiliation et respect des données personnelles.',
    canonicalPath: '/mentions-legales',
    baseUrl: getBaseUrl(req),
    activeNav: '',
    disclosureNote: aff.disclosureNote,
    googleSiteVerification: seo.googleSiteVerification,
    pinterestDomainVerify: seo.pinterestDomainVerify,
    body: renderLegalPage({ disclosureNote: aff.disclosureNote }),
  });
  res.status(200).send(html);
});

// --- REDIRECTION AFFILIÉE CENTRALISÉE ---

app.get('/go/:dupeId/:merchant', async (req, res) => {
  const merchant = String(req.params.merchant || '').toLowerCase();
  if (!['amazon', 'sephora', 'nocibe'].includes(merchant)) {
    return res.redirect(302, '/dupes');
  }
  const [dupes, aff] = await Promise.all([getDupes(), getAffiliateConfig()]);
  const dupe = dupes.find((d) => d.slug === req.params.dupeId || d.id === req.params.dupeId);
  if (!dupe) {
    return res.redirect(302, '/dupes');
  }
  const rawUrl = merchant === 'amazon' ? dupe.amazonUrl : merchant === 'sephora' ? dupe.sephoraUrl : dupe.nocibeUrl;
  const target = decorateAffiliateUrl(rawUrl, merchant, aff);
  if (!target) {
    return res.redirect(302, `/dupes/${encodeURIComponent(dupe.slug)}`);
  }
  await recordDupeClick(dupe.id);
  return res.redirect(302, target);
});

// --- API PUBLIQUE & AUTHENTIFIÉE ---

app.post('/api/telemetry/search', (req, res) => {
  if (!allowTelemetry(req.ip)) {
    return res.status(429).json({ ok: false });
  }
  const { term, source, matched } = req.body || {};
  recordSearchQuery({ term, source, matched }).catch(() => {});
  return res.json({ ok: true });
});

app.post('/api/dupes/:dupeId/vote', requireAuth, async (req, res) => {
  const verdict = req.body?.verdict;
  if (verdict !== 'agree' && verdict !== 'disagree') {
    return res.status(400).json({ error: 'Verdict invalide (agree ou disagree).' });
  }
  try {
    const result = await submitDupeVote(req.user.uid, req.params.dupeId, verdict);
    return res.json(result);
  } catch (err) {
    return res.status(err.statusCode || 500).json({ error: err.message || 'Erreur lors du vote.' });
  }
});

// --- API ADMIN PROTÉGÉE ---

app.get('/api/admin/overview', requireAdmin, async (req, res) => {
  const [actives, dupes, affiliate, seo, searchStats, topPages] = await Promise.all([
    getActives(),
    getDupes(),
    getAffiliateConfig(),
    getSiteSeoConfig(),
    getSearchStats(),
    getTopPages(),
  ]);
  return res.json({ actives, dupes, affiliate, seo, searchStats, topPages });
});

app.put('/api/admin/seo', requireAdmin, async (req, res) => {
  try {
    const body = req.body || {};
    const payload = {};
    if (Object.prototype.hasOwnProperty.call(body, 'googleSiteVerification')) {
      payload.googleSiteVerification = body.googleSiteVerification;
    }
    if (Object.prototype.hasOwnProperty.call(body, 'pinterestDomainVerify')) {
      payload.pinterestDomainVerify = body.pinterestDomainVerify;
    }
    const saved = await updateSiteSeoConfig(payload);
    return res.json({ ok: true, seo: saved });
  } catch (err) {
    return res.status(err.statusCode || 500).json({ error: err.message });
  }
});

app.put('/api/admin/affiliate', requireAdmin, async (req, res) => {
  try {
    const saved = await updateAffiliateConfig(req.body || {});
    return res.json({ ok: true, affiliate: saved });
  } catch (err) {
    return res.status(err.statusCode || 500).json({ error: err.message });
  }
});

const INDEXNOW_KEY = String(process.env.INDEXNOW_KEY || 'fc2026indexnow8a4e91c2b74d6ea3f0').trim();
const CANONICAL_HOST = 'formuleclaire.cloud.run';

function buildSitemapPaths(actives, dupes) {
  const urls = ['/', '/actifs', '/dupes', '/top-dupes', '/marques', '/routines', '/guides', '/mentions-legales'];
  for (const a of actives) {
    urls.push(`/actifs/${a.slug}`);
  }
  for (let i = 0; i < actives.length; i += 1) {
    for (let j = i + 1; j < actives.length; j += 1) {
      urls.push(`/melanger/${makePairSlug(actives[i].slug, actives[j].slug)}`);
    }
  }
  for (const d of dupes) {
    urls.push(`/dupes/${d.slug}`);
  }
  for (const b of buildBrandDirectory(dupes)) {
    urls.push(`/marques/${b.slug}`);
  }
  for (const r of ROUTINE_GUIDES) {
    urls.push(`/routines/${r.slug}`);
  }
  for (const g of SEO_GUIDES) {
    urls.push(`/guides/${g.slug}`);
  }
  return urls;
}

async function submitUrlsToIndexNow(paths) {
  const uniquePaths = Array.from(
    new Set((paths || []).map((p) => String(p || '').trim()).filter((p) => p.startsWith('/')))
  ).slice(0, 10_000);
  if (!uniquePaths.length) {
    return { ok: false, status: 400, count: 0, body: 'Empty urlList' };
  }
  const urlList = uniquePaths.map((p) => `https://${CANONICAL_HOST}${p}`);
  const payload = {
    host: CANONICAL_HOST,
    key: INDEXNOW_KEY,
    keyLocation: `https://${CANONICAL_HOST}/${INDEXNOW_KEY}.txt`,
    urlList,
  };
  const resp = await fetch('https://api.indexnow.org/indexnow', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
    body: JSON.stringify(payload),
    signal: AbortSignal.timeout(15_000),
  });
  const body = await resp.text().catch(() => '');
  return {
    ok: resp.status === 200 || resp.status === 202,
    status: resp.status,
    count: urlList.length,
    body: body.slice(0, 500),
  };
}

function sleep(ms) {
  return new Promise((resolve) => {
    const t = setTimeout(resolve, ms);
    if (typeof t.unref === 'function') t.unref();
  });
}

async function runInitialIndexNowSync() {
  try {
    const state = await getIndexNowState();
    if ((state?.version || 0) >= 2) {
      return;
    }
    await sleep(10_000);
    const keyUrl = `https://${CANONICAL_HOST}/${INDEXNOW_KEY}.txt`;
    let verified = false;
    for (let attempt = 1; attempt <= 2; attempt += 1) {
      try {
        const check = await fetch(keyUrl, { signal: AbortSignal.timeout(10_000) });
        const text = (await check.text()).trim();
        if (check.status === 200 && text === INDEXNOW_KEY) {
          verified = true;
          break;
        }
        console.warn(`IndexNow key check attempt ${attempt} failed: HTTP ${check.status}`);
      } catch (err) {
        console.warn(`IndexNow key check attempt ${attempt} error:`, err.message);
      }
      if (attempt < 2) await sleep(10_000);
    }
    if (!verified) {
      console.warn('IndexNow initial sync aborted: key file not yet live on canonical host.');
      return;
    }
    const [actives, dupes] = await Promise.all([getActives(), getDupes()]);
    const paths = buildSitemapPaths(actives, dupes);
    const result = await submitUrlsToIndexNow(paths);
    if (result.ok) {
      await markIndexNowSubmitted({ version: 2, status: result.status, urlCount: result.count });
      console.log(`IndexNow initial sync succeeded: HTTP ${result.status} (${result.count} URLs).`);
    } else {
      console.warn(`IndexNow initial sync failed: HTTP ${result.status} ${result.body}`);
    }
  } catch (err) {
    console.warn('IndexNow initial sync error:', err.message);
  }
}

app.post('/api/admin/dupes', requireAdmin, async (req, res) => {
  try {
    const saved = await upsertDupe(req.body || {});
    if (process.env.K_SERVICE) {
      submitUrlsToIndexNow(['/dupes', `/dupes/${saved.slug}`]).catch(() => {});
    }
    return res.json({ ok: true, dupe: saved });
  } catch (err) {
    return res.status(err.statusCode || 500).json({ error: err.message });
  }
});

app.patch('/api/admin/dupes/:slug/links', requireAdmin, async (req, res) => {
  try {
    const saved = await updateDupeAffiliateLinks(req.params.slug, req.body || {});
    return res.json({ ok: true, dupe: saved });
  } catch (err) {
    return res.status(err.statusCode || 500).json({ error: err.message });
  }
});

app.delete('/api/admin/dupes/:slug', requireAdmin, async (req, res) => {
  try {
    await deleteDupe(req.params.slug);
    return res.json({ ok: true });
  } catch (err) {
    return res.status(err.statusCode || 500).json({ error: err.message });
  }
});

app.put('/api/admin/actives/:slug', requireAdmin, async (req, res) => {
  try {
    const saved = await updateActive(req.params.slug, req.body || {});
    if (process.env.K_SERVICE) {
      submitUrlsToIndexNow(['/actifs', `/actifs/${saved.slug}`]).catch(() => {});
    }
    return res.json({ ok: true, active: saved });
  } catch (err) {
    return res.status(err.statusCode || 500).json({ error: err.message });
  }
});

app.post('/api/admin/indexnow', requireAdmin, async (req, res) => {
  try {
    const requested = Array.isArray(req.body?.paths) ? req.body.paths : [];
    let paths = requested;
    if (!paths.length) {
      const [actives, dupes] = await Promise.all([getActives(), getDupes()]);
      paths = buildSitemapPaths(actives, dupes);
    }
    const result = await submitUrlsToIndexNow(paths);
    if (result.ok && !requested.length) {
      await markIndexNowSubmitted({ version: 2, status: result.status, urlCount: result.count }).catch(() => {});
    }
    return res.status(result.ok ? 200 : 502).json(result);
  } catch (err) {
    return res.status(500).json({ ok: false, error: err.message });
  }
});

// --- SEO : INDEXNOW, SITEMAP & ROBOTS ---

app.get(`/${INDEXNOW_KEY}.txt`, (req, res) => {
  res.type('text/plain; charset=utf-8').send(INDEXNOW_KEY);
});

app.get('/robots.txt', (req, res) => {
  const baseUrl = getBaseUrl(req);
  res.type('text/plain').send(`User-agent: *\nAllow: /\nDisallow: /admin\nDisallow: /api/\nDisallow: /go/\nSitemap: ${baseUrl}/sitemap.xml\n`);
});

app.get('/sitemap.xml', async (req, res) => {
  const [actives, dupes] = await Promise.all([getActives(), getDupes()]);
  const baseUrl = getBaseUrl(req);
  const urls = buildSitemapPaths(actives, dupes);

  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls
    .map((u) => `  <url><loc>${baseUrl}${u}</loc></url>`)
    .join('\n')}\n</urlset>`;
  res.type('application/xml').send(xml);
});

// Fallback 404
app.use(async (req, res) => {
  const [aff, seo] = await Promise.all([getAffiliateConfig(), getSiteSeoConfig()]);
  res.status(404).send(
    renderLayout({
      title: 'Page introuvable',
      description: 'Cette page n’existe pas sur Formule Claire.',
      canonicalPath: req.path,
      baseUrl: getBaseUrl(req),
      disclosureNote: aff.disclosureNote,
      googleSiteVerification: seo.googleSiteVerification,
    pinterestDomainVerify: seo.pinterestDomainVerify,
      body: '<section class="surface"><h1>Page introuvable</h1><p>La page demandée a été déplacée ou n’existe pas.</p><a href="/" class="btn-primary">Retour à l’accueil</a></section>',
    })
  );
});

const port = Number(process.env.PORT || 8080);
const host = process.env.K_SERVICE ? '0.0.0.0' : '127.0.0.1';

ensureSeeded().catch(() => {});

app.listen(port, host, () => {
  console.log(`Formule Claire listening on http://localhost:${port}`);
  if (process.env.K_SERVICE) {
    runInitialIndexNowSync().catch(() => {});
  }
});
