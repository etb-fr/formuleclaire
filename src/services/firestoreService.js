import fs from 'node:fs';
import path from 'node:path';
import { initializeApp, getApps, applicationDefault } from 'firebase-admin/app';
import { getFirestore, FieldValue } from 'firebase-admin/firestore';
import { getAuth } from 'firebase-admin/auth';
import { SEED_ACTIVES } from '../data/seedActives.js';
import { SEED_DUPES } from '../data/seedDupes.js';

const SEED_DUPES_BY_SLUG = new Map(SEED_DUPES.map((d) => [d.slug, d]));

export const ADMIN_EMAIL = 'etienne.biville@gmail.com';

const configPath = path.resolve('firebase-applet-config.json');
let firebaseConfig = { projectId: process.env.GOOGLE_CLOUD_PROJECT || 'eco-effort-dtpdm', firestoreDatabaseId: 'formuleclaire-db' };
if (fs.existsSync(configPath)) {
  try {
    firebaseConfig = JSON.parse(fs.readFileSync(configPath, 'utf8'));
  } catch (err) {
    console.warn('Impossible de lire firebase-applet-config.json:', err.message);
  }
}

export function getFirebaseConfig() {
  return firebaseConfig;
}

let dbInstance = null;
let authInstance = null;

function ensureAdmin() {
  if (!getApps().length) {
    const appOptions = { projectId: firebaseConfig.projectId };
    if (process.env.GOOGLE_APPLICATION_CREDENTIALS || process.env.K_SERVICE) {
      appOptions.credential = applicationDefault();
    }
    try {
      initializeApp(appOptions);
    } catch {
      initializeApp({ projectId: firebaseConfig.projectId });
    }
  }
  if (!dbInstance) {
    dbInstance = getFirestore(firebaseConfig.firestoreDatabaseId || 'formuleclaire-db');
  }
  if (!authInstance) {
    authInstance = getAuth();
  }
  return { db: dbInstance, auth: authInstance };
}

export function getAdminDb() {
  return ensureAdmin().db;
}

export function getAdminAuth() {
  return ensureAdmin().auth;
}

// Cache mémoire TTL 60s pour des réponses SSR ultra-rapides
const CACHE_TTL_MS = 60_000;
const cache = {
  actives: { data: null, ts: 0 },
  dupes: { data: null, ts: 0 },
  affiliate: { data: null, ts: 0 },
  seo: { data: null, ts: 0 },
};

let seedPromise = null;

export function invalidateCache(key) {
  if (key && cache[key]) {
    cache[key].ts = 0;
  } else {
    cache.actives.ts = 0;
    cache.dupes.ts = 0;
    cache.affiliate.ts = 0;
    cache.seo.ts = 0;
  }
}

const DEFAULT_AFFILIATE = {
  amazonTag: '',
  awinPublisherId: '',
  sephoraMerchantId: '6964',
  nocibeMerchantId: '',
  disclosureNote:
    'En tant que Partenaire Amazon, je réalise un bénéfice sur les achats remplissant les conditions requises. Certains liens marchands sont affiliés sans surcoût pour toi.',
};

function sanitizeUrl(url) {
  const s = String(url || '').trim();
  if (!s) return '';
  if (s.startsWith('https://') || s.startsWith('http://')) return s.slice(0, 2048);
  return '';
}

const AMAZON_SEARCH_ALLOWED_PARAMS = new Set(['k', 'i']);
const AMAZON_TRACKING_PARAMS = ['crid', 'dib', 'dib_tag', 'qid', 'sprefix', 'ref', 'sr', 'keywords'];

export function normalizeAmazonUrl(input) {
  const raw = String(input || '').trim();
  if (!raw) return '';

  // ASIN brut (ex: B08XYZ1234)
  if (/^[a-z0-9]{10}$/i.test(raw)) {
    return `https://www.amazon.fr/dp/${raw.toUpperCase()}`;
  }

  const safe = sanitizeUrl(raw);
  if (!safe) return '';

  try {
    const u = new URL(safe);
    if (!u.hostname.includes('amazon.')) {
      return safe;
    }

    const asinMatch = u.pathname.match(/\/(?:dp|gp\/product)\/([a-z0-9]{10})(?:[/?]|$)/i);
    if (asinMatch) {
      return `https://www.amazon.fr/dp/${asinMatch[1].toUpperCase()}`;
    }

    if (u.pathname.startsWith('/s')) {
      for (const p of AMAZON_TRACKING_PARAMS) {
        u.searchParams.delete(p);
      }
      const cleanParams = new URLSearchParams();
      for (const [k, v] of u.searchParams.entries()) {
        if (AMAZON_SEARCH_ALLOWED_PARAMS.has(k) && v) {
          cleanParams.set(k, v);
        }
      }
      if (!cleanParams.has('i')) {
        cleanParams.set('i', 'beauty');
      }
      u.search = cleanParams.toString();
      u.hash = '';
      u.hostname = 'www.amazon.fr';
      return u.toString();
    }

    return u.toString();
  } catch {
    return safe;
  }
}

