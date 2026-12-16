const PET_LABELS = {
  caes: "Cães",
  gatos: "Gatos",
  ambos: "Cães e Gatos",
};

const PAW_SVG = `<svg class="brand-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path fill="currentColor" d="M8.35 3c1.18-.17 2.43 1.12 2.79 2.9.36 1.77-.29 3.35-1.47 3.53-1.18.18-2.43-1.12-2.79-2.89-.37-1.77.29-3.36 1.47-3.54m7.3 0c1.18.18 1.84 1.77 1.47 3.54-.36 1.77-1.61 3.07-2.79 2.89-1.18-.18-1.83-1.76-1.47-3.53.36-1.78 1.61-3.07 2.79-2.9M3.52 7.57c1.09-.46 2.66.49 3.5 2.13.84 1.64.64 3.34-.45 3.81-1.09.46-2.66-.49-3.5-2.13-.84-1.64-.64-3.34.45-3.81m16.96 0c1.09.47 1.29 2.17.45 3.81-.84 1.64-2.41 2.59-3.5 2.13-1.09-.47-1.29-2.17-.45-3.81.84-1.64 2.41-2.59 3.5-2.13M12 11.2c2.77 0 5.48 2.18 6.08 4.86.44 1.98-.52 3.94-2.58 3.94-1.29 0-2.16-.58-3.5-.58s-2.21.58-3.5.58c-2.06 0-3.02-1.96-2.58-3.94.6-2.68 3.31-4.86 6.08-4.86Z"/></svg>`;

function productPath(slug) {
  return `/products/${slug}/`;
}

/**
 * Escapes HTML and XML special characters.
 * @param {unknown} value
 * @returns {string}
 */
export function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/**
 * Formats a pet key for Brazilian Portuguese display.
 * @param {"caes" | "gatos" | "ambos"} pet
 * @returns {string}
 */
export function formatPetLabel(pet) {
  return PET_LABELS[pet] ?? "Pets";
}

function renderAnalyticsHead(analytics) {
  const blocks = [];
  const gaId = analytics?.gaMeasurementId?.trim();
  const pinId = analytics?.pinterestTagId?.trim();

  if (gaId) {
    const safeGa = escapeHtml(gaId);
    blocks.push(
      `<script async src="https://www.googletagmanager.com/gtag/js?id=${safeGa}"></script>\n` +
        `<script>window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config','${safeGa}');</script>`
    );
  }

  if (pinId) {
    const safePin = escapeHtml(pinId);
    blocks.push(
      `<script>!function(e){if(!window.pintrk){window.pintrk=function(){window.pintrk.queue.push(Array.prototype.slice.call(arguments))};var n=window.pintrk;n.queue=[],n.version="3.0";var t=document.createElement("script");t.async=!0,t.src=e;var r=document.getElementsByTagName("script")[0];r.parentNode.insertBefore(t,r)}}("https://s.pinimg.com/ct/core.js");pintrk('load','${safePin}');pintrk('page');</script>`
    );
  }

  return blocks.join("\n  ");
}

function renderSocialMeta({ title, description, canonicalUrl, site, imagePath }) {
  const resolvedImage = imagePath ? `${site.baseUrl}/${imagePath.replace(/^\/+/, "")}` : "";
  const twitterCard = resolvedImage ? "summary_large_image" : "summary";

  const lines = [
    `<meta property="og:locale" content="pt_BR">`,
    `<meta property="og:type" content="website">`,
    `<meta property="og:site_name" content="${escapeHtml(site.siteName)}">`,
    `<meta property="og:title" content="${escapeHtml(title)}">`,
    `<meta property="og:description" content="${escapeHtml(description)}">`,
    `<meta property="og:url" content="${escapeHtml(canonicalUrl)}">`,
    `<meta name="twitter:card" content="${twitterCard}">`,
    `<meta name="twitter:title" content="${escapeHtml(title)}">`,
    `<meta name="twitter:description" content="${escapeHtml(description)}">`,
  ];

  if (resolvedImage) {
    lines.push(`<meta property="og:image" content="${escapeHtml(resolvedImage)}">`);
    lines.push(`<meta name="twitter:image" content="${escapeHtml(resolvedImage)}">`);
  }

  return lines.join("\n  ");
}

