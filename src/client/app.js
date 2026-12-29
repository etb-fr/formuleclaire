import { initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
  onAuthStateChanged,
} from 'firebase/auth';
import {
  getFirestore,
  collection,
  doc,
  addDoc,
  deleteDoc,
  getDocs,
  query,
  where,
  serverTimestamp,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';
import { evaluateRoutine, makePairSlug } from '../data/compatibilityEngine.js';

const ADMIN_EMAIL = 'etienne.biville@gmail.com';

// Guard 127.0.0.1 -> localhost pour compatibilité Firebase Auth
if (typeof window !== 'undefined' && window.location.hostname === '127.0.0.1') {
  const fixedUrl = new URL(window.location.href);
  fixedUrl.hostname = 'localhost';
  window.location.replace(fixedUrl.toString());
}

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app, firebaseConfig.firestoreDatabaseId || 'formuleclaire-db');

const OperationType = {
  CREATE: 'create',
  UPDATE: 'update',
  DELETE: 'delete',
  LIST: 'list',
  GET: 'get',
  WRITE: 'write',
};

function handleFirestoreError(error, operationType, path) {
  const u = auth.currentUser;
  const errInfo = {
    error: error instanceof Error ? error.message : String(error),
    operationType,
    path,
    authInfo: {
      userId: u?.uid ?? null,
      email: u?.email ?? null,
      emailVerified: u?.emailVerified ?? null,
      isAnonymous: u?.isAnonymous ?? null,
      tenantId: u?.tenantId ?? null,
      providerInfo: (u?.providerData || []).map((p) => ({
        providerId: p.providerId,
        email: p.email,
      })),
    },
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

function readPageData() {
  const el = document.getElementById('fc-page-data');
  if (!el) return {};
  try {
    return JSON.parse(el.textContent || '{}');
  } catch {
    return {};
  }
}

const pageData = readPageData();

function showToast(msg, durationMs = 2800) {
  const el = document.getElementById('toast-banner');
  if (!el) return;
  el.textContent = msg;
  el.hidden = false;
  clearTimeout(showToast._timer);
  showToast._timer = setTimeout(() => {
    el.hidden = true;
  }, durationMs);
}

function escapeText(s) {
  return String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatEurClient(val) {
  return `${Number(val || 0).toFixed(2).replace('.', ',')} €`;
}

function dupePricePer10ml(price, vol) {
  const v = Number(vol) || 30;
  return (Number(price) / v) * 10;
}

const telemetryTimers = new Map();
const sentTelemetryKeys = new Set();

function scheduleSearchTelemetry(rawQuery, source, matched) {
  const norm = String(rawQuery || '').trim().toLowerCase().replace(/\s+/g, ' ').slice(0, 48);
  const prevTimer = telemetryTimers.get(source);
  if (prevTimer) clearTimeout(prevTimer);
  if (norm.length < 2) return;
  const key = `${source}:${norm}:${Boolean(matched)}`;
  if (sentTelemetryKeys.has(key)) return;

  const timer = setTimeout(() => {
    telemetryTimers.delete(source);
    if (sentTelemetryKeys.has(key)) return;
    sentTelemetryKeys.add(key);
    fetch('/api/telemetry/search', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ term: norm, source, matched: Boolean(matched) }),
      keepalive: true,
    }).catch(() => {});
  }, 950);
  telemetryTimers.set(source, timer);
}

// Fallback light-dismiss <dialog closedby="any"> pour Safari
if (typeof HTMLDialogElement !== 'undefined' && !('closedBy' in HTMLDialogElement.prototype)) {
  const outside = (e, dialog) => {
    const r = dialog.getBoundingClientRect();
    return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
  };
  for (const dialog of document.querySelectorAll('dialog[closedby="any"]')) {
    let pressedOutside = false;
    dialog.addEventListener('pointerdown', (e) => {
      pressedOutside = outside(e, dialog);
    });
    dialog.addEventListener('pointerup', (e) => {
      if (pressedOutside && outside(e, dialog)) dialog.close();
    });
  }
}

// --- AUTHENTIFICATION GOOGLE (signInWithPopup uniquement) ---

const authDialog = document.getElementById('auth-dialog');
const authHeaderBtn = document.getElementById('auth-header-btn');
const googleSignInBtn = document.getElementById('google-signin-btn');
const openBrowserLink = document.getElementById('open-browser-signin-link');
const authStatusBox = document.getElementById('auth-dialog-status');

function showAuthFallback(message) {
  if (authStatusBox) {
    authStatusBox.textContent = message;
    authStatusBox.hidden = false;
  }
  if (openBrowserLink) {
    openBrowserLink.href = window.location.href;
    openBrowserLink.hidden = false;
  }
  if (authDialog && !authDialog.open) {
    authDialog.showModal();
  }
}

async function ensureSignedIn() {
  if (auth.currentUser) return auth.currentUser;
  const inIframe = window.self !== window.top;
  try {
    const provider = new GoogleAuthProvider();
    const res = await signInWithPopup(auth, provider);
    if (authDialog?.open) authDialog.close();
    return res.user;
  } catch (err) {
    const code = err?.code || '';
    if (
      inIframe ||
      code === 'auth/popup-blocked' ||
      code === 'auth/popup-closed-by-user' ||
      code === 'auth/cancelled-popup-request' ||
      code === 'auth/unauthorized-domain'
    ) {
      showAuthFallback(
        code === 'auth/unauthorized-domain'
          ? 'Ce domaine doit être autorisé ou ouvert dans ton navigateur principal. Patiente quelques instants puis recharge la page.'
          : 'La fenêtre de connexion a été bloquée ou fermée. Utilise le bouton ci-dessous pour ouvrir la page dans ton navigateur.'
      );
      return null;
    }
    showToast('Connexion impossible pour le moment.');
    return null;
  }
}

authHeaderBtn?.addEventListener('click', async () => {
  if (auth.currentUser) {
    window.location.href = '/trousse';
    return;
  }
  if (authDialog && !authDialog.open) {
    if (authStatusBox) authStatusBox.hidden = true;
    if (openBrowserLink) openBrowserLink.hidden = window.self === window.top;
    if (openBrowserLink) openBrowserLink.href = window.location.href;
    authDialog.showModal();
  }
});

googleSignInBtn?.addEventListener('click', async () => {
  const user = await ensureSignedIn();
  if (user) {
    showToast(`Connecté en tant que ${user.displayName || user.email}`);
  }
});

// --- VÉRIFICATEUR DE ROUTINE (PAGE D'ACCUEIL) ---

let currentEval = null;
let selectedSlugs = [];
let selectedProductNames = [];