function isAmazonSearchUrl(url) {
  try {
    const u = new URL(String(url || ''));
    return u.hostname.includes('amazon.') && u.pathname.startsWith('/s');
  } catch {
    return false;
  }
}

function isAmazonDirectProductUrl(url) {
  try {
    const u = new URL(String(url || ''));
    return u.hostname.includes('amazon.') && /\/dp\/[a-z0-9]{10}(?:[/?]|$)/i.test(u.pathname);
  } catch {
    return false;
  }
}

function normalizeActiveDoc(id, data) {
  return {
    id,
    slug: String(data.slug || id),
    name: String(data.name || ''),
    inci: String(data.inci || ''),
    family: String(data.family || 'Autres'),
    isTrend2027: Boolean(data.isTrend2027),
    shortBenefit: String(data.shortBenefit || ''),
    description: String(data.description || ''),
    concerns: Array.isArray(data.concerns) ? data.concerns.map(String) : [],
    idealConcentration: String(data.idealConcentration || ''),
    timing: ['matin', 'soir', 'matin_soir'].includes(data.timing) ? data.timing : 'matin_soir',
    layerOrder: Number.isFinite(Number(data.layerOrder)) ? Number(data.layerOrder) : 4,
    irritationWeight: Number.isFinite(Number(data.irritationWeight)) ? Number(data.irritationWeight) : 0,
    photosensitizing: Boolean(data.photosensitizing),
    tips: String(data.tips || ''),
  };
}

function normalizeDupeDoc(id, data) {
  const slug = String(data.slug || id);
  const seed = SEED_DUPES_BY_SLUG.get(slug);
  const rawShared = Array.isArray(data.sharedActives) && data.sharedActives.length
    ? data.sharedActives
    : (seed?.sharedActives || []);
  const sharedActives = rawShared
    .filter((item) => item && typeof item === 'object' && item.name)
    .map((item) => ({
      name: String(item.name || '').trim(),
      role: String(item.role || '').trim(),
    }))
    .slice(0, 6);
  const rawDiff = Array.isArray(data.diffPoints) && data.diffPoints.length
    ? data.diffPoints
    : (seed?.diffPoints || []);
  const diffPoints = rawDiff.map((s) => String(s || '').trim()).filter(Boolean).slice(0, 6);

  return {
    id,
    slug,
    activeSlug: String(data.activeSlug || ''),
    category: String(data.category || 'Soin'),
    originalBrand: String(data.originalBrand || ''),
    originalName: String(data.originalName || ''),
    originalPrice: Number(data.originalPrice) || 0,
    originalVolumeMl: Number(data.originalVolumeMl) || 30,
    dupeBrand: String(data.dupeBrand || ''),
    dupeName: String(data.dupeName || ''),
    dupePrice: Number(data.dupePrice) || 0,
    dupeVolumeMl: Number(data.dupeVolumeMl) || 30,
    similarityScore: Math.min(100, Math.max(0, Number(data.similarityScore) || 80)),
    summary: String(data.summary || ''),
    keyDifferences: String(data.keyDifferences || ''),
    sharedActives,
    diffPoints,
    amazonUrl: normalizeAmazonUrl(data.amazonUrl),
    sephoraUrl: sanitizeUrl(data.sephoraUrl),
    nocibeUrl: sanitizeUrl(data.nocibeUrl),
    agreeCount: Math.max(0, Math.round(Number(data.agreeCount) || 0)),
    disagreeCount: Math.max(0, Math.round(Number(data.disagreeCount) || 0)),
    clickCount: Math.max(0, Math.round(Number(data.clickCount) || 0)),
  };
}