function renderFooter(site) {
  return `
  <footer class="site-footer">
    <div class="footer-inner">
      <p class="footer-disclosure">${escapeHtml(site.affiliateDisclosure)}</p>
      <nav class="footer-links" aria-label="Rodapé">
        <a href="/">Catálogo</a>
        <a href="/sobre/">Sobre e Transparência</a>
        <a href="/privacidade/">Política de Privacidade</a>
        <a href="${escapeHtml(site.pinterestUrl)}" target="_blank" rel="noopener noreferrer">Pinterest</a>
        <a href="mailto:${escapeHtml(site.contactEmail)}">${escapeHtml(site.contactEmail)}</a>
      </nav>
    </div>
  </footer>`;
}

const FAVICON_MIME_TYPES = {
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon",
};

function renderFaviconTag(faviconPath) {
  const cleanPath = String(faviconPath ?? "").trim().replace(/^\/+/, "");
  if (!cleanPath) {
    return "";
  }
  const extMatch = cleanPath.toLowerCase().match(/\.[a-z0-9]+$/);
  const mime = extMatch ? FAVICON_MIME_TYPES[extMatch[0]] : "";
  const typeAttr = mime ? ` type="${mime}"` : "";
  return `\n  <link rel="icon" href="/${escapeHtml(cleanPath)}"${typeAttr}>`;
}

function renderDocumentShell({
  site,
  pageTitle,
  description,
  canonicalPath,
  imagePath = site.defaultOgImage,
  noindex = false,
  bodyClass = "",
  mainHtml,
  includeScript = false,
}) {
  const canonicalUrl = `${site.baseUrl}${canonicalPath}`;
  const robotsTag = noindex ? `\n  <meta name="robots" content="noindex">` : "";
  const domainVerifyTag = site.pinterestDomainVerify
    ? `\n  <meta name="p:domain_verify" content="${escapeHtml(site.pinterestDomainVerify)}">`
    : "";
  const faviconTag = renderFaviconTag(site.favicon);
  const analyticsHead = renderAnalyticsHead(site.analytics);
  const socialMeta = renderSocialMeta({
    title: pageTitle,
    description,
    canonicalUrl,
    site,
    imagePath,
  });
  const scriptTag = includeScript
    ? `\n  <script type="module" src="/assets/app.js"></script>`
    : "";

  return `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${escapeHtml(pageTitle)}</title>
  <meta name="description" content="${escapeHtml(description)}">${robotsTag}${domainVerifyTag}
  <link rel="canonical" href="${escapeHtml(canonicalUrl)}">
  ${socialMeta}${faviconTag}
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,600;9..144,700&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap">
  <link rel="stylesheet" href="/assets/styles.css">${analyticsHead ? `\n  ${analyticsHead}` : ""}${scriptTag}
</head>
<body class="${escapeHtml(bodyClass)}">
  ${mainHtml}
  ${renderFooter(site)}
</body>
</html>
`;
}

function renderMediaFrame(product, compact = false) {
  if (product.image) {
    return `<figure class="media-frame${compact ? " media-frame--compact" : ""}">
      <img src="/${escapeHtml(product.image)}" alt="${escapeHtml(product.imageAlt)}" loading="${compact ? "lazy" : "eager"}">
    </figure>`;
  }

  return `<div class="media-placeholder${compact ? " media-placeholder--compact" : ""}" role="img" aria-label="${escapeHtml(product.imageAlt)}">
      ${PAW_SVG}
      <span class="placeholder-kicker">${escapeHtml(formatPetLabel(product.pet))} • ${escapeHtml(product.category)}</span>
      <span class="placeholder-caption">${escapeHtml(product.imageAlt)}</span>
    </div>`;
}