function initChecker() {
  const appRoot = document.getElementById('checker-app');
  if (!appRoot || !Array.isArray(pageData.actives)) return;

  const activeMap = new Map(pageData.actives.map((a) => [a.slug, a]));
  const products = Array.isArray(pageData.products) ? pageData.products : [];
  selectedSlugs =
    Array.isArray(pageData.preselected) && pageData.preselected.length
      ? pageData.preselected.filter((s) => activeMap.has(s))
      : ['niacinamide', 'retinol', 'ceramides'].filter((s) => activeMap.has(s));

  const searchInput = document.getElementById('checker-search-input');
  const suggestionsEl = document.getElementById('product-suggestions');
  const trayEl = document.getElementById('selected-tray');
  const familyTabs = appRoot.querySelectorAll('[data-family-filter]');
  const activeButtons = appRoot.querySelectorAll('[data-toggle-active]');

  const trayCountEl = document.getElementById('tray-count');
  const trayJumpLink = document.getElementById('tray-jump-link');
  const pickerGrid = document.getElementById('active-picker-grid');
  const expandBtn = document.getElementById('toggle-all-actives-btn');
  const mobileBar = document.getElementById('mobile-verdict-bar');
  const mvbBadge = document.getElementById('mvb-badge');
  const mvbScore = document.getElementById('mvb-score');
  const mvbJumpBtn = document.getElementById('mvb-jump-btn');
  const checkerResults = document.getElementById('checker-results');

  function syncMobileVerdictBar() {
    if (!mobileBar || !checkerResults || !appRoot) return;
    if (selectedSlugs.length === 0) {
      mobileBar.classList.add('is-hidden');
      return;
    }
    const resultsRect = checkerResults.getBoundingClientRect();
    const appRect = appRoot.getBoundingClientRect();
    const resultsStillBelow = resultsRect.top > window.innerHeight - 130;
    const stillInsideChecker = appRect.bottom > 180;
    mobileBar.classList.toggle('is-hidden', !(resultsStillBelow && stillInsideChecker));
  }

  window.addEventListener('scroll', syncMobileVerdictBar, { passive: true });
  window.addEventListener('resize', syncMobileVerdictBar, { passive: true });

  function scrollToResults(e) {
    e?.preventDefault();
    checkerResults?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
  mvbJumpBtn?.addEventListener('click', scrollToResults);
  trayJumpLink?.addEventListener('click', scrollToResults);

  expandBtn?.addEventListener('click', () => {
    if (!pickerGrid) return;
    const isCollapsed = pickerGrid.classList.toggle('is-collapsed-mobile');
    expandBtn.setAttribute('aria-expanded', isCollapsed ? 'false' : 'true');
    expandBtn.textContent = isCollapsed ? `Voir les ${pageData.actives.length} actifs` : 'Afficher moins d’actifs';
  });

  function renderCheckerState() {
    currentEval = evaluateRoutine(selectedSlugs, activeMap);
    const count = currentEval.selectedActives.length;

    if (trayCountEl) {
      trayCountEl.textContent = `${count} actif${count > 1 ? 's' : ''} sélectionné${count > 1 ? 's' : ''}`;
    }
    if (trayJumpLink) {
      trayJumpLink.textContent = `Verdict : ${currentEval.barrierScore}/100 ↓`;
    }
    if (mvbBadge) {
      mvbBadge.textContent = `${currentEval.overallMeta.icon} ${currentEval.overallMeta.label}`;
    }
    if (mvbScore) {
      mvbScore.textContent = `Barrière ${currentEval.barrierScore}/100 · ${count} actif${count > 1 ? 's' : ''}`;
    }
    syncMobileVerdictBar();

    // Tray
    if (trayEl) {
      if (!currentEval.selectedActives.length) {
        trayEl.innerHTML = '<span class="selected-tray-empty">Sélectionne au moins 2 actifs ou recherche un produit ci-dessus.</span>';
      } else {
        trayEl.innerHTML = currentEval.selectedActives
          .map(
            (a) =>
              `<button type="button" class="selected-pill" data-remove-active="${escapeText(a.slug)}" aria-label="Retirer ${escapeText(a.name)}">${escapeText(a.name)} <span aria-hidden="true">×</span></button>`
          )
          .join('');
        trayEl.querySelectorAll('[data-remove-active]').forEach((btn) => {
          btn.addEventListener('click', () => {
            const s = btn.getAttribute('data-remove-active');
            selectedSlugs = selectedSlugs.filter((x) => x !== s);
            renderCheckerState();
          });
        });
      }
    }

    // Active buttons state
    activeButtons.forEach((btn) => {
      const slug = btn.getAttribute('data-toggle-active');
      btn.setAttribute('aria-pressed', selectedSlugs.includes(slug) ? 'true' : 'false');
    });

    // Overall badge
    const badgeEl = document.getElementById('overall-badge');
    if (badgeEl) {
      badgeEl.className = `status-badge ${currentEval.overallMeta.badgeClass}`;
      badgeEl.textContent = `${currentEval.overallMeta.icon} ${currentEval.overallMeta.label}`;
    }

    // Barrier meter
    const labelEl = document.getElementById('barrier-label');
    const scoreEl = document.getElementById('barrier-score');
    const fillEl = document.getElementById('barrier-fill');
    if (labelEl) labelEl.textContent = currentEval.barrierLabel;
    if (scoreEl) scoreEl.textContent = `${currentEval.barrierScore}/100`;
    if (fillEl) {
      fillEl.style.setProperty('--score-pct', `${currentEval.barrierScore}%`);
      fillEl.className = `barrier-bar-fill${
        currentEval.barrierTone === 'warn' ? ' is-warn' : currentEval.barrierTone === 'danger' ? ' is-danger' : ''
      }`;
    }

    // Alerts
    const alertsEl = document.getElementById('routine-alerts');
    if (alertsEl) {
      if (currentEval.alerts.length) {
        alertsEl.innerHTML = currentEval.alerts.map((al) => `<li>⚠ ${escapeText(al)}</li>`).join('');
        alertsEl.hidden = false;
      } else {
        alertsEl.innerHTML = '';
        alertsEl.hidden = true;
      }
    }

    // Schedule
    const morningEl = document.getElementById('morning-steps');
    const eveningEl = document.getElementById('evening-steps');
    if (morningEl) {
      morningEl.innerHTML = currentEval.morning.length
        ? currentEval.morning.map((a) => `<li>${escapeText(a.name)}</li>`).join('')
        : '<li>Nettoyant doux &amp; crème</li>';
    }
    if (eveningEl) {
      eveningEl.innerHTML = currentEval.evening.length
        ? currentEval.evening.map((a) => `<li>${escapeText(a.name)}</li>`).join('')
        : '<li>Nettoyant doux &amp; crème</li>';
    }
    const eveningAltEl = document.getElementById('evening-alt-note');
    if (eveningAltEl) {
      if (currentEval.eveningAlt && currentEval.eveningAlt.length) {
        eveningAltEl.innerHTML = `<strong>Un autre soir (en alternance) :</strong> ${currentEval.eveningAlt.map((a) => escapeText(a.name)).join(', ')}.`;
        eveningAltEl.hidden = false;
      } else {
        eveningAltEl.innerHTML = '';
        eveningAltEl.hidden = true;
      }
    }

    // Pairs
    const pairsEl = document.getElementById('pair-results');
    if (pairsEl) {
      if (!currentEval.pairs.length) {
        pairsEl.innerHTML = '<li class="pair-result-card"><p class="pair-result-body">Ajoute un deuxième actif pour voir la compatibilité détaillée.</p></li>';
      } else {
        pairsEl.innerHTML = currentEval.pairs
          .map(
            (p) => `<li class="pair-result-card">
              <div class="pair-result-head">
                <a href="/melanger/${escapeText(p.pairSlug)}" class="pair-result-title">${escapeText(p.aName)} + ${escapeText(p.bName)}</a>
                <span class="status-badge ${p.meta.badgeClass}">${p.meta.icon} ${escapeText(p.meta.shortLabel)}</span>
              </div>
              <p class="pair-result-body">${escapeText(p.headline)}</p>
            </li>`
          )
          .join('');
      }
    }

    renderVerdictDupes(selectedSlugs);
  }

  function renderVerdictDupes(slugs) {
    const box = document.getElementById('verdict-dupes-box');
    const listEl = document.getElementById('verdict-dupes-list');
    const allDupes = Array.isArray(pageData.dupes) ? pageData.dupes : [];
    if (!box || !listEl || !allDupes.length) return;

    const slugSet = new Set(slugs || []);
    const matching = allDupes
      .filter((d) => slugSet.has(d.activeSlug))
      .map((d) => {
        const orig10 = dupePricePer10ml(d.originalPrice, d.originalVolumeMl);
        const dupe10 = dupePricePer10ml(d.dupePrice, d.dupeVolumeMl);
        const savingsPct = orig10 > 0 ? Math.max(0, Math.round(((orig10 - dupe10) / orig10) * 100)) : 0;
        return { d, dupe10, savingsPct };
      })
      .sort((a, b) => b.savingsPct - a.savingsPct || (b.d.agreeCount || 0) - (a.d.agreeCount || 0));

    const picked = [];
    const usedActives = new Set();
    for (const item of matching) {
      if (picked.length >= 2) break;
      if (!usedActives.has(item.d.activeSlug)) {
        picked.push(item);
        usedActives.add(item.d.activeSlug);
      }
    }
    for (const item of matching) {
      if (picked.length >= 2) break;
      if (!picked.includes(item)) picked.push(item);
    }

    if (!picked.length) {
      box.hidden = true;
      listEl.innerHTML = '';
      return;
    }

    listEl.innerHTML = picked
      .map(({ d, dupe10, savingsPct }) => {
        let merchantKey = '';
        let merchantName = '';
        if (d.amazonUrl) {
          merchantKey = 'amazon';
          merchantName = 'Amazon';
        } else if (d.sephoraUrl) {
          merchantKey = 'sephora';
          merchantName = 'Sephora';
        } else if (d.nocibeUrl) {
          merchantKey = 'nocibe';
          merchantName = 'Nocibé';
        }
        const slug = escapeText(d.slug);
        return `<article class="verdict-dupe-item">
          <div class="verdict-dupe-top">
            <span class="card-kicker">${escapeText(d.dupeBrand)} vs ${escapeText(d.originalBrand)}</span>
            <span class="saving-badge">-${savingsPct}%</span>
          </div>
          <p class="verdict-dupe-title">${escapeText(d.dupeName)}</p>
          <div class="verdict-dupe-prices">
            <strong class="mono">${formatEurClient(d.dupePrice)}</strong>
            <span class="verdict-orig-ref">vs ${formatEurClient(d.originalPrice)}</span>
            <span class="dupe-unit">${formatEurClient(dupe10)}/10ml</span>
          </div>
          <div class="verdict-dupe-actions">
            ${merchantKey ? `<a href="/go/${slug}/${merchantKey}" rel="sponsored nofollow noopener" target="_blank" class="btn-primary btn-compact">Voir le prix sur ${merchantName}</a>` : ''}
            <a href="/dupes/${slug}" class="btn-secondary btn-compact">Comparer</a>
          </div>
        </article>`;
      })
      .join('');
    box.hidden = false;
  }

  activeButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      const slug = btn.getAttribute('data-toggle-active');
      if (selectedSlugs.includes(slug)) {
        selectedSlugs = selectedSlugs.filter((x) => x !== slug);
      } else {
        if (selectedSlugs.length >= 12) {
          showToast('Maximum 12 actifs par routine.');
          return;
        }
        selectedSlugs.push(slug);
      }
      renderCheckerState();
    });
  });

  // Family filters
  familyTabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      const fam = tab.getAttribute('data-family-filter');
      familyTabs.forEach((t) => t.classList.remove('is-active'));
      tab.classList.add('is-active');
      if (fam === 'Tous') {
        if (expandBtn) {
          expandBtn.hidden = false;
          const isCollapsed = expandBtn.getAttribute('aria-expanded') !== 'true';
          pickerGrid?.classList.toggle('is-collapsed-mobile', isCollapsed);
        }
      } else {
        if (expandBtn) expandBtn.hidden = true;
        pickerGrid?.classList.remove('is-collapsed-mobile');
      }
      activeButtons.forEach((btn) => {
        if (fam === 'Tous') {
          btn.hidden = false;
        } else if (fam === 'Nouveautés') {
          btn.hidden = btn.getAttribute('data-trend') !== '1';
        } else {
          btn.hidden = btn.getAttribute('data-family') !== fam;
        }
      });
    });
  });

  // Quick presets
  appRoot.querySelectorAll('[data-preset]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const val = btn.getAttribute('data-preset');
      if (val === 'clear') {
        selectedSlugs = [];
        selectedProductNames = [];
      } else {
        selectedSlugs = val.split(',').filter((s) => activeMap.has(s));
      }
      renderCheckerState();
    });
  });

  // Search (actives + viral products + dupes)
  searchInput?.addEventListener('input', () => {
    const q = searchInput.value.trim().toLowerCase();
    if (!suggestionsEl) return;
    if (q.length < 2) {
      suggestionsEl.hidden = true;
      suggestionsEl.innerHTML = '';
      return;
    }

    const matchedActives = pageData.actives.filter(
      (a) => a.name.toLowerCase().includes(q) || a.inci.toLowerCase().includes(q) || a.slug.includes(q)
    );
    const matchedProducts = products.filter(
      (p) => `${p.brand} ${p.name}`.toLowerCase().includes(q)
    );
    const allDupes = Array.isArray(pageData.dupes) ? pageData.dupes : [];
    const matchedDupes = allDupes.filter((d) =>
      `${d.originalBrand} ${d.originalName} ${d.dupeBrand} ${d.dupeName} ${d.category} ${d.activeSlug}`
        .toLowerCase()
        .includes(q)
    );

    const items = [];
    for (const d of matchedDupes.slice(0, 3)) {
      const orig10 = dupePricePer10ml(d.originalPrice, d.originalVolumeMl);
      const dupe10 = dupePricePer10ml(d.dupePrice, d.dupeVolumeMl);
      const savingsPct = orig10 > 0 ? Math.max(0, Math.round(((orig10 - dupe10) / orig10) * 100)) : 0;
      items.push(
        `<li><a href="/dupes/${escapeText(d.slug)}" class="sugg-dupe-link">
          <strong>Dupe ${escapeText(d.originalBrand)} ${escapeText(d.originalName)}</strong>
          <span class="sugg-sub">${escapeText(d.dupeBrand)} ${escapeText(d.dupeName)} (-${savingsPct} % au 10 ml) →</span>
        </a></li>`
      );
    }
    for (const p of matchedProducts.slice(0, 6)) {
      items.push(
        `<li><button type="button" data-pick-product="${escapeText(p.id)}">
          <strong>${escapeText(p.brand)} — ${escapeText(p.name)}</strong>
          <span class="sugg-sub">Ajoute : ${p.activeSlugs.map((s) => escapeText(activeMap.get(s)?.name || s)).join(', ')}</span>
        </button></li>`
      );
    }
    for (const a of matchedActives.slice(0, 6)) {
      items.push(
        `<li><button type="button" data-pick-active="${escapeText(a.slug)}">
          <strong>${escapeText(a.name)}</strong>
          <span class="sugg-sub">${escapeText(a.family)} · ${escapeText(a.inci)}</span>
        </button></li>`
      );
    }

    scheduleSearchTelemetry(q, 'checker', items.length > 0);

    if (!items.length) {
      suggestionsEl.innerHTML = `<li class="sugg-empty-row"><span>Aucun résultat pour « ${escapeText(searchInput.value.trim())} ».</span><button type="button" class="btn-secondary btn-compact" data-request-term="${escapeText(searchInput.value.trim().slice(0, 48))}">Demander ce produit</button></li>`;
    } else {
      suggestionsEl.innerHTML = items.join('');
    }
    suggestionsEl.hidden = false;

    suggestionsEl.querySelectorAll('[data-request-term]').forEach((b) => {
      b.addEventListener('click', () => {
        const term = String(b.getAttribute('data-request-term') || '').trim();
        if (!term) return;
        sendDupeRequest(term, b);
      });
    });

    suggestionsEl.querySelectorAll('[data-pick-active]').forEach((b) => {
      b.addEventListener('click', () => {
        const slug = b.getAttribute('data-pick-active');
        if (!selectedSlugs.includes(slug) && selectedSlugs.length < 12) {
          selectedSlugs.push(slug);
        }
        searchInput.value = '';
        suggestionsEl.hidden = true;
        renderCheckerState();
      });
    });

    suggestionsEl.querySelectorAll('[data-pick-product]').forEach((b) => {
      b.addEventListener('click', () => {
        const id = b.getAttribute('data-pick-product');
        const prod = products.find((x) => x.id === id);
        if (prod) {
          for (const s of prod.activeSlugs) {
            if (!selectedSlugs.includes(s) && activeMap.has(s) && selectedSlugs.length < 12) {
              selectedSlugs.push(s);
            }
          }
          const fullName = `${prod.brand} ${prod.name}`;
          if (!selectedProductNames.includes(fullName) && selectedProductNames.length < 12) {
            selectedProductNames.push(fullName);
          }
        }
        searchInput.value = '';
        suggestionsEl.hidden = true;
        renderCheckerState();
      });
    });
  });

  // Sauvegarde différée dans Firestore `routines`
  const saveBtn = document.getElementById('save-routine-btn');
  saveBtn?.addEventListener('click', async () => {
    if (!selectedSlugs.length) {
      showToast('Sélectionne au moins un actif avant de sauvegarder.');
      return;
    }
    const user = await ensureSignedIn();
    if (!user) return;

    const defaultName =
      currentEval && currentEval.selectedActives.length
        ? currentEval.selectedActives
            .slice(0, 3)
            .map((a) => a.name)
            .join(' + ')
        : 'Ma routine skincare';

    try {
      await addDoc(collection(db, 'routines'), {
        ownerId: user.uid,
        name: defaultName.slice(0, 100),
        activeSlugs: selectedSlugs.slice(0, 12),
        productNames: selectedProductNames.slice(0, 12),
        skinType: 'Toutes peaux',
        barrierScore: currentEval?.barrierScore ?? 80,
        notes: `${currentEval?.overallMeta?.label || 'Compatible'}`.slice(0, 500),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      showToast('Routine sauvegardée dans Ma Trousse.');
    } catch (err) {
      showToast('Impossible de sauvegarder la routine.');
      handleFirestoreError(err, OperationType.CREATE, 'routines');
    }
  });

  renderCheckerState();
}

// --- GÉNÉRATEUR DE FICHE PINTEREST / STORY (CANVAS PNG ÉDITORIAL) ---

let currentCardFormat = 'pinterest';
let currentCardStyle = 'editorial';
let drawSeq = 0;
const pinBgCache = new Map();

const FONT_SERIF = "'Fraunces', Georgia, serif";
const FONT_SANS = "'Plus Jakarta Sans', system-ui, -apple-system, sans-serif";
const FONT_MONO = "'JetBrains Mono', ui-monospace, monospace";

function loadPinImage(url) {
  if (pinBgCache.has(url)) return pinBgCache.get(url);
  const promise = new Promise((resolve) => {
    const img = new Image();
    let settled = false;
    const done = (val) => {
      if (settled) return;
      settled = true;
      resolve(val);
    };
    const timer = setTimeout(() => done(null), 3000);
    img.onload = () => {
      clearTimeout(timer);
      done(img);
    };
    img.onerror = () => {
      clearTimeout(timer);
      done(null);
    };
    img.src = url;
  });
  pinBgCache.set(url, promise);
  return promise;
}

function drawCoverImage(ctx, img, w, h) {
  const ir = img.naturalWidth / img.naturalHeight;
  const cr = w / h;
  let sx = 0;
  let sy = 0;
  let sw = img.naturalWidth;
  let sh = img.naturalHeight;
  if (ir > cr) {
    sw = img.naturalHeight * cr;
    sx = (img.naturalWidth - sw) / 2;
  } else {
    sh = img.naturalWidth / cr;
    sy = (img.naturalHeight - sh) / 2;
  }
  ctx.drawImage(img, sx, sy, sw, sh, 0, 0, w, h);
}

function drawTrackedText(ctx, text, cx, y, tracking = 4) {
  const chars = Array.from(String(text || ''));
  const widths = chars.map((ch) => ctx.measureText(ch).width);
  const totalW = widths.reduce((sum, cw) => sum + cw, 0) + Math.max(0, chars.length - 1) * tracking;
  const prevAlign = ctx.textAlign;
  ctx.textAlign = 'left';
  let x = cx - totalW / 2;
  chars.forEach((ch, idx) => {
    ctx.fillText(ch, x, y);
    x += widths[idx] + tracking;
  });
  ctx.textAlign = prevAlign;
}

function drawStrikethroughText(ctx, text, x, y, color, lineW = 2.5) {
  const m = ctx.measureText(text);
  ctx.fillText(text, x, y);
  let left = x;
  if (ctx.textAlign === 'right') left = x - m.width;
  else if (ctx.textAlign === 'center') left = x - m.width / 2;
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = lineW;
  ctx.beginPath();
  ctx.moveTo(left - 2, y - 9);
  ctx.lineTo(left + m.width + 2, y - 14);
  ctx.stroke();
  ctx.restore();
}

function drawTrackedTextLeft(ctx, text, x, y, tracking = 2.2) {
  const chars = Array.from(String(text || ''));
  const prevAlign = ctx.textAlign;
  ctx.textAlign = 'left';
  let cx = x;
  chars.forEach((ch) => {
    ctx.fillText(ch, cx, y);
    cx += ctx.measureText(ch).width + tracking;
  });
  ctx.textAlign = prevAlign;
}

function measureWrappedLines(ctx, text, maxWidth, maxLines = 3) {
  const words = String(text || '').split(/\s+/).filter(Boolean);
  const lines = [];
  let line = '';
  for (let i = 0; i < words.length; i += 1) {
    const testLine = line ? `${line} ${words[i]}` : words[i];
    if (ctx.measureText(testLine).width > maxWidth && line) {
      if (lines.length + 1 >= maxLines) {
        let trimmed = line;
        while (ctx.measureText(`${trimmed}…`).width > maxWidth && trimmed.length > 3) {
          trimmed = trimmed.slice(0, -1).trim();
        }
        lines.push(`${trimmed}…`);
        return lines;
      }
      lines.push(line);
      line = words[i];
    } else {
      line = testLine;
    }
  }
  if (line) lines.push(line);
  return lines;
}

function wrapCanvasText(ctx, text, x, y, maxWidth, lineHeight, maxLines = 4) {
  const lines = measureWrappedLines(ctx, text, maxWidth, maxLines);
  let cy = y;
  for (const l of lines) {
    ctx.fillText(l, x, cy);
    cy += lineHeight;
  }
  return cy;
}

function drawGlassPanel(ctx, x, y, w, h, r, fill = 'rgba(253, 251, 247, 0.90)', stroke = 'rgba(47, 74, 60, 0.16)') {
  ctx.save();
  ctx.shadowColor = 'rgba(28, 31, 29, 0.13)';
  ctx.shadowBlur = 42;
  ctx.shadowOffsetX = 0;
  ctx.shadowOffsetY = 16;
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fill();
  ctx.restore();
  ctx.save();
  ctx.strokeStyle = stroke;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.stroke();
  ctx.restore();
}

function drawBrandHeader(ctx, w, topY, kickerText) {
  const cx = w / 2;
  // Sceau circulaire FC
  ctx.save();
  ctx.shadowColor = 'rgba(47, 74, 60, 0.22)';
  ctx.shadowBlur = 18;
  ctx.shadowOffsetY = 6;
  ctx.fillStyle = '#2F4A3C';
  ctx.beginPath();
  ctx.arc(cx, topY, 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.strokeStyle = 'rgba(253, 251, 247, 0.65)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(cx, topY, 29, 0, Math.PI * 2);
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.fillStyle = '#FDFBF7';
  ctx.font = `600 25px ${FONT_SERIF}`;
  ctx.fillText('FC', cx, topY + 9);

  // Pill kicker lisible même sur fond photo
  ctx.font = `700 17px ${FONT_SANS}`;
  const kickerW = kickerText.length * 14 + 44;
  ctx.fillStyle = 'rgba(253, 251, 247, 0.86)';
  ctx.beginPath();
  ctx.roundRect(cx - Math.min(w - 140, kickerW) / 2, topY + 46, Math.min(w - 140, kickerW), 34, 17);
  ctx.fill();
  ctx.fillStyle = '#22362C';
  drawTrackedText(ctx, kickerText, cx, topY + 69, 3.2);
}

function drawFooterSignature(ctx, w, h, caption) {
  const cx = w / 2;
  const pillW = 600;
  const pillH = 86;
  const py = h - (h > 1700 ? 164 : 130);
  drawGlassPanel(ctx, cx - pillW / 2, py, pillW, pillH, 43, 'rgba(253, 251, 247, 0.94)', 'rgba(47, 74, 60, 0.22)');
  ctx.textAlign = 'center';
  ctx.fillStyle = '#4A514C';
  ctx.font = `500 20px ${FONT_SANS}`;
  ctx.fillText(caption, cx, py + 32);
  ctx.fillStyle = '#22362C';
  ctx.font = `600 30px ${FONT_SERIF}`;
  ctx.fillText('formuleclaire.cloud.run', cx, py + 66);
}

async function drawShareCard() {
  const seq = ++drawSeq;
  const canvas = document.getElementById('share-card-canvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const w = currentCardFormat === 'story' ? 1080 : 1000;
  const h = currentCardFormat === 'story' ? 1920 : 1500;
  const isStory = currentCardFormat === 'story';

  // Attendre brièvement les web fonts
  if (document.fonts) {
    await Promise.race([
      Promise.allSettled([
        document.fonts.load(`500 60px Fraunces`),
        document.fonts.load(`600 28px "Plus Jakarta Sans"`),
        document.fonts.ready,
      ]),
      new Promise((r) => setTimeout(r, 900)),
    ]);
  }
  if (seq !== drawSeq) return;

  // Déterminer le fond photographique
  let pairStatus = '';
  if (pageData.page === 'pair' && pageData.pair) pairStatus = pageData.pair.status;
  else if (currentEval) pairStatus = currentEval.overallStatus;

  let bgUrl = '/assets/pin-bg-routine.jpg';
  if (pageData.page === 'dupe-detail') bgUrl = '/assets/pin-bg-dupe.jpg';
  else if (pairStatus === 'eviter' || pairStatus === 'espacer') bgUrl = '/assets/pin-bg-caution.jpg';

  const bgImg = currentCardStyle === 'editorial' ? await loadPinImage(bgUrl) : null;
  if (seq !== drawSeq) return;

  canvas.width = w;
  canvas.height = h;

  // 1. Fond photo full-bleed OU dégradé apothicaire pur
  if (bgImg) {
    drawCoverImage(ctx, bgImg, w, h);
    // Voile lumineux doux pour une lisibilité parfaite du titre et de la carte
    const veil = ctx.createLinearGradient(0, 0, 0, h);
    veil.addColorStop(0, 'rgba(247, 244, 238, 0.28)');
    veil.addColorStop(0.18, 'rgba(247, 244, 238, 0.44)');
    veil.addColorStop(0.32, 'rgba(247, 244, 238, 0.26)');
    veil.addColorStop(0.60, 'rgba(247, 244, 238, 0.20)');
    veil.addColorStop(0.84, 'rgba(247, 244, 238, 0.28)');
    veil.addColorStop(1, 'rgba(247, 244, 238, 0.40)');
    ctx.fillStyle = veil;
    ctx.fillRect(0, 0, w, h);
  } else {
    const grad = ctx.createLinearGradient(0, 0, w, h);
    grad.addColorStop(0, '#FBF9F5');
    grad.addColorStop(0.55, '#F4EFE6');
    grad.addColorStop(1, '#E8EDE9');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(47, 74, 60, 0.16)';
    ctx.lineWidth = 2;
    ctx.strokeRect(44, 44, w - 88, h - 88);
  }

  // Cadre hairline discret
  ctx.strokeStyle = bgImg ? 'rgba(255, 255, 255, 0.62)' : 'rgba(47, 74, 60, 0.20)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(30, 30, w - 60, h - 60, 24);
  ctx.stroke();

  const headerTop = isStory ? 185 : 108;

  // --- BRANCHE 1 : FICHE COMPARATIVE DUPE ---
  if (pageData.page === 'dupe-detail' && pageData.dupe) {
    const d = pageData.dupe;
    const orig10 = dupePricePer10ml(d.originalPrice, d.originalVolumeMl);
    const dupe10 = dupePricePer10ml(d.dupePrice, d.dupeVolumeMl);
    const savingsPct = orig10 > 0 ? Math.max(0, Math.round(((orig10 - dupe10) / orig10) * 100)) : 0;
    const totalVotes = (d.agreeCount || 0) + (d.disagreeCount || 0);
    const agreePct = totalVotes > 0 ? Math.round(((d.agreeCount || 0) / totalVotes) * 100) : 100;

    drawBrandHeader(ctx, w, headerTop, 'FORMULE CLAIRE · DUPE VÉRIFIÉ');

    // Titre magazine
    ctx.textAlign = 'center';
    ctx.fillStyle = '#1C1F1D';
    ctx.font = `500 ${isStory ? 66 : 62}px ${FONT_SERIF}`;
    let y = wrapCanvasText(ctx, `Dupe ${d.originalBrand}`, w / 2, headerTop + 150, w - 150, 72, 2);

    ctx.fillStyle = '#38403B';
    ctx.font = `600 24px ${FONT_SANS}`;
    ctx.fillText(`${d.category} · ${d.activeName || ''}`, w / 2, y + 4);
    y += 44;

    // Pill économie & similitude
    const heroPill = `-${savingsPct}% au 10 ml  ·  ${d.similarityScore}% similitude`;
    ctx.font = `700 24px ${FONT_SANS}`;
    const hpW = Math.min(w - 160, ctx.measureText(heroPill).width + 68);
    ctx.fillStyle = '#2F4A3C';
    ctx.beginPath();
    ctx.roundRect((w - hpW) / 2, y, hpW, 56, 28);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText(heroPill, w / 2, y + 36);
    y += isStory ? 110 : 88;

    // Panneau frosted-glass central
    const px = 78;
    const pw = w - 156;
    const tierH = isStory ? 268 : 236;
    const gapH = 68;
    const panelH = tierH * 2 + gapH;
    drawGlassPanel(ctx, px, y, pw, panelH, 32, 'rgba(253, 251, 247, 0.92)', 'rgba(47, 74, 60, 0.18)');

    // Niveau 2 wash vert sauge doux (dessiné AVANT le connecteur pour un z-order parfait)
    const divY = y + tierH;
    const dupeY = divY + gapH;
    ctx.save();
    ctx.fillStyle = 'rgba(47, 74, 60, 0.08)';
    ctx.beginPath();
    ctx.roundRect(px + 12, dupeY - 12, pw - 24, tierH, [18, 18, 26, 26]);
    ctx.fill();
    ctx.restore();

    // Niveau 1 : L'original
    ctx.textAlign = 'left';
    ctx.fillStyle = '#6A716C';
    ctx.font = `700 19px ${FONT_SANS}`;
    ctx.fillText("L'ORIGINAL", px + 40, y + 48);
    ctx.fillStyle = '#4A514C';
    ctx.font = `600 22px ${FONT_SANS}`;
    ctx.fillText(String(d.originalBrand || '').toUpperCase(), px + 40, y + 84);
    ctx.fillStyle = '#2D322F';
    ctx.font = `500 30px ${FONT_SANS}`;
    wrapCanvasText(ctx, d.originalName, px + 40, y + 128, pw - 270, 38, 2);

    ctx.textAlign = 'right';
    ctx.fillStyle = '#6A716C';
    ctx.font = `500 36px ${FONT_MONO}`;
    drawStrikethroughText(ctx, formatEurClient(d.originalPrice), px + pw - 40, y + 114, '#94322B', 2.5);
    ctx.fillStyle = '#5D645F';
    ctx.font = `500 22px ${FONT_MONO}`;
    ctx.fillText(`${formatEurClient(orig10)}/10ml`, px + pw - 40, y + 152);
    ctx.fillText(`${d.originalVolumeMl} ml`, px + pw - 40, y + 182);

    // Séparateur & connecteur central (dessiné PAR-DESSUS)
    ctx.strokeStyle = 'rgba(47, 74, 60, 0.16)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(px + 34, divY + gapH / 2 - 6);
    ctx.lineTo(px + pw - 34, divY + gapH / 2 - 6);
    ctx.stroke();

    const connLabel = '↓  ALTERNATIVE ACCESSIBLE';
    ctx.font = `700 19px ${FONT_SANS}`;
    const connW = ctx.measureText(connLabel).width + 52;
    ctx.fillStyle = '#2F4A3C';
    ctx.beginPath();
    ctx.roundRect((w - connW) / 2, divY + gapH / 2 - 28, connW, 44, 22);
    ctx.fill();
    ctx.textAlign = 'center';
    ctx.fillStyle = '#FDFBF7';
    ctx.fillText(connLabel, w / 2, divY + gapH / 2 + 1);

    // Niveau 2 : Texte du dupe vérifié
    ctx.textAlign = 'left';
    ctx.fillStyle = '#2F4A3C';
    ctx.font = `700 19px ${FONT_SANS}`;
    ctx.fillText('LE DUPE VÉRIFIÉ', px + 40, dupeY + 38);
    ctx.fillStyle = '#22362C';
    ctx.font = `700 22px ${FONT_SANS}`;
    ctx.fillText(String(d.dupeBrand || '').toUpperCase(), px + 40, dupeY + 74);
    ctx.fillStyle = '#1C1F1D';
    ctx.font = `700 30px ${FONT_SANS}`;
    wrapCanvasText(ctx, d.dupeName, px + 40, dupeY + 118, pw - 270, 38, 2);

    ctx.textAlign = 'right';
    ctx.fillStyle = '#22362C';
    ctx.font = `600 46px ${FONT_SERIF}`;
    ctx.fillText(formatEurClient(d.dupePrice), px + pw - 40, dupeY + 108);
    ctx.fillStyle = '#2F4A3C';
    ctx.font = `500 22px ${FONT_MONO}`;
    ctx.fillText(`${formatEurClient(dupe10)}/10ml`, px + pw - 40, dupeY + 148);
    ctx.fillText(`${d.dupeVolumeMl} ml`, px + pw - 40, dupeY + 178);

    y += panelH + (isStory ? 44 : 28);

    // Strip citation/résumé éditorial + pill communauté
    const rawSummary = String(d.summary || '').trim();
    const shortSummary = rawSummary.length > 140 ? `${rawSummary.slice(0, 137).trim()}…` : rawSummary;
    if (shortSummary) {
      drawGlassPanel(ctx, px + 20, y, pw - 40, isStory ? 180 : 156, 24, 'rgba(253, 251, 247, 0.88)', 'rgba(47, 74, 60, 0.14)');
      ctx.textAlign = 'center';
      ctx.fillStyle = '#333A35';
      ctx.font = `400 24px ${FONT_SANS}`;
      const endY = wrapCanvasText(ctx, `« ${shortSummary} »`, w / 2, y + 48, pw - 110, 32, 2);
      const commText = `✓ ${agreePct}% d’accord · ${totalVotes} avis`;
      ctx.font = `700 20px ${FONT_SANS}`;
      const cw = ctx.measureText(commText).width + 48;
      ctx.fillStyle = '#E3EAE5';
      ctx.beginPath();
      ctx.roundRect((w - cw) / 2, Math.max(endY + 4, y + 98), cw, 40, 20);
      ctx.fill();
      ctx.fillStyle = '#22362C';
      ctx.fillText(commText, w / 2, Math.max(endY + 31, y + 125));
    }

    drawFooterSignature(ctx, w, h, 'Compare gratuitement les dupes sur');
    return;
  }

  // --- BRANCHE 2 : GUIDE PAIRE D'ACTIFS (/melanger/:pairSlug) ---
  if (pageData.page === 'pair' && pageData.pair) {
    const p = pageData.pair;
    const status = p.status || 'compatible';
    const pairHeaderTop = isStory ? 175 : 98;
    const footerTop = h - (isStory ? 164 : 130);

    const statusPalette = {
      eviter: { badgeBg: '#94322B', badgeInk: '#FFFFFF', prefix: '✕  ', noteBg: 'rgba(148, 50, 43, 0.09)', noteInk: '#7A2721' },
      espacer: { badgeBg: '#9E581E', badgeInk: '#FFFFFF', prefix: '◐  ', noteBg: 'rgba(158, 88, 30, 0.10)', noteInk: '#7A4314' },
      synergie: { badgeBg: '#2F4A3C', badgeInk: '#FFFFFF', prefix: '✦  ', noteBg: 'rgba(47, 74, 60, 0.08)', noteInk: '#22362C' },
      compatible: { badgeBg: '#E3EAE5', badgeInk: '#22362C', prefix: '✓  ', noteBg: 'rgba(47, 74, 60, 0.08)', noteInk: '#22362C' },
    };
    const pal = statusPalette[status] || statusPalette.compatible;

    drawBrandHeader(ctx, w, pairHeaderTop, 'FORMULE CLAIRE · PEUT-ON MÉLANGER ?');

    // Titre magazine
    ctx.textAlign = 'center';
    ctx.fillStyle = '#1C1F1D';
    ctx.font = `500 ${isStory ? 66 : 60}px ${FONT_SERIF}`;
    const titleStr = `${p.aName || ''} & ${p.bName || ''}`;
    const titleLines = measureWrappedLines(ctx, titleStr, w - 150, 2);
    const titleLH = isStory ? 74 : 68;
    let y = pairHeaderTop + 148;
    for (const tl of titleLines) {
      ctx.fillText(tl, w / 2, y);
      y += titleLH;
    }

    // Badge verdict
    const badgeText = `${pal.prefix}${p.label || 'Compatible'}`;
    ctx.font = `700 24px ${FONT_SANS}`;
    const bPillW = Math.min(w - 150, ctx.measureText(badgeText).width + 68);
    const badgeY = y + (titleLines.length > 1 ? 0 : 4);
    ctx.fillStyle = pal.badgeBg;
    ctx.beginPath();
    ctx.roundRect((w - bPillW) / 2, badgeY, bPillW, 56, 28);
    ctx.fill();
    ctx.fillStyle = pal.badgeInk;
    ctx.fillText(badgeText, w / 2, badgeY + 36);
    y = badgeY + (isStory ? 96 : 82);

    // Construction exacte et dédupliquée des blocs planning
    const dedupeSteps = (list) => {
      const out = [];
      const seen = new Set();
      for (const item of list) {
        const clean = String(item || '').trim();
        const k = clean.toLowerCase();
        if (!clean || seen.has(k)) continue;
        seen.add(k);
        out.push(clean);
        if (out.length >= 4) break;
      }
      return out;
    };

    const hasEveningAlt = Array.isArray(p.eveningAlt) && p.eveningAlt.length > 0;
    const rawMorning = Array.isArray(p.morning) ? p.morning : [];
    const rawEvening = Array.isArray(p.evening) ? p.evening : [];
    const rawEveningAlt = Array.isArray(p.eveningAlt) ? p.eveningAlt : [];

    const hasSootherInList = (list) =>
      list.some((name) => /c[eé]ramide|squalane|ecto[iï]ne|centella|apaisant|postbiotique/i.test(String(name || '')));

    let block1;
    let block2;
    if (hasEveningAlt) {
      block1 = {
        label: '☾  SOIR A',
        tint: 'rgba(238, 243, 239, 0.92)',
        accent: '#2F4A3C',
        steps: dedupeSteps(['Nettoyant doux', ...rawEvening, 'Crème hydratante aux céramides']),
      };
      block2 = {
        label: '☾  SOIR B (EN ALTERNANCE)',
        tint: 'rgba(251, 245, 234, 0.90)',
        accent: '#8A4B16',
        steps: dedupeSteps(['Nettoyant doux', ...rawEveningAlt, 'Crème hydratante aux céramides']),
      };
    } else {
      const nonSpfMorning = rawMorning.filter((name) => !/\bspf\b|solaire/i.test(String(name || '')));
      const eveningEnd = hasSootherInList(rawEvening) ? [] : ['Crème hydratante aux céramides'];
      block1 = {
        label: '☀  MATIN',
        tint: 'rgba(251, 245, 234, 0.90)',
        accent: '#8A4B16',
        steps: dedupeSteps([
          'Nettoyant doux',
          ...(nonSpfMorning.length ? nonSpfMorning : ['Sérum hydratant doux']),
          p.needsSpf ? 'Crème légère + SPF 50+' : 'Crème hydratante + SPF 50+',
        ]),
      };
      block2 = {
        label: '☾  SOIR',
        tint: 'rgba(238, 243, 239, 0.92)',
        accent: '#2F4A3C',
        steps: dedupeSteps(['Nettoyant doux', ...rawEvening, ...eveningEnd]),
      };
    }

    // Mesure précise des hauteurs internes du panneau central
    const px = 78;
    const pw = w - 156;
    const innerPadX = 36;
    const contentW = pw - innerPadX * 2;
    const headlineText = String(p.headline || '').trim();
    const phNoteText = String(p.phNote || '').trim();

    ctx.font = `600 ${isStory ? 31 : 29}px ${FONT_SANS}`;
    const headlineLines = headlineText ? measureWrappedLines(ctx, headlineText, contentW, 2) : [];
    const headlineLH = isStory ? 40 : 37;

    ctx.font = `500 21px ${FONT_SANS}`;
    const phNoteLines = phNoteText ? measureWrappedLines(ctx, phNoteText, contentW - 44, 2) : [];
    const phNoteLH = 28;
    const phBoxH = phNoteLines.length ? phNoteLines.length * phNoteLH + 26 : 0;

    const zoneAH = 36 + (headlineLines.length ? headlineLines.length * headlineLH + 14 : 0) + (phBoxH ? phBoxH + 18 : 0);

    const stepGap = isStory ? 48 : 40;
    const block1H = 68 + block1.steps.length * stepGap + 18;
    const block2H = 68 + block2.steps.length * stepGap + 18;
    const blocksGap = 18;
    const panelPadTop = 32;
    const panelPadBot = 28;
    const panelH = panelPadTop + zoneAH + 16 + block1H + blocksGap + block2H + panelPadBot;

    drawGlassPanel(ctx, px, y, pw, panelH, 32, 'rgba(253, 251, 247, 0.93)', 'rgba(47, 74, 60, 0.18)');

    // Zone A : Verdict formulatoire
    let curY = y + panelPadTop;
    ctx.textAlign = 'left';
    ctx.fillStyle = '#6A716C';
    ctx.font = `700 17px ${FONT_SANS}`;
    drawTrackedTextLeft(ctx, 'LE VERDICT FORMULATOIRE', px + innerPadX, curY + 18, 2.2);
    curY += 38;

    if (headlineLines.length) {
      ctx.fillStyle = '#1C1F1D';
      ctx.font = `600 ${isStory ? 31 : 29}px ${FONT_SANS}`;
      for (const hl of headlineLines) {
        ctx.fillText(hl, px + innerPadX, curY + 22);
        curY += headlineLH;
      }
      curY += 12;
    }

    if (phNoteLines.length) {
      ctx.fillStyle = pal.noteBg;
      ctx.beginPath();
      ctx.roundRect(px + innerPadX, curY, contentW, phBoxH, 14);
      ctx.fill();
      ctx.fillStyle = pal.noteInk;
      ctx.font = `500 21px ${FONT_SANS}`;
      let ny = curY + 13 + 20;
      for (const nl of phNoteLines) {
        ctx.fillText(nl, px + innerPadX + 22, ny);
        ny += phNoteLH;
      }
      curY += phBoxH + 18;
    }

    // Fine ligne séparatrice
    ctx.strokeStyle = 'rgba(47, 74, 60, 0.12)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(px + innerPadX, curY);
    ctx.lineTo(px + pw - innerPadX, curY);
    ctx.stroke();
    curY += 18;

    // Zone B : Planning dermatologique
    const drawPairBlock = (blockY, blockH, blk) => {
      ctx.fillStyle = blk.tint;
      ctx.beginPath();
      ctx.roundRect(px + 24, blockY, pw - 48, blockH, 22);
      ctx.fill();
      ctx.strokeStyle = 'rgba(47, 74, 60, 0.10)';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      ctx.textAlign = 'left';
      ctx.fillStyle = blk.accent;
      ctx.font = `700 19px ${FONT_SANS}`;
      drawTrackedTextLeft(ctx, blk.label, px + 52, blockY + 38, 2.0);

      blk.steps.forEach((line, idx) => {
        const sy = blockY + 80 + idx * stepGap;
        ctx.fillStyle = blk.accent;
        ctx.beginPath();
        ctx.arc(px + 68, sy - 8, 14, 0, Math.PI * 2);
        ctx.fill();
        ctx.textAlign = 'center';
        ctx.fillStyle = '#FDFBF7';
        ctx.font = `700 16px ${FONT_SANS}`;
        ctx.fillText(String(idx + 1), px + 68, sy - 2);
        ctx.textAlign = 'left';
        ctx.fillStyle = '#1C1F1D';
        ctx.font = `500 ${isStory ? 26 : 25}px ${FONT_SANS}`;
        const maxTextW = pw - 160;
        let clean = String(line || '');
        while (ctx.measureText(clean).width > maxTextW && clean.length > 4) {
          clean = `${clean.slice(0, -2).trim()}…`;
        }
        ctx.fillText(clean, px + 96, sy);
      });
    };

    drawPairBlock(curY, block1H, block1);
    drawPairBlock(curY + block1H + blocksGap, block2H, block2);

    // Bandeau Conseil Routine flottant (seulement si la place au-dessus du footer suffit)
    const adviceText = String(p.routineAdvice || '').trim();
    const afterPanelY = y + panelH + (isStory ? 34 : 24);
    const availableH = footerTop - afterPanelY - 24;
    if (adviceText && availableH >= 136) {
      const stripX = px + 14;
      const stripW = pw - 28;
      ctx.font = `400 23px ${FONT_SANS}`;
      const maxAdviceLines = availableH >= 190 ? 3 : 2;
      const adviceLines = measureWrappedLines(ctx, `« ${adviceText} »`, stripW - 88, maxAdviceLines);
      const adviceLH = 31;
      const stripH = Math.min(availableH, 28 + adviceLines.length * adviceLH + 16 + 40 + 24);

      drawGlassPanel(ctx, stripX, afterPanelY, stripW, stripH, 24, 'rgba(253, 251, 247, 0.90)', 'rgba(47, 74, 60, 0.14)');
      ctx.textAlign = 'center';
      ctx.fillStyle = '#2F3631';
      ctx.font = `400 23px ${FONT_SANS}`;
      let ay = afterPanelY + 46;
      for (const al of adviceLines) {
        ctx.fillText(al, w / 2, ay);
        ay += adviceLH;
      }

      const spfText = p.needsSpf ? '☀ SPF 50+ indispensable le matin' : '✦ Barrière cutanée préservée';
      const spfBg = p.needsSpf ? '#F4E7D8' : '#E3EAE5';
      const spfInk = p.needsSpf ? '#7A4314' : '#22362C';
      ctx.font = `700 19px ${FONT_SANS}`;
      const spfW = Math.min(stripW - 60, ctx.measureText(spfText).width + 44);
      const spfY = afterPanelY + stripH - 60;
      ctx.fillStyle = spfBg;
      ctx.beginPath();
      ctx.roundRect((w - spfW) / 2, spfY, spfW, 40, 20);
      ctx.fill();
      ctx.fillStyle = spfInk;
      ctx.fillText(spfText, w / 2, spfY + 26);
    }

    drawFooterSignature(ctx, w, h, 'Vérifie gratuitement tes actifs sur');
    return;
  }

  // --- BRANCHE 3 : GUIDE ROUTINE ACCUEIL ---
  let title = 'Ma routine skincare vérifiée';
  let badge = 'Compatible';
  let badgeBg = '#2F4A3C';
  let badgeInk = '#FFFFFF';
  let morningLines = [];
  let eveningLines = [];
  let scoreNum = null;
  let scoreLabel = '';

  if (currentEval) {
    badge = currentEval.overallMeta.label;
    scoreNum = currentEval.barrierScore;
    scoreLabel = currentEval.barrierLabel;
    if (currentEval.overallStatus === 'eviter') {
      badgeBg = '#94322B';
      badgeInk = '#FFFFFF';
    } else if (currentEval.overallStatus === 'espacer') {
      badgeBg = '#9E581E';
      badgeInk = '#FFFFFF';
    } else if (currentEval.overallStatus === 'compatible') {
      badgeBg = '#E3EAE5';
      badgeInk = '#22362C';
    }
    morningLines = currentEval.morning.map((a) => a.name);
    eveningLines = currentEval.evening.map((a) => a.name);
  }

  drawBrandHeader(ctx, w, headerTop, 'FORMULE CLAIRE · GUIDE ACTIFS');

  // Titre magazine
  ctx.textAlign = 'center';
  ctx.fillStyle = '#1C1F1D';
  ctx.font = `500 ${isStory ? 66 : 62}px ${FONT_SERIF}`;
  let y = wrapCanvasText(ctx, title, w / 2, headerTop + 150, w - 150, 72, 2);

  // Badge verdict
  const badgePrefix =
    pairStatus === 'eviter' ? '✕  ' : pairStatus === 'espacer' ? '◐  ' : pairStatus === 'synergie' ? '✦  ' : '✓  ';
  const badgeText = `${badgePrefix}${badge}`;
  ctx.font = `700 24px ${FONT_SANS}`;
  const bPillW = Math.min(w - 160, ctx.measureText(badgeText).width + 68);
  ctx.fillStyle = badgeBg;
  ctx.beginPath();
  ctx.roundRect((w - bPillW) / 2, y + 6, bPillW, 56, 28);
  ctx.fill();
  ctx.fillStyle = badgeInk;
  ctx.fillText(badgeText, w / 2, y + 42);
  y += isStory ? 112 : 92;

  // Panneau principal frosted-glass
  const px = 78;
  const pw = w - 156;
  const hasScore = Number.isFinite(scoreNum);
  const blockH = isStory ? 286 : 244;
  const panelH = (hasScore ? 124 : 0) + blockH * 2 + 78;
  drawGlassPanel(ctx, px, y, pw, panelH, 32, 'rgba(253, 251, 247, 0.92)', 'rgba(47, 74, 60, 0.18)');

  let innerY = y + 32;
  if (hasScore) {
    ctx.textAlign = 'left';
    ctx.fillStyle = '#22362C';
    ctx.font = `700 20px ${FONT_SANS}`;
    ctx.fillText('SCORE BARRIÈRE CUTANÉE', px + 40, innerY + 24);
    ctx.textAlign = 'right';
    ctx.font = `600 34px ${FONT_MONO}`;
    ctx.fillText(`${scoreNum}/100`, px + pw - 40, innerY + 28);

    const barX = px + 40;
    const barW = pw - 80;
    ctx.fillStyle = 'rgba(47, 74, 60, 0.12)';
    ctx.beginPath();
    ctx.roundRect(barX, innerY + 44, barW, 14, 7);
    ctx.fill();
    ctx.fillStyle = scoreNum < 50 ? '#94322B' : scoreNum < 72 ? '#9E581E' : '#2F4A3C';
    ctx.beginPath();
    ctx.roundRect(barX, innerY + 44, Math.max(20, (barW * Math.min(100, Math.max(0, scoreNum))) / 100), 14, 7);
    ctx.fill();

    ctx.textAlign = 'left';
    ctx.fillStyle = '#4A514C';
    ctx.font = `500 21px ${FONT_SANS}`;
    ctx.fillText(scoreLabel, barX, innerY + 88);
    innerY += 124;
  }

  const drawRoutineBlock = (blockY, label, tint, accent, steps, fallback) => {
    ctx.fillStyle = tint;
    ctx.beginPath();
    ctx.roundRect(px + 24, blockY, pw - 48, blockH, 22);
    ctx.fill();
    ctx.strokeStyle = 'rgba(47, 74, 60, 0.10)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.textAlign = 'left';
    ctx.fillStyle = accent;
    ctx.font = `700 20px ${FONT_SANS}`;
    drawTrackedTextLeft(ctx, label, px + 54, blockY + 46, 2.2);

    const items = (steps.length ? steps : fallback).slice(0, 4);
    const stepGap = isStory ? 54 : 44;
    items.forEach((line, idx) => {
      const sy = blockY + 96 + idx * stepGap;
      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.arc(px + 70, sy - 9, 15, 0, Math.PI * 2);
      ctx.fill();
      ctx.textAlign = 'center';
      ctx.fillStyle = '#FDFBF7';
      ctx.font = `700 17px ${FONT_SANS}`;
      ctx.fillText(String(idx + 1), px + 70, sy - 3);
      ctx.textAlign = 'left';
      ctx.fillStyle = '#1C1F1D';
      ctx.font = `500 27px ${FONT_SANS}`;
      const maxTextW = pw - 170;
      let clean = String(line || '');
      while (ctx.measureText(clean).width > maxTextW && clean.length > 4) {
        clean = `${clean.slice(0, -2).trim()}…`;
      }
      ctx.fillText(clean, px + 100, sy);
    });
  };

  drawRoutineBlock(
    innerY,
    '☀  MATIN',
    'rgba(251, 245, 234, 0.88)',
    '#8A4B16',
    morningLines,
    ['Nettoyant doux & crème', 'Protection solaire SPF 50+']
  );

  drawRoutineBlock(
    innerY + blockH + 22,
    '☾  SOIR',
    'rgba(238, 243, 239, 0.90)',
    '#2F4A3C',
    eveningLines,
    ['Nettoyant doux', 'Crème hydratante céramides']
  );

  drawFooterSignature(ctx, w, h, 'Vérifie gratuitement tes actifs sur');
}

function initShareCardDialog() {
  const openBtn = document.getElementById('open-share-card-btn');
  const dialog = document.getElementById('share-card-dialog');
  const dlBtn = document.getElementById('download-card-btn');
  const copyBtn = document.getElementById('copy-routine-link-btn');
  if (!dialog) return;

  // Pré-charger les fonds éditoriaux discrètement
  if (typeof window !== 'undefined') {
    let preload = '/assets/pin-bg-routine.jpg';
    if (pageData.page === 'dupe-detail') {
      preload = '/assets/pin-bg-dupe.jpg';
    } else if (
      pageData.page === 'pair' &&
      (pageData.pair?.status === 'eviter' || pageData.pair?.status === 'espacer')
    ) {
      preload = '/assets/pin-bg-caution.jpg';
    }
    loadPinImage(preload).catch(() => {});
  }

  openBtn?.addEventListener('click', () => {
    dialog.showModal();
    drawShareCard().catch(() => {});
  });

  dialog.querySelectorAll('[data-card-format]').forEach((btn) => {
    btn.addEventListener('click', () => {
      currentCardFormat = btn.getAttribute('data-card-format') || 'pinterest';
      dialog.querySelectorAll('[data-card-format]').forEach((b) => b.classList.remove('is-active'));
      btn.classList.add('is-active');
      drawShareCard().catch(() => {});
    });
  });

  dialog.querySelectorAll('[data-card-style]').forEach((btn) => {
    btn.addEventListener('click', () => {
      currentCardStyle = btn.getAttribute('data-card-style') || 'editorial';
      dialog.querySelectorAll('[data-card-style]').forEach((b) => b.classList.remove('is-active'));
      btn.classList.add('is-active');
      drawShareCard().catch(() => {});
    });
  });

  dlBtn?.addEventListener('click', () => {
    const canvas = document.getElementById('share-card-canvas');
    if (!canvas) return;
    const link = document.createElement('a');
    if (pageData.page === 'dupe-detail' && pageData.dupe) {
      link.download = `formule-claire-dupe-${pageData.dupe.slug}-${currentCardFormat}.png`;
    } else if (pageData.page === 'pair' && pageData.pair?.pairSlug) {
      link.download = `formule-claire-${pageData.pair.pairSlug}-${currentCardFormat}.png`;
    } else {
      link.download = `formule-claire-${currentCardFormat}.png`;
    }
    link.href = canvas.toDataURL('image/png');
    link.click();
    showToast('Fiche PNG téléchargée.');
  });

  copyBtn?.addEventListener('click', async () => {
    let url = window.location.href;
    if (pageData.page === 'home' && selectedSlugs.length) {
      url = `${window.location.origin}/?actifs=${encodeURIComponent(selectedSlugs.join(','))}`;
    }
    try {
      await navigator.clipboard.writeText(url);
      showToast('Lien copié.');
    } catch {
      showToast('Copie le lien depuis la barre d’adresse.');
    }
  });
}

// --- FILTRES & VOTES COMMUNAUTAIRES DUPES ---

function initDupesInteractions() {
  const filterBtns = document.querySelectorAll('[data-dupe-filter]');
  const traitBtns = document.querySelectorAll('[data-dupe-trait]');
  const dupeCards = document.querySelectorAll('#dupes-list .dupe-card');
  const dupesSearch = document.getElementById('dupes-search-input');
  const dupesEmpty = document.getElementById('dupes-empty');
  let activeCat = 'Toutes';
  const activeTraits = new Set();

  function applyDupesFilter() {
    if (!dupeCards.length) return;
    const q = (dupesSearch?.value || '').trim().toLowerCase();
    let visibleCount = 0;
    dupeCards.forEach((card) => {
      const cardGroup = card.getAttribute('data-group') || card.getAttribute('data-category');
      const catOk = activeCat === 'Toutes' || cardGroup === activeCat;
      const haystack = `${card.textContent || ''} ${card.getAttribute('data-active') || ''}`.toLowerCase();
      const queryOk = !q || haystack.includes(q);
      let traitsOk = true;
      if (activeTraits.has('gentle') && card.getAttribute('data-gentle') !== '1') traitsOk = false;
      if (activeTraits.has('fragranceFree') && card.getAttribute('data-fragrance-free') !== '1') traitsOk = false;
      if (activeTraits.has('under15') && card.getAttribute('data-under15') !== '1') traitsOk = false;
      const show = catOk && queryOk && traitsOk;
      card.hidden = !show;
      if (show) visibleCount += 1;
    });
    if (dupesEmpty) dupesEmpty.hidden = visibleCount > 0;
    if (q.length >= 2) scheduleSearchTelemetry(q, 'dupes', visibleCount > 0);
  }

  filterBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      activeCat = btn.getAttribute('data-dupe-filter') || 'Toutes';
      filterBtns.forEach((b) => b.classList.remove('is-active'));
      btn.classList.add('is-active');
      applyDupesFilter();
    });
  });

  traitBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const trait = btn.getAttribute('data-dupe-trait');
      if (!trait) return;
      if (activeTraits.has(trait)) {
        activeTraits.delete(trait);
        btn.classList.remove('is-active');
        btn.setAttribute('aria-pressed', 'false');
      } else {
        activeTraits.add(trait);
        btn.classList.add('is-active');
        btn.setAttribute('aria-pressed', 'true');
      }
      applyDupesFilter();
    });
  });

  dupesSearch?.addEventListener('input', applyDupesFilter);

  document.querySelectorAll('[data-vote-btn]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const slug = btn.getAttribute('data-slug');
      const verdict = btn.getAttribute('data-verdict');
      const user = await ensureSignedIn();
      if (!user) return;
      try {
        const token = await user.getIdToken();
        const res = await fetch(`/api/dupes/${encodeURIComponent(slug)}/vote`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ verdict }),
        });
        const data = await res.json();
        if (!res.ok) {
          showToast(data.error || 'Vote refusé.');
          return;
        }
        const card = document.querySelector(`.dupe-card[data-dupe-slug="${CSS.escape(slug)}"]`);
        if (card) {
          const agreeBtn = card.querySelector('[data-verdict="agree"]');
          const disagreeBtn = card.querySelector('[data-verdict="disagree"]');
          if (agreeBtn) {
            agreeBtn.textContent = `Vrai dupe (${data.agreeCount})`;
            agreeBtn.classList.toggle('is-voted', data.verdict === 'agree');
            agreeBtn.setAttribute('aria-pressed', data.verdict === 'agree' ? 'true' : 'false');
          }
          if (disagreeBtn) {
            disagreeBtn.textContent = `Bof (${data.disagreeCount})`;
            disagreeBtn.classList.toggle('is-voted', data.verdict === 'disagree');
            disagreeBtn.setAttribute('aria-pressed', data.verdict === 'disagree' ? 'true' : 'false');
          }
          const summary = card.querySelector(`[data-vote-summary="${CSS.escape(slug)}"]`);
          const total = (data.agreeCount || 0) + (data.disagreeCount || 0);
          const pct = total > 0 ? Math.round(((data.agreeCount || 0) / total) * 100) : 100;
          if (summary) {
            const prefix = summary.textContent.split('·')[0].trim();
            summary.textContent = `${prefix} · ${pct}% d’accord (${total})`;
          }
        }
        showToast('Merci pour ton avis.');
      } catch {
        showToast('Erreur réseau lors du vote.');
      }
    });
  });
}