export async function ensureSeeded() {
  if (seedPromise) return seedPromise;
  seedPromise = (async () => {
    try {
      const db = getAdminDb();

      const contentMetaRef = db.collection('siteMeta').doc('contentVersion');
      const contentMetaSnap = await contentMetaRef.get();
      const TARGET_CONTENT_VERSION = 4;
      const currentContentVersion = contentMetaSnap.exists ? Number(contentMetaSnap.data()?.version || 0) : 0;
      const needsContentSync = currentContentVersion < TARGET_CONTENT_VERSION;

      const activesSnap = await db.collection('actives').get();
      if (activesSnap.empty) {
        const batch = db.batch();
        const now = FieldValue.serverTimestamp();
        for (const item of SEED_ACTIVES) {
          batch.set(db.collection('actives').doc(item.slug), {
            ...item,
            updatedAt: now,
          });
        }
        await batch.commit();
        invalidateCache('actives');
        console.log(`Seeded ${SEED_ACTIVES.length} actives in Firestore.`);
      } else if (needsContentSync) {
        const batch = db.batch();
        const now = FieldValue.serverTimestamp();
        for (const item of SEED_ACTIVES) {
          batch.set(db.collection('actives').doc(item.slug), {
            ...item,
            updatedAt: now,
          }, { merge: true });
        }
        await batch.commit();
        invalidateCache('actives');
        console.log(`Synced ${SEED_ACTIVES.length} actives in Firestore (content v${TARGET_CONTENT_VERSION}).`);
      }

      const dupesSnap = await db.collection('dupes').get();
      if (dupesSnap.empty) {
        const batch = db.batch();
        const now = FieldValue.serverTimestamp();
        for (const item of SEED_DUPES) {
          batch.set(db.collection('dupes').doc(item.slug), {
            ...item,
            updatedAt: now,
          });
        }
        await batch.commit();
        invalidateCache('dupes');
        console.log(`Seeded ${SEED_DUPES.length} dupes in Firestore.`);
      } else {
        const existingMap = new Map(dupesSnap.docs.map((d) => [d.id, d.data()]));
        const batch = db.batch();
        const now = FieldValue.serverTimestamp();
        let inserted = 0;
        let updated = 0;

        for (const item of SEED_DUPES) {
          const ref = db.collection('dupes').doc(item.slug);
          const existing = existingMap.get(item.slug);
          if (!existing) {
            batch.set(ref, { ...item, updatedAt: now });
            inserted += 1;
            continue;
          }

          const patch = {};
          const curAmz = String(existing.amazonUrl || '');
          // Ne jamais écraser un lien direct /dp/ déjà configuré manuellement
          if (!isAmazonDirectProductUrl(curAmz) && item.amazonUrl) {
            if (!curAmz || (isAmazonSearchUrl(curAmz) && !curAmz.includes('i=beauty')) || (needsContentSync && curAmz !== item.amazonUrl)) {
              patch.amazonUrl = item.amazonUrl;
            }
          }

          const curSeph = String(existing.sephoraUrl || '');
          if (curSeph.includes('/recherche/') && item.sephoraUrl && item.sephoraUrl.includes('/p/')) {
            patch.sephoraUrl = item.sephoraUrl;
          }

          const curNoc = String(existing.nocibeUrl || '');
          if (curNoc.includes('/search?') && item.nocibeUrl && item.nocibeUrl.includes('/fr/p/')) {
            patch.nocibeUrl = item.nocibeUrl;
          }

          if (needsContentSync) {
            // Mettre à jour les champs éditoriaux/techniques sans jamais toucher aux votes ni aux clics
            patch.activeSlug = item.activeSlug;
            patch.category = item.category;
            patch.originalBrand = item.originalBrand;
            patch.originalName = item.originalName;
            patch.originalPrice = item.originalPrice;
            patch.originalVolumeMl = item.originalVolumeMl;
            patch.dupeBrand = item.dupeBrand;
            patch.dupeName = item.dupeName;
            patch.dupePrice = item.dupePrice;
            patch.dupeVolumeMl = item.dupeVolumeMl;
            patch.similarityScore = item.similarityScore;
            patch.summary = item.summary;
            patch.keyDifferences = item.keyDifferences;
            patch.sharedActives = item.sharedActives || [];
            patch.diffPoints = item.diffPoints || [];
          }

          if (Object.keys(patch).length) {
            patch.updatedAt = now;
            batch.update(ref, patch);
            updated += 1;
          }
        }

        if (inserted > 0 || updated > 0) {
          await batch.commit();
          invalidateCache('dupes');
          console.log(`Synced dupes in Firestore: +${inserted} nouveaux, ${updated} mis à jour (content v${TARGET_CONTENT_VERSION}).`);
        }
      }

      if (needsContentSync) {
        await contentMetaRef.set({
          version: TARGET_CONTENT_VERSION,
          updatedAt: FieldValue.serverTimestamp(),
        }, { merge: true });
        console.log(`Updated siteMeta/contentVersion to v${TARGET_CONTENT_VERSION}.`);
      }

      const affRef = db.collection('affiliateConfig').doc('settings');
      const affSnap = await affRef.get();
      if (!affSnap.exists) {
        await affRef.set({
          ...DEFAULT_AFFILIATE,
          updatedAt: FieldValue.serverTimestamp(),
        });
        console.log('Seeded affiliateConfig/settings in Firestore.');
      }
    } catch (err) {
      console.error('Firestore seed warning (fallback lecture mémoire actif):', err.message);
    } finally {
      seedPromise = null;
    }
  })();
  return seedPromise;
}

