import express from 'express';
import compression from 'compression';
import path from 'node:path';
import {
  ADMIN_EMAIL,
  ensureSeeded,
  getActives,
  getDupes,
  getAffiliateConfig,
  getAdminAuth,
  decorateAffiliateUrl,
  recordDupeClick,
  submitDupeVote,
  upsertDupe,
  deleteDupe,
  updateActive,
  updateAffiliateConfig,
} from './src/services/firestoreService.js';
import {
  getPairCompatibility,
  makePairSlug,
  parsePairSlug,
  VIRAL_PRODUCTS,
} from './src/data/compatibilityEngine.js';
import { ROUTINE_GUIDES } from './src/data/routinesGuides.js';
import { renderLayout } from './src/views/layout.js';
import {
  renderHomePage,
  renderPairPage,
  renderActifsIndexPage,
  renderActifDetailPage,
  renderDupesIndexPage,
  renderDupeDetailPage,
  renderRoutinesIndexPage,
  renderRoutineDetailPage,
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
  const [actives, dupes, aff] = await Promise.all([getActives(), getDupes(), getAffiliateConfig()]);
  const validSet = new Set(actives.map((a) => a.slug));
  const rawPre = String(req.query.actifs || '').split(',').map((s) => s.trim()).filter((s) => validSet.has(s));
  const baseUrl = getBaseUrl(req);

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

  const html = renderLayout({
    title: 'Formule Claire — Vérificateur skincare & Dupes d’actifs',
    description:
      'Vérifiez gratuitement si vos actifs skincare sont compatibles (rétinol, vitamine C, niacinamide, PDRN, ectoïne…), calculez votre score barrière cutanée et comparez les meilleurs dupes.',
    canonicalPath: '/',
    baseUrl,
    activeNav: 'verifier',
    jsonLd,
    disclosureNote: aff.disclosureNote,
    pageData: {
      page: 'home',
      actives,
      products: VIRAL_PRODUCTS,
      preselected: rawPre.slice(0, 12),
    },
    body: renderHomePage({ actives, dupes, routines: ROUTINE_GUIDES, preselected: rawPre }),
  });
  res.status(200).send(html);
});

app.get('/melanger/:pairSlug', async (req, res) => {
  const [actives, dupes, aff] = await Promise.all([getActives(), getDupes(), getAffiliateConfig()]);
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
        body: '<section class="surface"><h1>Combinaison introuvable</h1><p>Retournez au vérificateur pour sélectionner deux actifs valides.</p><a href="/" class="btn-primary">Ouvrir le vérificateur</a></section>',
      })
    );
  }

  if (req.params.pairSlug !== parsed.canonical) {
    return res.redirect(301, `/melanger/${parsed.canonical}`);
  }

  const activeMap = new Map(actives.map((a) => [a.slug, a]));
  const activeA = activeMap.get(parsed.a);
  const activeB = activeMap.get(parsed.b);
  const compatibility = getPairCompatibility(activeA, activeB);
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
        { '@type': 'ListItem', position: 3, name: `${activeA.name} + ${activeB.name}`, item: `${baseUrl}/melanger/${parsed.canonical}` },
      ],
    },
  ];

  const html = renderLayout({
    title: `Peut-on mélanger ${activeA.name} et ${activeB.name} ?`,
    description: `${compatibility.meta.label} : ${compatibility.headline}. Ordre d’application matin et soir et alternatives accessibles.`,
    canonicalPath: `/melanger/${parsed.canonical}`,
    baseUrl,
    activeNav: 'verifier',
    jsonLd,
    disclosureNote: aff.disclosureNote,
    pageData: {
      page: 'pair',
      actives: [activeA, activeB],
      pair: { aSlug: activeA.slug, bSlug: activeB.slug, status: compatibility.status, label: compatibility.meta.label },
    },
    body: renderPairPage({ activeA, activeB, compatibility, relatedDupes, actives }),
  });
  return res.status(200).send(html);
});