function renderAmazonCta(product, site, variant = "primary") {
  const isSecondary = variant === "secondary";
  const btnClass = isSecondary ? "cta-button cta-button--secondary" : "cta-button";

  if (!product.amazonUrl) {
    return `<div class="cta-block${isSecondary ? " cta-block--secondary" : ""}">
      <span class="${btnClass} cta-button--disabled" aria-disabled="true">Link Amazon em breve</span>
      ${!isSecondary ? `<p class="affiliate-note">${escapeHtml(site.affiliateDisclosure)}</p>` : ""}
    </div>`;
  }

  return `<div class="cta-block${isSecondary ? " cta-block--secondary" : ""}">
    <a class="${btnClass}" href="${escapeHtml(product.amazonUrl)}" target="_blank" rel="sponsored noopener noreferrer" data-affiliate-cta data-product-slug="${escapeHtml(product.slug)}">Conferir preço na Amazon →</a>
    ${!isSecondary ? `<p class="affiliate-note">${escapeHtml(site.affiliateDisclosure)}</p>` : ""}
  </div>`;
}

/**
 * Renders the Home catalog page (`/index.html`).
 * @param {object} site
 * @param {Array<object>} activeProducts
 * @returns {string}
 */
export function renderHomePage(site, activeProducts) {
  const categories = [...new Set(activeProducts.map((p) => p.category))];
  const categoryButtons = [
    `<button type="button" class="filter-pill is-active" data-filter-category="todas" aria-pressed="true">Todas</button>`,
    ...categories.map(
      (cat) =>
        `<button type="button" class="filter-pill" data-filter-category="${escapeHtml(cat)}" aria-pressed="false">${escapeHtml(cat)}</button>`
    ),
  ].join("\n          ");

  const cards = activeProducts
    .map(
      (product) => `
      <article class="product-card" data-pet="${escapeHtml(product.pet)}" data-category="${escapeHtml(product.category)}">
        <a class="product-card__link" href="${escapeHtml(productPath(product.slug))}">
          ${renderMediaFrame(product, true)}
          <div class="product-card__body">
            <span class="pill-tag">${escapeHtml(formatPetLabel(product.pet))} • ${escapeHtml(product.category)}</span>
            <h2 class="product-card__title">${escapeHtml(product.title)}</h2>
            <p class="product-card__subtitle">${escapeHtml(product.subtitle)}</p>
            <span class="product-card__cta">Ler Mini-Guia →</span>
          </div>
        </a>
      </article>`
    )
    .join("\n");

  const mainHtml = `
  <header class="site-header">
    <div class="header-inner header-inner--wide">
      <a class="brand-link" href="/">${PAW_SVG}<span>${escapeHtml(site.siteName)}</span></a>
      <nav class="header-nav" aria-label="Navegação principal">
        <a href="/sobre/">Sobre e Transparência</a>
      </nav>
    </div>
  </header>
  <main class="container container--wide">
    <section class="hero-card">
      <span class="pill-tag">Curadoria Pet • Amazon Brasil</span>
      <h1>${escapeHtml(site.siteName)}</h1>
      <p class="hero-tagline">${escapeHtml(site.tagline)}</p>
    </section>

    <section class="filters-bar" aria-label="Filtrar produtos">
      <div class="filter-group">
        <span class="filter-label">Pet:</span>
        <div class="filter-pills">
          <button type="button" class="filter-pill is-active" data-filter-pet="todos" aria-pressed="true">Todos</button>
          <button type="button" class="filter-pill" data-filter-pet="caes" aria-pressed="false">Cães</button>
          <button type="button" class="filter-pill" data-filter-pet="gatos" aria-pressed="false">Gatos</button>
        </div>
      </div>
      <div class="filter-group">
        <span class="filter-label">Categoria:</span>
        <div class="filter-pills">
          ${categoryButtons}
        </div>
      </div>
    </section>

    <section class="catalog-section" aria-label="Catálogo de Mini-Guias">
      <div class="product-grid" data-product-grid>
        ${cards}
      </div>
      <div class="empty-filter-state" data-empty-filter hidden>
        <p>Nenhum Mini-Guia encontrado para essa combinação de filtros.</p>
        <button type="button" class="filter-pill is-active" data-reset-filters>Limpar filtros</button>
      </div>
    </section>
  </main>`;

  return renderDocumentShell({
    site,
    pageTitle: `${site.siteName} — Curadoria Prática de Produtos para Pets`,
    description: site.tagline,
    canonicalPath: "/",
    imagePath: site.defaultOgImage,
    bodyClass: "page-home",
    mainHtml,
    includeScript: true,
  });
}