export async function getActives() {
  const now = Date.now();
  if (cache.actives.data && now - cache.actives.ts < CACHE_TTL_MS) {
    return cache.actives.data;
  }
  try {
    const db = getAdminDb();
    const snap = await db.collection('actives').get();
    if (!snap.empty) {
      const list = snap.docs
        .map((d) => normalizeActiveDoc(d.id, d.data()))
        .sort((a, b) => a.layerOrder - b.layerOrder || a.name.localeCompare(b.name, 'fr'));
      cache.actives = { data: list, ts: now };
      return list;
    }
  } catch (err) {
    console.warn('Lecture Firestore actives échouée:', err.message);
  }
  const fallback = SEED_ACTIVES.map((a) => normalizeActiveDoc(a.slug, a));
  cache.actives = { data: fallback, ts: now };
  return fallback;
}

export async function getDupes() {
  const now = Date.now();
  if (cache.dupes.data && now - cache.dupes.ts < CACHE_TTL_MS) {
    return cache.dupes.data;
  }
  try {
    const db = getAdminDb();
    const snap = await db.collection('dupes').get();
    if (!snap.empty) {
      const list = snap.docs
        .map((d) => normalizeDupeDoc(d.id, d.data()))
        .sort((a, b) => (b.agreeCount + b.disagreeCount) - (a.agreeCount + a.disagreeCount));
      cache.dupes = { data: list, ts: now };
      return list;
    }
  } catch (err) {
    console.warn('Lecture Firestore dupes échouée:', err.message);
  }
  const fallback = SEED_DUPES.map((d) => normalizeDupeDoc(d.slug, d));
  cache.dupes = { data: fallback, ts: now };
  return fallback;
}

export async function getAffiliateConfig() {
  const now = Date.now();
  if (cache.affiliate.data && now - cache.affiliate.ts < CACHE_TTL_MS) {
    return cache.affiliate.data;
  }
  const envAmazonTag = String(process.env.AMAZON_TAG || '').trim();
  try {
    const db = getAdminDb();
    const snap = await db.collection('affiliateConfig').doc('settings').get();
    if (snap.exists) {
      const d = snap.data();
      const cfg = {
        amazonTag: String(d.amazonTag || '').trim() || envAmazonTag,
        awinPublisherId: String(d.awinPublisherId || ''),
        sephoraMerchantId: String(d.sephoraMerchantId || '6964'),
        nocibeMerchantId: String(d.nocibeMerchantId || ''),
        disclosureNote: String(d.disclosureNote || DEFAULT_AFFILIATE.disclosureNote),
      };
      cache.affiliate = { data: cfg, ts: now };
      return cfg;
    }
  } catch (err) {
    console.warn('Lecture Firestore affiliateConfig échouée:', err.message);
  }
  const fallback = { ...DEFAULT_AFFILIATE, amazonTag: envAmazonTag };
  cache.affiliate = { data: fallback, ts: now };
  return fallback;
}

export function decorateAffiliateUrl(rawUrl, merchant, config) {
  const safe = merchant === 'amazon' ? normalizeAmazonUrl(rawUrl) : sanitizeUrl(rawUrl);
  if (!safe) return '';

  try {
    if (merchant === 'amazon' && config.amazonTag) {
      const u = new URL(safe);
      if (u.hostname.includes('amazon.')) {
        u.searchParams.set('tag', config.amazonTag);
        return u.toString();
      }
    }
    if (merchant === 'sephora' && config.awinPublisherId && config.sephoraMerchantId) {
      return `https://www.awin1.com/cread.php?awinmid=${encodeURIComponent(config.sephoraMerchantId)}&awinaffid=${encodeURIComponent(config.awinPublisherId)}&ued=${encodeURIComponent(safe)}`;
    }
    if (merchant === 'nocibe' && config.awinPublisherId && config.nocibeMerchantId) {
      return `https://www.awin1.com/cread.php?awinmid=${encodeURIComponent(config.nocibeMerchantId)}&awinaffid=${encodeURIComponent(config.awinPublisherId)}&ued=${encodeURIComponent(safe)}`;
    }
  } catch {
    return safe;
  }
  return safe;
}