app.get('/actifs', async (req, res) => {
  const [actives, aff] = await Promise.all([getActives(), getAffiliateConfig()]);
  const html = renderLayout({
    title: 'Les 24 actifs skincare expliqués (dont PDRN, Ectoïne, Rétinal)',
    description: 'Guide apothicaire des 24 actifs skincare essentiels et tendances 2026–2027 : dosages, moment d’application et compatibilités.',
    canonicalPath: '/actifs',
    baseUrl: getBaseUrl(req),
    activeNav: 'actifs',
    disclosureNote: aff.disclosureNote,
    body: renderActifsIndexPage({ actives }),
  });
  res.status(200).send(html);
});

app.get('/actifs/:slug', async (req, res) => {
  const [actives, dupes, aff] = await Promise.all([getActives(), getDupes(), getAffiliateConfig()]);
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
        body: '<section class="surface"><h1>Actif introuvable</h1><a href="/actifs" class="btn-primary">Voir tous les actifs</a></section>',
      })
    );
  }
  const relatedDupes = dupes.filter((d) => d.activeSlug === active.slug);
  const html = renderLayout({
    title: `${active.name} : bienfaits, dosage et compatibilités`,
    description: `${active.shortBenefit} Découvrez avec quels actifs mélanger ${active.name} et lesquels éviter.`,
    canonicalPath: `/actifs/${active.slug}`,
    baseUrl: getBaseUrl(req),
    activeNav: 'actifs',
    disclosureNote: aff.disclosureNote,
    body: renderActifDetailPage({ active, actives, relatedDupes }),
  });
  return res.status(200).send(html);
});

app.get('/dupes', async (req, res) => {
  const [actives, dupes, aff] = await Promise.all([getActives(), getDupes(), getAffiliateConfig()]);
  const html = renderLayout({
    title: 'Dupes d’actifs skincare : même molécule, prix réduit',
    description: 'Comparateur indépendant de dupes skincare en France : prix au 10 ml, économie réelle et votes de la communauté.',
    canonicalPath: '/dupes',
    baseUrl: getBaseUrl(req),
    activeNav: 'dupes',
    disclosureNote: aff.disclosureNote,
    pageData: { page: 'dupes' },
    body: renderDupesIndexPage({ dupes, actives }),
  });
  res.status(200).send(html);
});

app.get('/dupes/:slug', async (req, res) => {
  const [actives, dupes, aff] = await Promise.all([getActives(), getDupes(), getAffiliateConfig()]);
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
        body: '<section class="surface"><h1>Comparatif introuvable</h1><a href="/dupes" class="btn-primary">Voir tous les dupes</a></section>',
      })
    );
  }
  const active = actives.find((a) => a.slug === dupe.activeSlug);
  const otherDupes = dupes.filter((d) => d.slug !== dupe.slug);
  const html = renderLayout({
    title: `Dupe ${dupe.originalBrand} ${dupe.originalName} : ${dupe.dupeBrand} ${dupe.dupeName}`,
    description: dupe.summary,
    canonicalPath: `/dupes/${dupe.slug}`,
    baseUrl: getBaseUrl(req),
    activeNav: 'dupes',
    disclosureNote: aff.disclosureNote,
    pageData: { page: 'dupes' },
    body: renderDupeDetailPage({ dupe, active, otherDupes, actives }),
  });
  return res.status(200).send(html);
});

app.get('/routines', async (req, res) => {
  const [actives, aff] = await Promise.all([getActives(), getAffiliateConfig()]);
  const html = renderLayout({
    title: 'Routines skincare petit budget',
    description: 'Quatre routines prêtes à l’emploi (imperfections, taches, barrière cutanée, K-Beauty 2027) avec des actifs compatibles.',
    canonicalPath: '/routines',
    baseUrl: getBaseUrl(req),
    activeNav: 'routines',
    disclosureNote: aff.disclosureNote,
    body: renderRoutinesIndexPage({ routines: ROUTINE_GUIDES, actives }),
  });
  res.status(200).send(html);
});

app.get('/routines/:slug', async (req, res) => {
  const [actives, aff] = await Promise.all([getActives(), getAffiliateConfig()]);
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
        body: '<section class="surface"><h1>Routine introuvable</h1><a href="/routines" class="btn-primary">Voir toutes les routines</a></section>',
      })
    );
  }
  const html = renderLayout({
    title: `${routine.title} (${routine.budget})`,
    description: routine.subtitle,
    canonicalPath: `/routines/${routine.slug}`,
    baseUrl: getBaseUrl(req),
    activeNav: 'routines',
    disclosureNote: aff.disclosureNote,
    body: renderRoutineDetailPage({ routine, actives }),
  });
  return res.status(200).send(html);
});