/**
 * Renders a Mini-Guia Direto product page (`/<slug>/index.html`).
 * @param {object} site
 * @param {object} product
 * @param {Array<object>} activeProducts
 * @returns {string}
 */
export function renderProductPage(site, product, activeProducts) {
  const productMap = new Map(activeProducts.map((p) => [p.slug, p]));
  const related = product.relatedSlugs
    .map((slug) => productMap.get(slug))
    .filter(Boolean)
    .slice(0, 3);

  const benefitsList = product.benefits
    .map((item) => `<li>${escapeHtml(item)}</li>`)
    .join("\n        ");

  const faqItems = product.faqs
    .map(
      (faq) => `
      <details class="faq-item">
        <summary>${escapeHtml(faq.question)}</summary>
        <p>${escapeHtml(faq.answer)}</p>
      </details>`
    )
    .join("\n");

  const relatedSection =
    related.length > 0
      ? `
    <section class="related-section" aria-label="Outros achados">
      <h2>Outros achados do ${escapeHtml(site.siteName)}</h2>
      <div class="related-grid">
        ${related
          .map(
            (rel) => `
        <a class="related-card" href="${escapeHtml(productPath(rel.slug))}">
          <span class="pill-tag">${escapeHtml(formatPetLabel(rel.pet))} • ${escapeHtml(rel.category)}</span>
          <h3>${escapeHtml(rel.title)}</h3>
          <span class="related-card__more">Ver Mini-Guia →</span>
        </a>`
          )
          .join("\n")}
      </div>
      <p class="catalog-back"><a href="/">← Ver catálogo completo</a></p>
    </section>`
      : `<p class="catalog-back"><a href="/">← Ver catálogo completo</a></p>`;

  const mainHtml = `
  <header class="site-header">
    <div class="header-inner header-inner--narrow">
      <a class="brand-link" href="/">${PAW_SVG}<span>${escapeHtml(site.siteName)}</span></a>
      <span class="pill-tag">${escapeHtml(formatPetLabel(product.pet))} • ${escapeHtml(product.category)}</span>
    </div>
  </header>
  <main class="container container--narrow">
    <article class="guide-card">
      ${renderMediaFrame(product, false)}
      <h1 class="guide-title">${escapeHtml(product.title)}</h1>
      <p class="guide-subtitle">${escapeHtml(product.subtitle)}</p>

      <section class="guide-section">
        <h2>Por que vale a pena</h2>
        <ul class="benefits-list">
          ${benefitsList}
        </ul>
      </section>

      <aside class="honest-tip" aria-label="Dica honesta">
        <strong>Dica honesta:</strong> ${escapeHtml(product.honestTip)}
      </aside>

      ${renderAmazonCta(product, site, "primary")}

      <section class="guide-section guide-section--howto">
        <h2>Como escolher e usar na prática</h2>
        <p>${escapeHtml(product.howToUse)}</p>
      </section>

      <section class="guide-section guide-section--faq">
        <h2>Dúvidas rápidas</h2>
        <div class="faq-list">
          ${faqItems}
        </div>
      </section>

      ${renderAmazonCta(product, site, "secondary")}
    </article>

    ${relatedSection}
  </main>`;

  const hasAnalytics = Boolean(
    site.analytics?.gaMeasurementId?.trim() || site.analytics?.pinterestTagId?.trim()
  );

  return renderDocumentShell({
    site,
    pageTitle: `${product.title} | ${site.siteName}`,
    description: product.metaDescription,
    canonicalPath: productPath(product.slug),
    imagePath: product.image,
    noindex: !product.amazonUrl,
    bodyClass: "page-guide",
    mainHtml,
    includeScript: hasAnalytics,
  });
}

/**
 * Renders the Transparency & About page (`/sobre/index.html`).
 * @param {object} site
 * @returns {string}
 */