export async function recordDupeClick(dupeId) {
  try {
    const db = getAdminDb();
    const ref = db.collection('dupes').doc(dupeId);
    await ref.update({
      clickCount: FieldValue.increment(1),
      updatedAt: FieldValue.serverTimestamp(),
    });
    invalidateCache('dupes');
  } catch (err) {
    console.warn('Incrément clickCount ignoré:', err.message);
  }
}

export async function submitDupeVote(uid, dupeId, verdict) {
  const db = getAdminDb();
  const dupeRef = db.collection('dupes').doc(dupeId);
  const voteId = `${uid}_${dupeId}`;
  const voteRef = db.collection('dupeVotes').doc(voteId);

  const result = await db.runTransaction(async (tx) => {
    const dupeSnap = await tx.get(dupeRef);
    if (!dupeSnap.exists) {
      const notFound = new Error('Dupe introuvable');
      notFound.statusCode = 404;
      throw notFound;
    }
    const voteSnap = await tx.get(voteRef);
    const dupeData = dupeSnap.data();
    let agreeCount = Math.max(0, Number(dupeData.agreeCount) || 0);
    let disagreeCount = Math.max(0, Number(dupeData.disagreeCount) || 0);
    const prevVerdict = voteSnap.exists ? voteSnap.data().verdict : null;

    if (prevVerdict === verdict) {
      return { agreeCount, disagreeCount, verdict };
    }

    if (prevVerdict === 'agree') agreeCount = Math.max(0, agreeCount - 1);
    if (prevVerdict === 'disagree') disagreeCount = Math.max(0, disagreeCount - 1);

    if (verdict === 'agree') agreeCount += 1;
    else disagreeCount += 1;

    tx.set(voteRef, {
      ownerId: uid,
      dupeId,
      verdict,
      updatedAt: FieldValue.serverTimestamp(),
    });

    tx.update(dupeRef, {
      agreeCount,
      disagreeCount,
      updatedAt: FieldValue.serverTimestamp(),
    });

    return { agreeCount, disagreeCount, verdict };
  });

  invalidateCache('dupes');
  return result;
}

export async function upsertDupe(payload) {
  const slug = String(payload.slug || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 100);

  if (!slug || !payload.originalName || !payload.dupeName || !payload.activeSlug) {
    const err = new Error('Champs requis manquants (slug, actif, produit original, dupe).');
    err.statusCode = 400;
    throw err;
  }

  const db = getAdminDb();
  const ref = db.collection('dupes').doc(slug);
  const existing = await ref.get();
  const prev = existing.exists ? existing.data() : {};

  const docData = {
    slug,
    activeSlug: String(payload.activeSlug).slice(0, 60),
    category: String(payload.category || 'Soin').slice(0, 60),
    originalBrand: String(payload.originalBrand || '').slice(0, 80),
    originalName: String(payload.originalName || '').slice(0, 140),
    originalPrice: Math.max(0.1, Math.min(2000, Number(payload.originalPrice) || 1)),
    originalVolumeMl: Math.max(1, Math.min(1000, Number(payload.originalVolumeMl) || 30)),
    dupeBrand: String(payload.dupeBrand || '').slice(0, 80),
    dupeName: String(payload.dupeName || '').slice(0, 140),
    dupePrice: Math.max(0.1, Math.min(2000, Number(payload.dupePrice) || 1)),
    dupeVolumeMl: Math.max(1, Math.min(1000, Number(payload.dupeVolumeMl) || 30)),
    similarityScore: Math.max(0, Math.min(100, Math.round(Number(payload.similarityScore) || 80))),
    summary: String(payload.summary || '').slice(0, 1200),
    keyDifferences: String(payload.keyDifferences || '').slice(0, 800),
    amazonUrl: normalizeAmazonUrl(payload.amazonUrl),
    sephoraUrl: sanitizeUrl(payload.sephoraUrl),
    nocibeUrl: sanitizeUrl(payload.nocibeUrl),
    agreeCount: existing.exists ? Math.max(0, Number(prev.agreeCount) || 0) : 0,
    disagreeCount: existing.exists ? Math.max(0, Number(prev.disagreeCount) || 0) : 0,
    clickCount: existing.exists ? Math.max(0, Number(prev.clickCount) || 0) : 0,
    updatedAt: FieldValue.serverTimestamp(),
  };

  await ref.set(docData);
  invalidateCache('dupes');
  return normalizeDupeDoc(slug, docData);
}