function initActifsInteractions() {
  const searchInput = document.getElementById('actifs-search-input');
  const familyBtns = document.querySelectorAll('[data-actifs-family]');
  const cards = document.querySelectorAll('[data-active-card]');
  const secTrends = document.getElementById('actifs-section-trends');
  const secClassics = document.getElementById('actifs-section-classics');
  const emptyEl = document.getElementById('actifs-empty');
  if (!cards.length) return;

  let activeFam = 'Tous';

  function applyActifsFilter() {
    const q = (searchInput?.value || '').trim().toLowerCase();
    let trendsVisible = 0;
    let classicsVisible = 0;

    cards.forEach((card) => {
      const fam = card.getAttribute('data-family') || '';
      const isTrend = card.getAttribute('data-trend') === '1';
      const famOk =
        activeFam === 'Tous' ||
        (activeFam === 'Nouveautés' ? isTrend : fam === activeFam);
      const haystack = `${card.getAttribute('data-name') || ''} ${card.getAttribute('data-inci') || ''} ${card.textContent || ''}`.toLowerCase();
      const queryOk = !q || haystack.includes(q);
      const show = famOk && queryOk;
      card.hidden = !show;
      if (show) {
        if (isTrend) trendsVisible += 1;
        else classicsVisible += 1;
      }
    });

    if (secTrends) secTrends.hidden = trendsVisible === 0;
    if (secClassics) secClassics.hidden = classicsVisible === 0;
    if (emptyEl) emptyEl.hidden = trendsVisible + classicsVisible > 0;
    if (q.length >= 2) scheduleSearchTelemetry(q, 'actifs', trendsVisible + classicsVisible > 0);
  }

  familyBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      activeFam = btn.getAttribute('data-actifs-family') || 'Tous';
      familyBtns.forEach((b) => b.classList.remove('is-active'));
      btn.classList.add('is-active');
      applyActifsFilter();
    });
  });

  searchInput?.addEventListener('input', applyActifsFilter);
}