export function renderSobrePage(site) {
  const mainHtml = `
  <header class="site-header">
    <div class="header-inner header-inner--narrow">
      <a class="brand-link" href="/">${PAW_SVG}<span>${escapeHtml(site.siteName)}</span></a>
      <a class="header-back" href="/">← Catálogo</a>
    </div>
  </header>
  <main class="container container--narrow">
    <article class="guide-card">
      <span class="pill-tag">Sobre e Transparência</span>
      <h1 class="guide-title">Como funciona a curadoria do ${escapeHtml(site.siteName)}</h1>
      <p class="guide-subtitle">${escapeHtml(site.tagline)}</p>

      <section class="guide-section">
        <h2>O que priorizamos nas recomendações</h2>
        <ul class="benefits-list">
          <li><strong>Utilidade real no dia a dia:</strong> focamos em produtos que resolvem dores práticas de cães e gatos (ansiedade alimentar, postura, hidratação e segurança).</li>
          <li><strong>Bom custo-benefício:</strong> buscamos opções acessíveis e duráveis, evitando modismos caros sem benefício claro.</li>
          <li><strong>Pontos de atenção sinceros:</strong> todo Mini-Guia traz limites e cuidados antes da compra para evitar frustração.</li>
        </ul>
      </section>

      <section class="guide-section">
        <h2>Transparência sobre links de afiliado e imagens</h2>
        <p>${escapeHtml(site.affiliateDisclosure)}</p>
        <p>As imagens publicadas nos Mini-Guias e no Pinterest são produções visuais próprias do projeto para ilustrar o uso prático dos produtos, sem copiar fotos de anúncios terceiros. Os preços e disponibilidades mudam com frequência na Amazon — por isso os botões sempre levam você para conferir o valor atualizado direto na loja.</p>
      </section>

      <section class="guide-section">
        <h2>Canais oficiais e contato</h2>
        <ul class="benefits-list">
          <li>Pinterest oficial: <a href="${escapeHtml(site.pinterestUrl)}" target="_blank" rel="noopener noreferrer">${escapeHtml(site.pinterestUrl)}</a></li>
          <li>E-mail para dúvidas ou sugestões: <a href="mailto:${escapeHtml(site.contactEmail)}">${escapeHtml(site.contactEmail)}</a></li>
        </ul>
      </section>

      <p class="catalog-back"><a href="/">← Explorar os Mini-Guias</a></p>
    </article>
  </main>`;

  return renderDocumentShell({
    site,
    pageTitle: `Sobre e Transparência | ${site.siteName}`,
    description: `Conheça os critérios de curadoria, uso de links de afiliado Amazon e canais oficiais do ${site.siteName}.`,
    canonicalPath: "/sobre/",
    imagePath: site.defaultOgImage,
    bodyClass: "page-sobre",
    mainHtml,
  });
}

/**
 * Renders the Privacy Policy page (`/privacidade/index.html`).
 * @param {object} site
 * @returns {string}
 */