export async function updateDupeAffiliateLinks(slug, payload = {}) {
  const cleanSlug = String(slug || '').trim().slice(0, 100);
  if (!cleanSlug) {
    const err = new Error('Slug de dupe manquant.');
    err.statusCode = 400;
    throw err;
  }

  const db = getAdminDb();
  const ref = db.collection('dupes').doc(cleanSlug);
  const existing = await ref.get();
  if (!existing.exists) {
    const err = new Error('Dupe introuvable.');
    err.statusCode = 404;
    throw err;
  }

  const patch = {};
  if (Object.prototype.hasOwnProperty.call(payload, 'amazonUrl')) {
    patch.amazonUrl = normalizeAmazonUrl(payload.amazonUrl);
  }
  if (Object.prototype.hasOwnProperty.call(payload, 'sephoraUrl')) {
    patch.sephoraUrl = sanitizeUrl(payload.sephoraUrl);
  }
  if (Object.prototype.hasOwnProperty.call(payload, 'nocibeUrl')) {
    patch.nocibeUrl = sanitizeUrl(payload.nocibeUrl);
  }

  if (!Object.keys(patch).length) {
    const err = new Error('Aucun lien à mettre à jour.');
    err.statusCode = 400;
    throw err;
  }

  patch.updatedAt = FieldValue.serverTimestamp();
  await ref.update(patch);
  invalidateCache('dupes');
  return normalizeDupeDoc(cleanSlug, { ...existing.data(), ...patch });
}

export async function deleteDupe(slug) {
  const db = getAdminDb();
  await db.collection('dupes').doc(slug).delete();
  invalidateCache('dupes');
}

export async function updateActive(slug, payload) {
  const db = getAdminDb();
  const ref = db.collection('actives').doc(slug);
  const existing = await ref.get();
  if (!existing.exists) {
    const err = new Error('Actif introuvable.');
    err.statusCode = 404;
    throw err;
  }
  const prev = existing.data();
  const updated = {
    slug: prev.slug,
    name: String(payload.name ?? prev.name).slice(0, 100),
    inci: String(payload.inci ?? prev.inci).slice(0, 160),
    family: String(payload.family ?? prev.family).slice(0, 60),
    isTrend2027: typeof payload.isTrend2027 === 'boolean' ? payload.isTrend2027 : Boolean(prev.isTrend2027),
    shortBenefit: String(payload.shortBenefit ?? prev.shortBenefit).slice(0, 240),
    description: String(payload.description ?? prev.description).slice(0, 2000),
    concerns: Array.isArray(prev.concerns) ? prev.concerns.slice(0, 10) : [],
    idealConcentration: String(payload.idealConcentration ?? prev.idealConcentration).slice(0, 80),
    timing: ['matin', 'soir', 'matin_soir'].includes(payload.timing) ? payload.timing : prev.timing,
    layerOrder: Number.isFinite(Number(payload.layerOrder)) ? Math.min(10, Math.max(1, Number(payload.layerOrder))) : prev.layerOrder,
    irritationWeight: Number.isFinite(Number(payload.irritationWeight)) ? Math.min(4, Math.max(0, Number(payload.irritationWeight))) : prev.irritationWeight,
    photosensitizing: typeof payload.photosensitizing === 'boolean' ? payload.photosensitizing : Boolean(prev.photosensitizing),
    tips: String(payload.tips ?? prev.tips).slice(0, 1000),
    updatedAt: FieldValue.serverTimestamp(),
  };
  await ref.set(updated);
  invalidateCache('actives');
  return normalizeActiveDoc(slug, updated);
}

export async function updateAffiliateConfig(payload) {
  const db = getAdminDb();
  const ref = db.collection('affiliateConfig').doc('settings');
  const next = {
    amazonTag: String(payload.amazonTag || '').trim().slice(0, 64),
    awinPublisherId: String(payload.awinPublisherId || '').trim().slice(0, 64),
    sephoraMerchantId: String(payload.sephoraMerchantId || '').trim().slice(0, 64),
    nocibeMerchantId: String(payload.nocibeMerchantId || '').trim().slice(0, 64),
    disclosureNote: String(payload.disclosureNote || DEFAULT_AFFILIATE.disclosureNote).trim().slice(0, 300),
    updatedAt: FieldValue.serverTimestamp(),
  };
  await ref.set(next);
  invalidateCache('affiliate');
  return next;
}