async function hydrateUserVotes(user) {
  const voteButtons = document.querySelectorAll('[data-vote-btn]');
  if (!voteButtons.length || !user) return;
  try {
    const q = query(collection(db, 'dupeVotes'), where('ownerId', '==', user.uid));
    const snap = await getDocs(q);
    snap.forEach((docSnap) => {
      const v = docSnap.data();
      const card = document.querySelector(`.dupe-card[data-dupe-slug="${CSS.escape(v.dupeId)}"]`);
      if (!card) return;
      card.querySelectorAll('[data-vote-btn]').forEach((b) => {
        const match = b.getAttribute('data-verdict') === v.verdict;
        b.classList.toggle('is-voted', match);
        b.setAttribute('aria-pressed', match ? 'true' : 'false');
      });
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'dupeVotes');
  }
}

// --- PAGE MA TROUSSE ---

async function loadTrousse(user) {
  const signedOut = document.getElementById('trousse-signed-out');
  const signedIn = document.getElementById('trousse-signed-in');
  const listEl = document.getElementById('trousse-list');
  const emptyEl = document.getElementById('trousse-empty');
  if (!signedOut || !signedIn || !listEl) return;

  if (!user) {
    signedOut.hidden = false;
    signedIn.hidden = true;
    listEl.innerHTML = '';
    return;
  }

  signedOut.hidden = true;
  signedIn.hidden = false;

  const activeMap = new Map((pageData.actives || []).map((a) => [a.slug, a]));
  try {
    const q = query(collection(db, 'routines'), where('ownerId', '==', user.uid));
    const snap = await getDocs(q);
    if (snap.empty) {
      listEl.innerHTML = '';
      if (emptyEl) emptyEl.hidden = false;
      return;
    }
    if (emptyEl) emptyEl.hidden = true;

    const rows = [];
    snap.forEach((d) => rows.push({ id: d.id, ...d.data() }));
    listEl.innerHTML = rows
      .map((r) => {
        const slugs = Array.isArray(r.activeSlugs) ? r.activeSlugs : [];
        const names = slugs.map((s) => activeMap.get(s)?.name || s).join(', ');
        return `<article class="surface">
          <div class="dupe-top">
            <span class="card-kicker">Score barrière</span>
            <span class="saving-badge">${escapeText(r.barrierScore)}/100</span>
          </div>
          <h3 style="margin-top:8px">${escapeText(r.name)}</h3>
          <p class="pair-result-body">${escapeText(names)}</p>
          <p class="pair-result-body" style="margin-top:4px"><em>${escapeText(r.notes || '')}</em></p>
          <div class="btn-row">
            <a href="/?actifs=${encodeURIComponent(slugs.join(','))}" class="btn-primary">Ouvrir</a>
            <button type="button" class="btn-danger" data-delete-routine="${escapeText(r.id)}">Supprimer</button>
          </div>
        </article>`;
      })
      .join('');

    listEl.querySelectorAll('[data-delete-routine]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const id = btn.getAttribute('data-delete-routine');
        try {
          await deleteDoc(doc(db, 'routines', id));
          showToast('Routine supprimée.');
          await loadTrousse(user);
        } catch (err) {
          showToast('Suppression impossible.');
          handleFirestoreError(err, OperationType.DELETE, `routines/${id}`);
        }
      });
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'routines');
  }
}