export function renderPrivacidadePage(site) {
  const hasGa = Boolean(site.analytics?.gaMeasurementId?.trim());
  const hasPin = Boolean(site.analytics?.pinterestTagId?.trim());
  const activeTrackers = [
    hasGa ? "Google Analytics" : "",
    hasPin ? "Pinterest Tag" : "",
  ].filter(Boolean);

  const cookiesCopy =
    activeTrackers.length > 0
      ? `Este site utiliza ${escapeHtml(activeTrackers.join(" e "))} para medição agregada de acessos e cliques em recomendações, o que pode envolver cookies técnicos dessas ferramentas.`
      : `Atualmente, o ${escapeHtml(site.siteName)} não utiliza cookies próprios de rastreamento, anúncios ou análise de comportamento.`;

  const mainHtml = `
  <header class="site-header">
    <div class="header-inner header-inner--narrow">
      <a class="brand-link" href="/">${PAW_SVG}<span>${escapeHtml(site.siteName)}</span></a>
      <a class="header-back" href="/">← Catálogo</a>
    </div>
  </header>
  <main class="container container--narrow">
    <article class="guide-card">
      <span class="pill-tag">Política de Privacidade</span>
      <h1 class="guide-title">Política de Privacidade — ${escapeHtml(site.siteName)}</h1>
      <p class="guide-subtitle">Transparência sobre dados, cookies e links externos neste site.</p>

      <section class="guide-section">
        <h2>1. Coleta de dados e cookies</h2>
        <p>O ${escapeHtml(site.siteName)} é um site informativo estático: não solicitamos cadastro, login, comentários ou envio de dados pessoais em formulários.</p>
        <p>${cookiesCopy}</p>
      </section>

      <section class="guide-section">
        <h2>2. Hospedagem e recursos técnicos</h2>
        <p>Este site é hospedado pelo <strong>GitHub Pages</strong>, que pode registrar informações técnicas padrão de conexão (como endereço IP e navegador) em seus logs de infraestrutura para segurança e entrega das páginas. Também carregamos tipografia via <strong>Google Fonts</strong>.</p>
      </section>

      <section class="guide-section">
        <h2>3. Links externos e programa de afiliados</h2>
        <p>${escapeHtml(site.affiliateDisclosure)}</p>
        <p>Ao clicar nos botões de produtos para visitar a <strong>Amazon Brasil</strong> ou nos links para o <strong>Pinterest</strong>, você sai do nosso domínio e passa a estar sujeito às políticas de privacidade e uso de cookies dessas plataformas.</p>
      </section>

      <section class="guide-section">
        <h2>4. Contato e direitos (LGPD)</h2>
        <p>Em caso de dúvidas sobre esta Política de Privacidade ou solicitações relacionadas à Lei Geral de Proteção de Dados (LGPD), entre em contato pelo e-mail <a href="mailto:${escapeHtml(site.contactEmail)}">${escapeHtml(site.contactEmail)}</a>.</p>
      </section>

      <p class="catalog-back"><a href="/">← Explorar os Mini-Guias</a></p>
    </article>
  </main>`;

  return renderDocumentShell({
    site,
    pageTitle: `Política de Privacidade | ${site.siteName}`,
    description: `Política de Privacidade, uso de cookies e links externos do ${site.siteName}.`,
    canonicalPath: "/privacidade/",
    imagePath: site.defaultOgImage,
    bodyClass: "page-privacidade",
    mainHtml,
  });
}

/**
 * Renders the branded 404 page (`/404.html`).
 * @param {object} site
 * @returns {string}
 */
export function renderNotFoundPage(site) {
  const mainHtml = `
  <header class="site-header">
    <div class="header-inner header-inner--narrow">
      <a class="brand-link" href="/">${PAW_SVG}<span>${escapeHtml(site.siteName)}</span></a>
    </div>
  </header>
  <main class="container container--narrow">
    <section class="guide-card not-found-card">
      <span class="pill-tag">Erro 404</span>
      <h1 class="guide-title">Ops! Esse focinho farejou o caminho errado.</h1>
      <p class="guide-subtitle">A página que você procurou não está mais aqui ou mudou de endereço.</p>
      <div class="cta-block">
        <a class="cta-button" href="/">Voltar para o catálogo →</a>
      </div>
    </section>
  </main>`;

  return renderDocumentShell({
    site,
    pageTitle: `Página não encontrada | ${site.siteName}`,
    description: `Página não encontrada no ${site.siteName}.`,
    canonicalPath: "/404.html",
    imagePath: site.defaultOgImage,
    noindex: true,
    bodyClass: "page-404",
    mainHtml,
  });
}

/**
 * Renders `sitemap.xml`, excluding products whose `amazonUrl` is still empty.
 * @param {object} site
 * @param {Array<object>} activeProducts
 * @returns {string}
 */
export function renderSitemapXml(site, activeProducts) {
  const urls = [
    `${site.baseUrl}/`,
    `${site.baseUrl}/sobre/`,
    `${site.baseUrl}/privacidade/`,
    ...activeProducts
      .filter((product) => Boolean(product.amazonUrl))
      .map((product) => `${site.baseUrl}${productPath(product.slug)}`),
  ];

  const entries = urls
    .map((loc) => `  <url>\n    <loc>${escapeHtml(loc)}</loc>\n  </url>`)
    .join("\n");

  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${entries}
</urlset>
`;
}

/**
 * Renders `robots.txt`.
 * @param {object} site
 * @returns {string}
 */
export function renderRobotsTxt(site) {
  return `User-agent: *
Allow: /

Sitemap: ${site.baseUrl}/sitemap.xml
`;
}
