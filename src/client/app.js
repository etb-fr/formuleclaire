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
          ? 'Ce domaine doit être autorisé ou ouvert dans le navigateur principal. Patientez quelques instants puis rechargez la page.'
          : 'La fenêtre de connexion a été bloquée ou fermée. Utilisez le bouton ci-dessous pour ouvrir la page dans votre navigateur.'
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
  let resultsVisible = false;

  function syncMobileVerdictBar() {
    if (!mobileBar) return;
    mobileBar.classList.toggle('is-hidden', resultsVisible || selectedSlugs.length === 0);
  }

  if (checkerResults && mobileBar && 'IntersectionObserver' in window) {
    const observer = new IntersectionObserver(
      (entries) => {
        resultsVisible = entries.some((entry) => entry.isIntersecting);
        syncMobileVerdictBar();
      },
      { threshold: 0.12 }
    );
    observer.observe(checkerResults);
  }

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
        trayEl.innerHTML = '<span class="selected-tray-empty">Sélectionnez au moins 2 actifs ou recherchez un produit ci-dessus.</span>';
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

    // Pairs
    const pairsEl = document.getElementById('pair-results');
    if (pairsEl) {
      if (!currentEval.pairs.length) {
        pairsEl.innerHTML = '<li class="pair-result-card"><p class="pair-result-body">Ajoutez un deuxième actif pour voir la compatibilité détaillée.</p></li>';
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
            <span class="dupe-price is-original">${formatEurClient(d.originalPrice)}</span>
            <span class="dupe-unit">${formatEurClient(dupe10)}/10ml</span>
          </div>
          <div class="verdict-dupe-actions">
            ${merchantKey ? `<a href="/go/${slug}/${merchantKey}" rel="sponsored nofollow noopener" target="_blank" class="btn-primary btn-compact">Voir sur ${merchantName}</a>` : ''}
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
        } else if (fam === 'Tendances 2027') {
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

  // Search (actives + viral products)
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

    const items = [];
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
      suggestionsEl.innerHTML = '<li style="padding:10px 12px;color:#757c77;font-size:0.86rem">Aucun résultat trouvé.</li>';
    } else {
      suggestionsEl.innerHTML = items.join('');
    }
    suggestionsEl.hidden = false;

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
      showToast('Sélectionnez au moins un actif avant de sauvegarder.');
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

// --- GÉNÉRATEUR DE FICHE PINTEREST / STORY (CANVAS PNG) ---

let currentCardFormat = 'pinterest';

function wrapCanvasText(ctx, text, x, y, maxWidth, lineHeight) {
  const words = String(text || '').split(' ');
  let line = '';
  let cy = y;
  for (let i = 0; i < words.length; i += 1) {
    const testLine = line + words[i] + ' ';
    if (ctx.measureText(testLine).width > maxWidth && i > 0) {
      ctx.fillText(line.trim(), x, cy);
      line = `${words[i]} `;
      cy += lineHeight;
    } else {
      line = testLine;
    }
  }
  ctx.fillText(line.trim(), x, cy);
  return cy + lineHeight;
}

function drawShareCard() {
  const canvas = document.getElementById('share-card-canvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const w = currentCardFormat === 'story' ? 1080 : 1000;
  const h = currentCardFormat === 'story' ? 1920 : 1500;
  canvas.width = w;
  canvas.height = h;

  // Fond apothicaire lin
  ctx.fillStyle = '#F7F4EE';
  ctx.fillRect(0, 0, w, h);

  // Bordure fine
  ctx.strokeStyle = 'rgba(47, 74, 60, 0.24)';
  ctx.lineWidth = 4;
  ctx.strokeRect(48, 48, w - 96, h - 96);

  // Sceau FC
  ctx.fillStyle = '#2F4A3C';
  ctx.beginPath();
  ctx.arc(w / 2, 138, 42, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#FDFBF7';
  ctx.font = '600 32px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('FC', w / 2, 150);

  ctx.fillStyle = '#2F4A3C';
  ctx.font = '600 22px system-ui, sans-serif';
  ctx.fillText(
    pageData.page === 'dupe-detail' ? 'FORMULE CLAIRE · DUPE VÉRIFIÉ' : 'FORMULE CLAIRE · MÉMO SKINCARE',
    w / 2,
    224
  );

  // Branche dédiée : fiche visuelle comparative de dupe (Pinterest 2:3 / Story 9:16)
  if (pageData.page === 'dupe-detail' && pageData.dupe) {
    const d = pageData.dupe;
    const orig10 = dupePricePer10ml(d.originalPrice, d.originalVolumeMl);
    const dupe10 = dupePricePer10ml(d.dupePrice, d.dupeVolumeMl);
    const savingsPct = orig10 > 0 ? Math.max(0, Math.round(((orig10 - dupe10) / orig10) * 100)) : 0;
    const totalVotes = (d.agreeCount || 0) + (d.disagreeCount || 0);
    const agreePct = totalVotes > 0 ? Math.round(((d.agreeCount || 0) / totalVotes) * 100) : 100;
    const isStory = currentCardFormat === 'story';
    const boxX = 88;
    const boxW = w - 176;

    ctx.fillStyle = '#1C1F1D';
    ctx.font = '500 58px Georgia, serif';
    let y = wrapCanvasText(ctx, `Dupe ${d.originalBrand}`, w / 2, isStory ? 340 : 320, w - 160, 68);

    ctx.fillStyle = '#565D58';
    ctx.font = '500 26px system-ui, sans-serif';
    ctx.fillText(`${d.category} · ${d.activeName || ''}`, w / 2, y + 6);
    y += 52;

    // Badge économie + similitude
    const topBadge = `-${savingsPct}% au 10 ml  ·  Similitude ${d.similarityScore}%`;
    ctx.font = '700 26px system-ui, sans-serif';
    const topPillW = Math.min(w - 160, ctx.measureText(topBadge).width + 72);
    ctx.fillStyle = '#2F4A3C';
    ctx.beginPath();
    ctx.roundRect((w - topPillW) / 2, y, topPillW, 60, 30);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText(topBadge, w / 2, y + 39);
    y += isStory ? 116 : 96;

    // Carte 1 : Soin culte
    const cardH = isStory ? 290 : 250;
    ctx.textAlign = 'left';
    ctx.fillStyle = '#FDFBF7';
    ctx.beginPath();
    ctx.roundRect(boxX, y, boxW, cardH, 26);
    ctx.fill();
    ctx.strokeStyle = 'rgba(28, 31, 29, 0.14)';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = '#757C77';
    ctx.font = '700 20px system-ui, sans-serif';
    ctx.fillText('SOIN CULTE', boxX + 36, y + 48);
    ctx.fillStyle = '#565D58';
    ctx.font = '600 24px system-ui, sans-serif';
    ctx.fillText(d.originalBrand.toUpperCase(), boxX + 36, y + 86);
    ctx.fillStyle = '#1C1F1D';
    ctx.font = '600 32px system-ui, sans-serif';
    wrapCanvasText(ctx, d.originalName, boxX + 36, y + 130, boxW - 260, 38);

    ctx.textAlign = 'right';
    ctx.fillStyle = '#757C77';
    ctx.font = '500 38px monospace';
    ctx.fillText(formatEurClient(d.originalPrice), boxX + boxW - 36, y + 114);
    ctx.font = '400 21px monospace';
    ctx.fillText(`${formatEurClient(orig10)}/10ml`, boxX + boxW - 36, y + 150);
    ctx.fillText(`${d.originalVolumeMl} ml`, boxX + boxW - 36, y + 180);

    y += cardH;

    // Connecteur central
    ctx.textAlign = 'center';
    const connText = '↓  ALTERNATIVE ACCESSIBLE';
    ctx.font = '700 20px system-ui, sans-serif';
    const connW = ctx.measureText(connText).width + 52;
    ctx.fillStyle = '#E3EAE5';
    ctx.beginPath();
    ctx.roundRect((w - connW) / 2, y + 16, connW, 44, 22);
    ctx.fill();
    ctx.fillStyle = '#22362C';
    ctx.fillText(connText, w / 2, y + 45);
    y += 76;

    // Carte 2 : Dupe vérifié
    ctx.textAlign = 'left';
    ctx.fillStyle = '#EEF3EF';
    ctx.beginPath();
    ctx.roundRect(boxX, y, boxW, cardH, 26);
    ctx.fill();
    ctx.strokeStyle = '#2F4A3C';
    ctx.lineWidth = 3;
    ctx.stroke();

    ctx.fillStyle = '#2F4A3C';
    ctx.font = '700 20px system-ui, sans-serif';
    ctx.fillText('DUPE VÉRIFIÉ', boxX + 36, y + 48);
    ctx.fillStyle = '#22362C';
    ctx.font = '600 24px system-ui, sans-serif';
    ctx.fillText(d.dupeBrand.toUpperCase(), boxX + 36, y + 86);
    ctx.fillStyle = '#1C1F1D';
    ctx.font = '700 32px system-ui, sans-serif';
    wrapCanvasText(ctx, d.dupeName, boxX + 36, y + 130, boxW - 260, 38);

    ctx.textAlign = 'right';
    ctx.fillStyle = '#2F4A3C';
    ctx.font = '700 42px monospace';
    ctx.fillText(formatEurClient(d.dupePrice), boxX + boxW - 36, y + 114);
    ctx.fillStyle = '#22362C';
    ctx.font = '500 21px monospace';
    ctx.fillText(`${formatEurClient(dupe10)}/10ml`, boxX + boxW - 36, y + 150);
    ctx.fillText(`${d.dupeVolumeMl} ml`, boxX + boxW - 36, y + 180);

    y += cardH + (isStory ? 66 : 48);

    // Résumé concis
    const rawSummary = String(d.summary || '').trim();
    const shortSummary = rawSummary.length > 170 ? `${rawSummary.slice(0, 167).trim()}…` : rawSummary;
    ctx.textAlign = 'center';
    ctx.fillStyle = '#565D58';
    ctx.font = '400 26px system-ui, sans-serif';
    if (shortSummary) {
      y = wrapCanvasText(ctx, shortSummary, w / 2, y, w - 190, 36);
    }

    // Pill approbation communauté
    const commText = `${agreePct}% d’accord · ${totalVotes} avis communauté`;
    ctx.font = '600 22px system-ui, sans-serif';
    const commW = ctx.measureText(commText).width + 56;
    ctx.fillStyle = '#E3EAE5';
    ctx.beginPath();
    ctx.roundRect((w - commW) / 2, y + 18, commW, 48, 24);
    ctx.fill();
    ctx.fillStyle = '#22362C';
    ctx.fillText(commText, w / 2, y + 49);

    // Pied de carte
    ctx.textAlign = 'center';
    ctx.fillStyle = '#757C77';
    ctx.font = '500 24px system-ui, sans-serif';
    ctx.fillText('Comparez les dupes gratuitement sur', w / 2, h - 135);
    ctx.fillStyle = '#2F4A3C';
    ctx.font = '600 32px Georgia, serif';
    ctx.fillText('formuleclaire.cloud.run', w / 2, h - 92);
    return;
  }

  // Titre & verdict
  let title = 'Ma routine skincare vérifiée';
  let badge = 'Compatible';
  let badgeBg = '#E3EAE5';
  let badgeInk = '#22362C';
  let morningLines = [];
  let eveningLines = [];
  let scoreText = '';

  if (pageData.page === 'pair' && pageData.pair && Array.isArray(pageData.actives)) {
    const [a, b] = pageData.actives;
    title = `${a.name} + ${b.name}`;
    badge = pageData.pair.label;
    if (pageData.pair.status === 'eviter') {
      badgeBg = '#F7E4E2';
      badgeInk = '#94322B';
    } else if (pageData.pair.status === 'espacer') {
      badgeBg = '#F8ECD9';
      badgeInk = '#9E581E';
    } else if (pageData.pair.status === 'synergie') {
      badgeBg = '#2F4A3C';
      badgeInk = '#FFFFFF';
    }
    morningLines = [a.timing === 'matin' || a.timing === 'matin_soir' ? a.name : 'Nettoyant doux + SPF', b.timing === 'matin' ? b.name : 'Crème hydratante'].slice(0, 2);
    eveningLines = [a.timing === 'soir' || a.timing === 'matin_soir' ? a.name : 'Crème céramides', b.timing === 'soir' ? b.name : 'Hydratation douce'].slice(0, 2);
  } else if (currentEval) {
    badge = currentEval.overallMeta.label;
    scoreText = `Indice barrière cutanée : ${currentEval.barrierScore} / 100`;
    if (currentEval.overallStatus === 'eviter') {
      badgeBg = '#F7E4E2';
      badgeInk = '#94322B';
    } else if (currentEval.overallStatus === 'espacer') {
      badgeBg = '#F8ECD9';
      badgeInk = '#9E581E';
    } else if (currentEval.overallStatus === 'synergie') {
      badgeBg = '#2F4A3C';
      badgeInk = '#FFFFFF';
    }
    morningLines = currentEval.morning.map((a) => a.name);
    eveningLines = currentEval.evening.map((a) => a.name);
  }

  ctx.fillStyle = '#1C1F1D';
  ctx.font = '500 58px Georgia, serif';
  let y = wrapCanvasText(ctx, title, w / 2, 330, w - 160, 70);

  // Pill verdict
  const pillW = Math.min(w - 180, ctx.measureText(badge).width * 0.65 + 120);
  ctx.fillStyle = badgeBg;
  ctx.beginPath();
  ctx.roundRect((w - pillW) / 2, y + 10, pillW, 64, 32);
  ctx.fill();
  ctx.fillStyle = badgeInk;
  ctx.font = '700 28px system-ui, sans-serif';
  ctx.fillText(badge, w / 2, y + 51);
  y += 116;

  if (scoreText) {
    ctx.fillStyle = '#565D58';
    ctx.font = '500 28px monospace';
    ctx.fillText(scoreText, w / 2, y);
    y += 66;
  }

  // Bloc Matin
  ctx.textAlign = 'left';
  const boxX = 96;
  const boxW = w - 192;
  ctx.fillStyle = '#FDFBF7';
  ctx.beginPath();
  ctx.roundRect(boxX, y, boxW, 290, 26);
  ctx.fill();
  ctx.strokeStyle = 'rgba(28, 31, 29, 0.1)';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = '#2F4A3C';
  ctx.font = '700 26px system-ui, sans-serif';
  ctx.fillText('☀  ROUTINE MATIN', boxX + 36, y + 54);
  ctx.fillStyle = '#1C1F1D';
  ctx.font = '500 30px system-ui, sans-serif';
  (morningLines.length ? morningLines : ['Nettoyant doux & crème', 'Protection solaire SPF 50+']).slice(0, 4).forEach((line, idx) => {
    ctx.fillText(`${idx + 1}.  ${line}`, boxX + 36, y + 114 + idx * 46);
  });

  y += 330;

  // Bloc Soir
  ctx.fillStyle = '#FDFBF7';
  ctx.beginPath();
  ctx.roundRect(boxX, y, boxW, 290, 26);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#2F4A3C';
  ctx.font = '700 26px system-ui, sans-serif';
  ctx.fillText('☾  ROUTINE SOIR', boxX + 36, y + 54);
  ctx.fillStyle = '#1C1F1D';
  ctx.font = '500 30px system-ui, sans-serif';
  (eveningLines.length ? eveningLines : ['Nettoyant doux', 'Crème hydratante aux céramides']).slice(0, 4).forEach((line, idx) => {
    ctx.fillText(`${idx + 1}.  ${line}`, boxX + 36, y + 114 + idx * 46);
  });

  // Pied de carte
  ctx.textAlign = 'center';
  ctx.fillStyle = '#757C77';
  ctx.font = '500 24px system-ui, sans-serif';
  ctx.fillText('Vérifiez gratuitement vos actifs sur', w / 2, h - 135);
  ctx.fillStyle = '#2F4A3C';
  ctx.font = '600 32px Georgia, serif';
  ctx.fillText('formuleclaire.cloud.run', w / 2, h - 92);
}

function initShareCardDialog() {
  const openBtn = document.getElementById('open-share-card-btn');
  const dialog = document.getElementById('share-card-dialog');
  const dlBtn = document.getElementById('download-card-btn');
  const copyBtn = document.getElementById('copy-routine-link-btn');
  if (!dialog) return;

  openBtn?.addEventListener('click', () => {
    drawShareCard();
    dialog.showModal();
  });

  dialog.querySelectorAll('[data-card-format]').forEach((btn) => {
    btn.addEventListener('click', () => {
      currentCardFormat = btn.getAttribute('data-card-format') || 'pinterest';
      dialog.querySelectorAll('[data-card-format]').forEach((b) => b.classList.remove('is-active'));
      btn.classList.add('is-active');
      drawShareCard();
    });
  });

  dlBtn?.addEventListener('click', () => {
    const canvas = document.getElementById('share-card-canvas');
    if (!canvas) return;
    const link = document.createElement('a');
    link.download =
      pageData.page === 'dupe-detail' && pageData.dupe
        ? `formule-claire-dupe-${pageData.dupe.slug}-${currentCardFormat}.png`
        : `formule-claire-${currentCardFormat}.png`;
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
      showToast('Copiez le lien depuis la barre d’adresse.');
    }
  });
}

// --- FILTRES & VOTES COMMUNAUTAIRES DUPES ---

function initDupesInteractions() {
  const filterBtns = document.querySelectorAll('[data-dupe-filter]');
  const dupeCards = document.querySelectorAll('#dupes-list .dupe-card');
  const dupesSearch = document.getElementById('dupes-search-input');
  const dupesEmpty = document.getElementById('dupes-empty');
  let activeCat = 'Toutes';

  function applyDupesFilter() {
    if (!dupeCards.length) return;
    const q = (dupesSearch?.value || '').trim().toLowerCase();
    let visibleCount = 0;
    dupeCards.forEach((card) => {
      const catOk = activeCat === 'Toutes' || card.getAttribute('data-category') === activeCat;
      const haystack = `${card.textContent || ''} ${card.getAttribute('data-active') || ''}`.toLowerCase();
      const queryOk = !q || haystack.includes(q);
      const show = catOk && queryOk;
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
        showToast('Merci pour votre avis.');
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
        (activeFam === 'Tendances 2027' ? isTrend : fam === activeFam);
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
  showToast('Vous êtes déconnecté.');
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
    const gscToken = data.seo?.googleSiteVerification || '';
    if (seoForm) {
      seoForm.googleSiteVerification.value = gscToken;
    }
    if (seoStatus) {
      seoStatus.textContent = gscToken ? 'Balise active' : 'Non configurée';
      seoStatus.classList.toggle('is-active', Boolean(gscToken));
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
                `<li class="insight-row"><span class="insight-term"><strong>${escapeText(r.term)}</strong> <small style="color:#757c77">(${escapeText(r.source)})</small></span><span class="insight-pill-miss mono">${r.count}×</span></li>`
            )
            .join('')}</ul>`
        : '<p class="insight-empty">Aucune recherche manquante enregistrée pour le moment.</p>';
    }

    if (topSearchEl) {
      topSearchEl.innerHTML = topRows.length
        ? `<ul class="insight-list">${topRows
            .map(
              (r) =>
                `<li class="insight-row"><span class="insight-term">${escapeText(r.term)} <small style="color:#757c77">(${escapeText(r.source)})</small></span><span class="mono">${r.count}×</span></li>`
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

    const tbody = document.getElementById('admin-dupes-tbody');
    if (tbody) {
      tbody.innerHTML = (data.dupes || [])
        .map(
          (d) => `<tr>
            <td><strong>${escapeText(d.dupeBrand)}</strong> ${escapeText(d.dupeName)}<br><small style="color:#757c77">vs ${escapeText(d.originalBrand)}</small></td>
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
    body: JSON.stringify({ googleSiteVerification: form.googleSiteVerification.value }),
  });
  const data = await res.json().catch(() => ({}));
  if (res.ok && data.seo) {
    const cleanToken = data.seo.googleSiteVerification || '';
    form.googleSiteVerification.value = cleanToken;
    const seoStatus = document.getElementById('seo-gsc-status');
    if (seoStatus) {
      seoStatus.textContent = cleanToken ? 'Balise active' : 'Non configurée';
      seoStatus.classList.toggle('is-active', Boolean(cleanToken));
    }
    showToast(cleanToken ? 'Balise Google Search Console enregistrée.' : 'Balise retirée.');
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

// --- BOOTSTRAP ---

initChecker();
initShareCardDialog();
initDupesInteractions();
initActifsInteractions();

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