app.get('/trousse', async (req, res) => {
  const [actives, aff] = await Promise.all([getActives(), getAffiliateConfig()]);
  const html = renderLayout({
    title: 'Ma Trousse Skincare',
    description: 'Enregistrez vos routines skincare personnelles et vérifiez instantanément chaque nouvel actif.',
    canonicalPath: '/trousse',
    baseUrl: getBaseUrl(req),
    activeNav: 'trousse',
    disclosureNote: aff.disclosureNote,
    pageData: { page: 'trousse', actives },
    body: renderTroussePage(),
  });
  res.status(200).send(html);
});

app.get('/admin', async (req, res) => {
  const [actives, dupes, aff] = await Promise.all([getActives(), getDupes(), getAffiliateConfig()]);
  const html = renderLayout({
    title: 'Espace éditeur',
    description: 'Administration Formule Claire.',
    canonicalPath: '/admin',
    baseUrl: getBaseUrl(req),
    activeNav: '',
    disclosureNote: aff.disclosureNote,
    pageData: { page: 'admin' },
    body: renderAdminPage({ actives, dupes }),
  });
  res.status(200).send(html);
});

app.get('/mentions-legales', async (req, res) => {
  const aff = await getAffiliateConfig();
  const html = renderLayout({
    title: 'Mentions légales et transparence',
    description: 'Avertissement cosmétique, politique d’affiliation et respect des données personnelles.',
    canonicalPath: '/mentions-legales',
    baseUrl: getBaseUrl(req),
    activeNav: '',
    disclosureNote: aff.disclosureNote,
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
  const [actives, dupes, affiliate] = await Promise.all([getActives(), getDupes(), getAffiliateConfig()]);
  return res.json({ actives, dupes, affiliate });
});

app.put('/api/admin/affiliate', requireAdmin, async (req, res) => {
  try {
    const saved = await updateAffiliateConfig(req.body || {});
    return res.json({ ok: true, affiliate: saved });
  } catch (err) {
    return res.status(err.statusCode || 500).json({ error: err.message });
  }
});

app.post('/api/admin/dupes', requireAdmin, async (req, res) => {
  try {
    const saved = await upsertDupe(req.body || {});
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
    return res.json({ ok: true, active: saved });
  } catch (err) {
    return res.status(err.statusCode || 500).json({ error: err.message });
  }
});

// --- SEO : SITEMAP & ROBOTS ---

app.get('/robots.txt', (req, res) => {
  const baseUrl = getBaseUrl(req);
  res.type('text/plain').send(`User-agent: *\nAllow: /\nDisallow: /admin\nDisallow: /api/\nDisallow: /go/\nSitemap: ${baseUrl}/sitemap.xml\n`);
});

app.get('/sitemap.xml', async (req, res) => {
  const [actives, dupes] = await Promise.all([getActives(), getDupes()]);
  const baseUrl = getBaseUrl(req);
  const urls = ['/', '/actifs', '/dupes', '/routines', '/mentions-legales'];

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
  for (const r of ROUTINE_GUIDES) {
    urls.push(`/routines/${r.slug}`);
  }

  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls
    .map((u) => `  <url><loc>${baseUrl}${u}</loc></url>`)
    .join('\n')}\n</urlset>`;
  res.type('application/xml').send(xml);
});

// Fallback 404
app.use(async (req, res) => {
  const aff = await getAffiliateConfig();
  res.status(404).send(
    renderLayout({
      title: 'Page introuvable',
      description: 'Cette page n’existe pas sur Formule Claire.',
      canonicalPath: req.path,
      baseUrl: getBaseUrl(req),
      disclosureNote: aff.disclosureNote,
      body: '<section class="surface"><h1>Page introuvable</h1><p>La page demandée a été déplacée ou n’existe pas.</p><a href="/" class="btn-primary">Retour à l’accueil</a></section>',
    })
  );
});

const port = Number(process.env.PORT || 8080);
const host = process.env.K_SERVICE ? '0.0.0.0' : '127.0.0.1';

ensureSeeded().catch(() => {});

app.listen(port, host, () => {
  console.log(`Formule Claire listening on http://localhost:${port}`);
});