// --- CONFIGURATION SEO (GOOGLE SEARCH CONSOLE & PINTEREST) ---

export function extractGoogleVerificationToken(raw) {
  let value = String(raw || '').trim();
  if (!value) return '';
  if (/<meta/i.test(value) && /content\s*=/i.test(value)) {
    const match = value.match(/content\s*=\s*["']([^"']+)["']/i);
    if (!match) {
      const err = new Error('Code Google Search Console invalide.');
      err.statusCode = 400;
      throw err;
    }
    value = match[1].trim();
  }
  if (!/^[A-Za-z0-9._-]{8,128}$/.test(value)) {
    const err = new Error('Code Google Search Console invalide.');
    err.statusCode = 400;
    throw err;
  }
  return value;
}

export function extractPinterestVerificationToken(raw) {
  let value = String(raw || '').trim();
  if (!value) return '';
  if (/<meta/i.test(value) && /content\s*=/i.test(value)) {
    const match = value.match(/content\s*=\s*["']([^"']+)["']/i);
    if (!match) {
      const err = new Error('Code Pinterest invalide.');
      err.statusCode = 400;
      throw err;
    }
    value = match[1].trim();
  }
  if (!/^[A-Za-z0-9._-]{8,128}$/.test(value)) {
    const err = new Error('Code Pinterest invalide.');
    err.statusCode = 400;
    throw err;
  }
  return value;
}

export async function getSiteSeoConfig() {
  const now = Date.now();
  if (cache.seo.data && now - cache.seo.ts < CACHE_TTL_MS) {
    return cache.seo.data;
  }
  const envGsc = String(process.env.GOOGLE_SITE_VERIFICATION || '').trim();
  const envPin = String(process.env.PINTEREST_DOMAIN_VERIFY || '').trim();
  try {
    const db = getAdminDb();
    const snap = await db.collection('siteMeta').doc('seo').get();
    if (snap.exists) {
      const d = snap.data() || {};
      const cfg = {
        googleSiteVerification: String(d.googleSiteVerification || '').trim() || envGsc,
        pinterestDomainVerify: String(d.pinterestDomainVerify || '').trim() || envPin,
      };
      cache.seo = { data: cfg, ts: now };
      return cfg;
    }
  } catch (err) {
    console.warn('Lecture Firestore siteMeta/seo échouée:', err.message);
  }
  const fallback = {
    googleSiteVerification: envGsc,
    pinterestDomainVerify: envPin,
  };
  cache.seo = { data: fallback, ts: now };
  return fallback;
}

export async function updateSiteSeoConfig(payload) {
  const db = getAdminDb();
  const ref = db.collection('siteMeta').doc('seo');
  const existing = await ref.get();
  const prev = existing.exists ? existing.data() || {} : {};

  let nextGsc = String(prev.googleSiteVerification || '').trim();
  let nextPin = String(prev.pinterestDomainVerify || '').trim();

  if (typeof payload === 'string') {
    nextGsc = extractGoogleVerificationToken(payload);
  } else if (payload && typeof payload === 'object') {
    if (Object.prototype.hasOwnProperty.call(payload, 'googleSiteVerification')) {
      nextGsc = extractGoogleVerificationToken(payload.googleSiteVerification);
    }
    if (Object.prototype.hasOwnProperty.call(payload, 'pinterestDomainVerify')) {
      nextPin = extractPinterestVerificationToken(payload.pinterestDomainVerify);
    }
  }

  await ref.set({
    googleSiteVerification: nextGsc,
    pinterestDomainVerify: nextPin,
    updatedAt: FieldValue.serverTimestamp(),
  });
  invalidateCache('seo');
  return {
    googleSiteVerification: nextGsc || String(process.env.GOOGLE_SITE_VERIFICATION || '').trim(),
    pinterestDomainVerify: nextPin || String(process.env.PINTEREST_DOMAIN_VERIFY || '').trim(),
  };
}

// --- TÉLÉMÉTRIE ANONYMISÉE (RECHERCHES & PAGES VUES, SANS COOKIES) ---