document.getElementById('trousse-signin-btn')?.addEventListener('click', ensureSignedIn);
document.getElementById('trousse-signout-btn')?.addEventListener('click', async () => {
  await signOut(auth);
  showToast('Tu es déconnecté·e.');
});

// --- PANNEAU ADMIN MOBILE ---

async function loadAdmin(user) {
  const gate = document.getElementById('admin-gate');
  const gateErr = document.getElementById('admin-gate-error');
  const panel = document.getElementById('admin-panel');
  if (!gate || !panel) return;

  if (!user) {
    gate.hidden = false;
    panel.hidden = true;
    if (gateErr) gateErr.hidden = true;
    return;
  }

  if (user.email !== ADMIN_EMAIL || !user.emailVerified) {
    gate.hidden = false;
    panel.hidden = true;
    if (gateErr) {
      gateErr.textContent = 'Ce compte Google n’est pas autorisé à accéder à l’espace éditeur.';
      gateErr.hidden = false;
    }
    return;
  }

  try {
    const token = await user.getIdToken();
    const res = await fetch('/api/admin/overview', {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!res.ok) {
      throw new Error('Refusé');
    }
    const data = await res.json();
    gate.hidden = true;
    panel.hidden = false;

    const seoForm = document.getElementById('admin-seo-form');
    const seoStatus = document.getElementById('seo-gsc-status');
    const pinStatus = document.getElementById('seo-pinterest-status');
    const gscToken = data.seo?.googleSiteVerification || '';
    const pinToken = data.seo?.pinterestDomainVerify || '';
    if (seoForm) {
      seoForm.googleSiteVerification.value = gscToken;
      if (seoForm.pinterestDomainVerify) seoForm.pinterestDomainVerify.value = pinToken;
    }
    if (seoStatus) {
      seoStatus.textContent = gscToken ? 'Google actif' : 'Google inactif';
      seoStatus.classList.toggle('is-active', Boolean(gscToken));
    }
    if (pinStatus) {
      pinStatus.textContent = pinToken ? 'Pinterest actif' : 'Pinterest inactif';
      pinStatus.classList.toggle('is-active', Boolean(pinToken));
    }

    const zeroEl = document.getElementById('admin-zero-searches');
    const topSearchEl = document.getElementById('admin-top-searches');
    const topPagesEl = document.getElementById('admin-top-pages');
    const zeroRows = data.searchStats?.zeroResultSearches || [];
    const topRows = data.searchStats?.topSearches || [];
    const pageRows = data.topPages || [];

    if (zeroEl) {
      zeroEl.innerHTML = zeroRows.length
        ? `<ul class="insight-list">${zeroRows
            .map(
              (r) =>
                `<li class="insight-row"><span class="insight-term"><strong>${escapeText(r.term)}</strong> <small style="color:#5b635e">(${escapeText(r.source)})</small></span><span class="insight-pill-miss mono">${r.count}×</span></li>`
            )
            .join('')}</ul>`
        : '<p class="insight-empty">Aucune recherche manquante enregistrée pour le moment.</p>';
    }

    if (topSearchEl) {
      topSearchEl.innerHTML = topRows.length
        ? `<ul class="insight-list">${topRows
            .map(
              (r) =>
                `<li class="insight-row"><span class="insight-term">${escapeText(r.term)} <small style="color:#5b635e">(${escapeText(r.source)})</small></span><span class="mono">${r.count}×</span></li>`
            )
            .join('')}</ul>`
        : '<p class="insight-empty">Aucune recherche enregistrée pour le moment.</p>';
    }

    if (topPagesEl) {
      topPagesEl.innerHTML = pageRows.length
        ? `<ul class="insight-list">${pageRows
            .map(
              (p) =>
                `<li class="insight-row"><a class="insight-term" href="${escapeText(p.path)}">${escapeText(p.path)}</a><span class="mono">${p.count} vue${p.count > 1 ? 's' : ''}</span></li>`
            )
            .join('')}</ul>`
        : '<p class="insight-empty">Les vues apparaîtront au fil des visites.</p>';
    }

    const affForm = document.getElementById('admin-affiliate-form');
    if (affForm && data.affiliate) {
      affForm.amazonTag.value = data.affiliate.amazonTag || '';
      affForm.awinPublisherId.value = data.affiliate.awinPublisherId || '';
      affForm.sephoraMerchantId.value = data.affiliate.sephoraMerchantId || '6964';
      affForm.nocibeMerchantId.value = data.affiliate.nocibeMerchantId || '';
      affForm.disclosureNote.value = data.affiliate.disclosureNote || '';
    }

    const amzLinksEl = document.getElementById('admin-amazon-links');
    if (amzLinksEl) {
      const sortedDupes = [...(data.dupes || [])].sort((a, b) => (b.clickCount || 0) - (a.clickCount || 0));
      amzLinksEl.innerHTML = sortedDupes
        .map((d) => {
          const curUrl = String(d.amazonUrl || '');
          const isDirect = /\/dp\/[a-z0-9]{10}(?:[/?]|$)/i.test(curUrl);
          return `<div class="admin-link-card" data-link-card="${escapeText(d.slug)}">
            <div class="admin-link-head">
              <span class="admin-link-title"><strong>${escapeText(d.dupeBrand)}</strong> ${escapeText(d.dupeName)}</span>
              <span class="admin-link-badge${isDirect ? ' is-direct' : ''}" data-link-badge>${isDirect ? 'Direct /dp' : 'Recherche /s?'}</span>
            </div>
            <form class="admin-link-form" data-admin-link-form="${escapeText(d.slug)}">
              <input type="text" name="amazonUrl" value="${escapeText(curUrl)}" placeholder="Coller ASIN (B0…) ou URL produit Amazon.fr" aria-label="Lien Amazon ou ASIN pour ${escapeText(d.dupeBrand)} ${escapeText(d.dupeName)}">
              <button type="submit" class="btn-primary">OK</button>
            </form>
          </div>`;
        })
        .join('');

      amzLinksEl.querySelectorAll('[data-admin-link-form]').forEach((form) => {
        form.addEventListener('submit', async (ev) => {
          ev.preventDefault();
          const slug = form.getAttribute('data-admin-link-form');
          const input = form.amazonUrl;
          const btn = form.querySelector('button[type="submit"]');
          if (!slug || !input) return;
          if (btn) btn.disabled = true;
          try {
            const tok = await user.getIdToken();
            const patchRes = await fetch(`/api/admin/dupes/${encodeURIComponent(slug)}/links`, {
              method: 'PATCH',
              headers: {
                'Content-Type': 'application/json',
                Authorization: `Bearer ${tok}`,
              },
              body: JSON.stringify({ amazonUrl: input.value.trim() }),
            });
            const patchData = await patchRes.json().catch(() => ({}));
            if (patchRes.ok && patchData.dupe) {
              const savedUrl = patchData.dupe.amazonUrl || '';
              input.value = savedUrl;
              const isDirect = /\/dp\/[a-z0-9]{10}(?:[/?]|$)/i.test(savedUrl);
              const badge = form.closest('[data-link-card]')?.querySelector('[data-link-badge]');
              if (badge) {
                badge.textContent = isDirect ? 'Direct /dp' : 'Recherche /s?';
                badge.classList.toggle('is-direct', isDirect);
              }
              showToast(isDirect ? 'Lien direct Amazon /dp/ activé.' : 'Lien Amazon mis à jour.');
            } else {
              showToast(patchData.error || 'Mise à jour impossible.');
            }
          } catch {
            showToast('Erreur réseau lors de la mise à jour.');
          } finally {
            if (btn) btn.disabled = false;
          }
        });
      });
    }

    const tbody = document.getElementById('admin-dupes-tbody');
    if (tbody) {
      tbody.innerHTML = (data.dupes || [])
        .map(
          (d) => `<tr>
            <td><strong>${escapeText(d.dupeBrand)}</strong> ${escapeText(d.dupeName)}<br><small style="color:#5b635e">vs ${escapeText(d.originalBrand)}</small></td>
            <td class="mono">${d.clickCount || 0}</td>
            <td class="mono">${d.agreeCount || 0} / ${d.disagreeCount || 0}</td>
            <td><button type="button" class="btn-danger" data-admin-del="${escapeText(d.slug)}">Suppr.</button></td>
          </tr>`
        )
        .join('');

      tbody.querySelectorAll('[data-admin-del]').forEach((btn) => {
        btn.addEventListener('click', async () => {
          const slug = btn.getAttribute('data-admin-del');
          const tok = await user.getIdToken();
          const delRes = await fetch(`/api/admin/dupes/${encodeURIComponent(slug)}`, {
            method: 'DELETE',
            headers: { Authorization: `Bearer ${tok}` },
          });
          if (delRes.ok) {
            showToast('Dupe supprimé.');
            loadAdmin(user);
          }
        });
      });
    }
  } catch {
    if (gateErr) {
      gateErr.textContent = 'Impossible de charger les données éditeur.';
      gateErr.hidden = false;
    }
  }
}

document.getElementById('admin-signin-btn')?.addEventListener('click', ensureSignedIn);

document.getElementById('admin-seo-form')?.addEventListener('submit', async (e) => {
  e.preventDefault();
  const user = auth.currentUser;
  if (!user) return;
  const form = e.currentTarget;
  const token = await user.getIdToken();
  const res = await fetch('/api/admin/seo', {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify({
      googleSiteVerification: form.googleSiteVerification.value,
      pinterestDomainVerify: form.pinterestDomainVerify ? form.pinterestDomainVerify.value : '',
    }),
  });
  const data = await res.json().catch(() => ({}));
  if (res.ok && data.seo) {
    const cleanGsc = data.seo.googleSiteVerification || '';
    const cleanPin = data.seo.pinterestDomainVerify || '';
    form.googleSiteVerification.value = cleanGsc;
    if (form.pinterestDomainVerify) form.pinterestDomainVerify.value = cleanPin;
    const seoStatus = document.getElementById('seo-gsc-status');
    const pinStatus = document.getElementById('seo-pinterest-status');
    if (seoStatus) {
      seoStatus.textContent = cleanGsc ? 'Google actif' : 'Google inactif';
      seoStatus.classList.toggle('is-active', Boolean(cleanGsc));
    }
    if (pinStatus) {
      pinStatus.textContent = cleanPin ? 'Pinterest actif' : 'Pinterest inactif';
      pinStatus.classList.toggle('is-active', Boolean(cleanPin));
    }
    showToast('Balises SEO enregistrées.');
  } else {
    showToast(data.error || 'Enregistrement impossible.');
  }
});

document.getElementById('admin-affiliate-form')?.addEventListener('submit', async (e) => {
  e.preventDefault();
  const user = auth.currentUser;
  if (!user) return;
  const form = e.currentTarget;
  const payload = {
    amazonTag: form.amazonTag.value,
    awinPublisherId: form.awinPublisherId.value,
    sephoraMerchantId: form.sephoraMerchantId.value,
    nocibeMerchantId: form.nocibeMerchantId.value,
    disclosureNote: form.disclosureNote.value,
  };
  const token = await user.getIdToken();
  const res = await fetch('/api/admin/affiliate', {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify(payload),
  });
  showToast(res.ok ? 'Configuration d’affiliation enregistrée.' : 'Erreur lors de l’enregistrement.');
});

document.getElementById('admin-dupe-form')?.addEventListener('submit', async (e) => {
  e.preventDefault();
  const user = auth.currentUser;
  if (!user) return;
  const form = e.currentTarget;
  const payload = Object.fromEntries(new FormData(form).entries());
  payload.originalPrice = Number(payload.originalPrice);
  payload.originalVolumeMl = Number(payload.originalVolumeMl);
  payload.dupePrice = Number(payload.dupePrice);
  payload.dupeVolumeMl = Number(payload.dupeVolumeMl);
  payload.similarityScore = Number(payload.similarityScore);
  const token = await user.getIdToken();
  const res = await fetch('/api/admin/dupes', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify(payload),
  });
  if (res.ok) {
    showToast('Dupe publié.');
    form.reset();
    loadAdmin(user);
  } else {
    const err = await res.json().catch(() => ({}));
    showToast(err.error || 'Publication impossible.');
  }
});

