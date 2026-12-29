export function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function escapeJsonLd(obj) {
  return JSON.stringify(obj).replace(/</g, '\\u003c');
}

const AMAZON_DISCLOSURE = 'En tant que Partenaire Amazon, je réalise un bénéfice sur les achats remplissant les conditions requises.';

export function renderLayout({
  title,
  description,
  canonicalPath = '/',
  baseUrl = '',
  activeNav = 'verifier',
  jsonLd = null,
  body = '',
  pageData = null,
  googleSiteVerification = '',
  pinterestDomainVerify = '',
  ogImagePath = '/assets/og-card.png',
  disclosureNote = 'Certains liens marchands sont affiliés : Formule Claire peut percevoir une commission sans surcoût pour toi.',
}) {
  const fullDisclosure = disclosureNote.includes('Partenaire Amazon')
    ? disclosureNote
    : `${disclosureNote} ${AMAZON_DISCLOSURE}`;
  const canonical = `${baseUrl}${canonicalPath}`;
  const ogImageUrl = `${baseUrl}${ogImagePath}`;
  const fullTitle = title.includes('Formule Claire') ? title : `${title} | Formule Claire`;
  const navItems = [
    { id: 'verifier', href: '/', label: 'Vérifier', icon: 'M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z' },
    { id: 'dupes', href: '/dupes', label: 'Dupes', icon: 'M7 7h10M7 12h10M7 17h6M5 3h14a2 2 0 012 2v14a2 2 0 01-2 2H5a2 2 0 01-2-2V5a2 2 0 012-2z' },
    { id: 'actifs', href: '/actifs', label: 'Actifs', icon: 'M9.75 3L9 8.25 4.5 14.5A4.5 4.5 0 008.1 21h7.8a4.5 4.5 0 003.6-6.5L15 8.25 14.25 3m-5.5 0h6.5' },
    { id: 'routines', href: '/routines', label: 'Routines', icon: 'M12 6v6l4 2m6-2a9 9 0 11-18 0 9 9 0 0118 0z' },
    { id: 'trousse', href: '/trousse', label: 'Trousse', icon: 'M5 8h14l-1.2 11a2 2 0 01-2 1.8H8.2a2 2 0 01-2-1.8L5 8zm4 0V6a3 3 0 016 0v2' },
  ];

  const jsonLdScript = jsonLd
    ? (Array.isArray(jsonLd) ? jsonLd : [jsonLd])
        .map((schema) => `<script type="application/ld+json">${escapeJsonLd(schema)}</script>`)
        .join('\n')
    : '';

  const pageDataScript = pageData
    ? `<script id="fc-page-data" type="application/json">${escapeJsonLd(pageData)}</script>`
    : '';

  const gscMeta = googleSiteVerification
    ? `<meta name="google-site-verification" content="${escapeHtml(googleSiteVerification)}">`
    : '';

  const pinterestMeta = pinterestDomainVerify
    ? `<meta name="p:domain_verify" content="${escapeHtml(pinterestDomainVerify)}">`
    : '';

  return `<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover">
  <title>${escapeHtml(fullTitle)}</title>
  <meta name="description" content="${escapeHtml(description)}">
  <link rel="canonical" href="${escapeHtml(canonical)}">
  <link rel="icon" href="/assets/icon.svg" type="image/svg+xml">
  <link rel="apple-touch-icon" href="/assets/apple-touch-icon.png">
  ${gscMeta}
  ${pinterestMeta}
  <meta name="theme-color" content="#2F4A3C">
  <meta property="og:locale" content="fr_FR">
  <meta property="og:type" content="website">
  <meta property="og:site_name" content="Formule Claire">
  <meta property="og:title" content="${escapeHtml(fullTitle)}">
  <meta property="og:description" content="${escapeHtml(description)}">
  <meta property="og:url" content="${escapeHtml(canonical)}">
  <meta property="og:image" content="${escapeHtml(ogImageUrl)}">
  <meta property="og:image:width" content="1200">
  <meta property="og:image:height" content="630">
  <meta property="og:image:alt" content="Formule Claire — Vérificateur skincare et dupes d’actifs">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="${escapeHtml(fullTitle)}">
  <meta name="twitter:description" content="${escapeHtml(description)}">
  <meta name="twitter:image" content="${escapeHtml(ogImageUrl)}">
  <meta name="pinterest-rich-pin" content="true">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,500;9..144,600&family=JetBrains+Mono:wght@500&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap" rel="stylesheet">
  <link rel="stylesheet" href="/assets/styles.css?v=10">
  ${jsonLdScript}
</head>
<body>
  <a href="#contenu-principal" class="skip-link visually-hidden">Aller au contenu principal</a>

  <header class="site-header">
    <div class="header-inner">
      <a href="/" class="brand-mark" aria-label="Formule Claire — Accueil">
        <span class="brand-seal" aria-hidden="true">FC</span>
        <span class="brand-text">
          <span class="brand-name">Formule Claire</span>
          <span class="brand-sub">Apothicaire skincare</span>
        </span>
      </a>

      <nav class="desktop-nav" aria-label="Navigation principale">
        <ul>
          ${navItems
            .map(
              (item) =>
                `<li><a href="${item.href}"${activeNav === item.id ? ' aria-current="page"' : ''}>${escapeHtml(item.label)}</a></li>`
            )
            .join('')}
        </ul>
      </nav>

      <div class="header-actions">
        <a href="/trousse" class="btn-icon-link" aria-label="Ma Trousse" title="Ma Trousse">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 8h14l-1.2 11a2 2 0 01-2 1.8H8.2a2 2 0 01-2-1.8L5 8zm4 0V6a3 3 0 016 0v2"/></svg>
        </a>
        <button type="button" id="auth-header-btn" class="btn-auth-pill">
          Connexion
        </button>
      </div>
    </div>
  </header>

  <main id="contenu-principal" tabindex="-1" class="page-main">
    ${body}
  </main>

  <footer class="site-footer">
    <div class="footer-inner">
      <div class="footer-brand">
        <p class="footer-title">Formule Claire</p>
        <p class="footer-note">Vérificateur gratuit de compatibilité d’actifs, score barrière cutanée et comparateur de dupes au 10 ml.</p>
      </div>
      <div class="footer-links">
        <a href="/">Vérificateur</a>
        <a href="/actifs">24 actifs</a>
        <a href="/dupes">Dupes d’actifs</a>
        <a href="/top-dupes">Top dupes</a>
        <a href="/marques">Marques</a>
        <a href="/routines">Routines</a>
        <a href="/guides">Guides</a>
        <a href="/mentions-legales">Mentions &amp; Transparence</a>
        <a href="/admin">Espace éditeur</a>
      </div>
      <p class="footer-disclaimer">
        Information cosmétique générale, ne remplace pas un avis médical ou dermatologique. ${escapeHtml(fullDisclosure)}
      </p>
      <p class="footer-copy">© 2026 Formule Claire</p>
    </div>
  </footer>

  <nav class="mobile-tab-bar" aria-label="Navigation mobile">
    <ul>
      ${navItems
        .map(
          (item) => `<li>
            <a href="${item.href}"${activeNav === item.id ? ' aria-current="page"' : ''}>
              <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${item.icon}"/></svg>
              <span>${escapeHtml(item.label)}</span>
            </a>
          </li>`
        )
        .join('')}
    </ul>
  </nav>

  <!-- Modal partagée : génération de fiche visuelle Pinterest / Story -->
  <dialog id="share-card-dialog" class="apothecary-dialog" closedby="any" aria-labelledby="share-dialog-title">
    <div class="dialog-header">
      <h2 id="share-dialog-title">Créer ma fiche à partager</h2>
      <form method="dialog">
        <button type="submit" value="cancel" class="dialog-close" aria-label="Fermer la fenêtre">✕</button>
      </form>
    </div>
    <p class="dialog-lead">Télécharge une carte éditoriale prête pour Pinterest (2:3), Story Instagram (9:16) ou WhatsApp.</p>
    <div class="format-switch" role="group" aria-label="Format de la carte">
      <button type="button" class="chip is-active" data-card-format="pinterest">Pinterest 2:3</button>
      <button type="button" class="chip" data-card-format="story">Story 9:16</button>
    </div>
    <div class="format-switch" role="group" aria-label="Style visuel de la carte">
      <button type="button" class="chip is-active" data-card-style="editorial">Photo éditoriale</button>
      <button type="button" class="chip" data-card-style="minimal">Apothicaire pur</button>
    </div>
    <div class="canvas-preview-wrap">
      <canvas id="share-card-canvas" width="1000" height="1500" aria-label="Aperçu de la fiche routine générée"></canvas>
    </div>
    <div class="dialog-actions">
      <button type="button" id="download-card-btn" class="btn-primary">Télécharger en PNG</button>
      <button type="button" id="copy-routine-link-btn" class="btn-secondary">Copier le lien</button>
    </div>
  </dialog>

  <!-- Modal connexion & fallback iframe -->
  <dialog id="auth-dialog" class="apothecary-dialog apothecary-dialog-sm" closedby="any" aria-labelledby="auth-dialog-title">
    <div class="dialog-header">
      <h2 id="auth-dialog-title">Ton espace Formule Claire</h2>
      <form method="dialog">
        <button type="submit" value="cancel" class="dialog-close" aria-label="Fermer la fenêtre">✕</button>
      </form>
    </div>
    <p id="auth-dialog-desc" class="dialog-lead">Connecte-toi avec Google pour sauvegarder tes routines dans Ma Trousse et voter sur les dupes.</p>
    <div id="auth-dialog-status" class="auth-status-box" role="status" aria-live="polite" hidden></div>
    <div class="dialog-actions dialog-actions-stack">
      <button type="button" id="google-signin-btn" class="btn-primary">Continuer avec Google</button>
      <a id="open-browser-signin-link" href="/" target="_blank" rel="noopener noreferrer" class="btn-secondary" hidden>Ouvrir dans le navigateur pour se connecter</a>
    </div>
  </dialog>

  <div id="toast-banner" class="toast-banner" role="status" aria-live="polite" hidden></div>

  ${pageDataScript}
  <script type="module" src="/assets/app.bundle.js?v=13"></script>
</body>
</html>`;
}