function toTelemetryDocId(raw) {
  return String(raw || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
}

export async function recordSearchQuery({ term, source, matched }) {
  const cleanTerm = String(term || '').trim().toLowerCase().replace(/\s+/g, ' ').slice(0, 48);
  if (cleanTerm.length < 2) return;
  const docId = toTelemetryDocId(cleanTerm);
  if (!docId) return;
  const safeSource = ['checker', 'dupes', 'actifs', 'request'].includes(source) ? source : 'checker';
  try {
    const db = getAdminDb();
    await db.collection('searchTelemetry').doc(docId).set(
      {
        term: cleanTerm,
        source: safeSource,
        matched: Boolean(matched),
        count: FieldValue.increment(1),
        lastSearchedAt: FieldValue.serverTimestamp(),
      },
      { merge: true }
    );
  } catch (err) {
    console.warn('Écriture searchTelemetry ignorée:', err.message);
  }
}

export async function getSearchStats(limitCount = 25) {
  try {
    const db = getAdminDb();
    const snap = await db
      .collection('searchTelemetry')
      .orderBy('count', 'desc')
      .limit(limitCount)
      .get();
    const rows = snap.docs.map((d) => {
      const data = d.data() || {};
      return {
        term: String(data.term || d.id),
        source: String(data.source || 'checker'),
        matched: Boolean(data.matched),
        count: Math.max(0, Math.round(Number(data.count) || 0)),
      };
    });
    return {
      topSearches: rows.slice(0, 15),
      zeroResultSearches: rows.filter((r) => !r.matched).slice(0, 10),
    };
  } catch (err) {
    console.warn('Lecture searchTelemetry échouée:', err.message);
    return { topSearches: [], zeroResultSearches: [] };
  }
}

const pendingViews = new Map();
let pendingViewTotal = 0;
let flushTimer = null;

async function flushPageViews() {
  if (pendingViews.size === 0) return;
  const snapshot = Array.from(pendingViews.entries());
  pendingViews.clear();
  pendingViewTotal = 0;
  try {
    const db = getAdminDb();
    const batch = db.batch();
    const now = FieldValue.serverTimestamp();
    for (const [viewPath, delta] of snapshot) {
      const docId = viewPath === '/' ? 'home' : toTelemetryDocId(viewPath);
      if (!docId) continue;
      batch.set(
        db.collection('pageViews').doc(docId),
        {
          path: viewPath,
          count: FieldValue.increment(delta),
          lastViewedAt: now,
        },
        { merge: true }
      );
    }
    await batch.commit();
  } catch (err) {
    console.warn('Flush pageViews ignoré:', err.message);
  }
}

export function recordPageView(canonicalPath) {
  const safePath = String(canonicalPath || '/').split('?')[0].slice(0, 120) || '/';
  pendingViews.set(safePath, (pendingViews.get(safePath) || 0) + 1);
  pendingViewTotal += 1;
  if (pendingViewTotal >= 15) {
    flushPageViews().catch(() => {});
    return;
  }
  if (!flushTimer) {
    flushTimer = setTimeout(() => {
      flushTimer = null;
      flushPageViews().catch(() => {});
    }, 30_000);
    if (typeof flushTimer.unref === 'function') flushTimer.unref();
  }
}

export async function getTopPages(limitCount = 15) {
  await flushPageViews().catch(() => {});
  try {
    const db = getAdminDb();
    const snap = await db
      .collection('pageViews')
      .orderBy('count', 'desc')
      .limit(limitCount)
      .get();
    return snap.docs.map((d) => {
      const data = d.data() || {};
      return {
        path: String(data.path || '/'),
        count: Math.max(0, Math.round(Number(data.count) || 0)),
      };
    });
  } catch (err) {
    console.warn('Lecture pageViews échouée:', err.message);
    return [];
  }
}

// --- ÉTAT INDEXNOW (SOUMISSION INITIALE IDEMPOTENTE) ---

export async function getIndexNowState() {
  try {
    const db = getAdminDb();
    const snap = await db.collection('siteMeta').doc('indexNow').get();
    if (!snap.exists) return null;
    const d = snap.data() || {};
    return {
      version: Number(d.version || 0),
      status: Number(d.status || 0),
      urlCount: Number(d.urlCount || 0),
    };
  } catch (err) {
    console.warn('Lecture siteMeta/indexNow échouée:', err.message);
    return null;
  }
}

export async function markIndexNowSubmitted({ version = 1, status = 200, urlCount = 0 }) {
  const db = getAdminDb();
  await db.collection('siteMeta').doc('indexNow').set(
    {
      version: Number(version) || 1,
      status: Number(status) || 0,
      urlCount: Math.max(0, Math.round(Number(urlCount) || 0)),
      submittedAt: FieldValue.serverTimestamp(),
    },
    { merge: true }
  );
}