function sendDupeRequest(rawTerm, triggerEl) {
  const term = String(rawTerm || '').trim().slice(0, 48);
  if (term.length < 2) {
    showToast('Indique au moins 2 caractères.');
    return;
  }
  if (triggerEl) triggerEl.disabled = true;
  fetch('/api/telemetry/search', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ term, source: 'request', matched: false }),
    keepalive: true,
  })
    .then(() => {
      showToast(`Merci ! On a bien noté « ${term} ».`);
    })
    .catch(() => {
      showToast('Impossible d’envoyer la demande pour le moment.');
    })
    .finally(() => {
      if (triggerEl) triggerEl.disabled = false;
    });
}

function initRequestDupeHandlers() {
  document.querySelectorAll('[data-request-missing-term]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const kind = btn.getAttribute('data-request-missing-term');
      const inputId = kind === 'actifs' ? 'actifs-search-input' : 'dupes-search-input';
      const input = document.getElementById(inputId);
      const term = input?.value?.trim() || '';
      sendDupeRequest(term, btn);
    });
  });

  document.querySelectorAll('[data-request-dupe-form]').forEach((form) => {
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const input = form.querySelector('input[name="term"]');
      const btn = form.querySelector('button[type="submit"]');
      const term = input?.value?.trim() || '';
      if (term.length < 2) {
        showToast('Indique au moins 2 caractères.');
        return;
      }
      sendDupeRequest(term, btn);
      if (input) input.value = '';
    });
  });
}

// --- BOOTSTRAP ---

initChecker();
initShareCardDialog();
initDupesInteractions();
initActifsInteractions();
initRequestDupeHandlers();

onAuthStateChanged(auth, (user) => {
  if (authHeaderBtn) {
    if (user) {
      authHeaderBtn.textContent = user.displayName ? user.displayName.split(' ')[0] : 'Ma Trousse';
      authHeaderBtn.classList.add('is-signed-in');
    } else {
      authHeaderBtn.textContent = 'Connexion';
      authHeaderBtn.classList.remove('is-signed-in');
    }
  }
  if (user) {
    hydrateUserVotes(user).catch(() => {});
  }
  if (pageData.page === 'trousse') {
    loadTrousse(user).catch(() => {});
  }
  if (pageData.page === 'admin') {
    loadAdmin(user).catch(() => {});
  }
});

// Re-export utilitaire au cas où
window.__fcPairSlug = makePairSlug;
