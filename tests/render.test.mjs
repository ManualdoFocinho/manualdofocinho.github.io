import test from "node:test";
import assert from "node:assert/strict";
import {
  escapeHtml,
  formatPetLabel,
  renderHomePage,
  renderProductPage,
  renderSobrePage,
  renderPrivacidadePage,
  renderNotFoundPage,
  renderSitemapXml,
  renderRobotsTxt,
} from "../scripts/lib/render.mjs";

const baseSite = {
  siteName: "Manual do Focinho",
  tagline: "Curadoria prática para cães e gatos.",
  baseUrl: "https://manualdofocinho.github.io",
  pinterestUrl: "https://br.pinterest.com/ManualDoFocinho/",
  contactEmail: "manualdofocinho@proton.me",
  affiliateDisclosure: "Como associado da Amazon, podemos receber comissão por compras qualificadas.",
  defaultOgImage: "",
  analytics: { gaMeasurementId: "", pinterestTagId: "" },
};

function makeProduct(overrides = {}) {
  return {
    slug: "comedouro-lento",
    title: "Comedouro Lento: menos ansiedade",
    subtitle: "Subtitulo claro para tutores.",
    metaDescription: "Descricao do mini-guia para Pinterest e Google.",
    pet: "caes",
    category: "Alimentação",
    image: "",
    imageAlt: "Cão comendo devagar",
    benefits: ["Beneficio A", "Beneficio B", "Beneficio C"],
    honestTip: "Prefira relevos rasos para focinho curto.",
    howToUse: "Comece com metade da ração nos dois primeiros dias.",
    faqs: [{ question: "Serve para ração úmida?", answer: "Sim, funciona muito bem." }],
    amazonUrl: "",
    relatedSlugs: ["bebedouro-automatico"],
    published: true,
    ...overrides,
  };
}

test("escapeHtml escapes HTML/XML special characters", () => {
  assert.equal(
    escapeHtml(`<script>alert("x&y'z")</script>`),
    "&lt;script&gt;alert(&quot;x&amp;y&#39;z&quot;)&lt;/script&gt;"
  );
});

test("formatPetLabel formats pet enums in pt-BR", () => {
  assert.equal(formatPetLabel("caes"), "Cães");
  assert.equal(formatPetLabel("gatos"), "Gatos");
  assert.equal(formatPetLabel("ambos"), "Cães e Gatos");
});

test("renderProductPage escapes XSS payloads and handles pending amazonUrl + empty image", () => {
  const prod = makeProduct({
    title: `Comedouro <script>alert(1)</script>`,
    honestTip: `Atenção & cuidado "extra"`,
    faqs: [{ question: `Pergunta <b>teste</b>?`, answer: `Resposta & ok` }],
    amazonUrl: "",
    image: "",
  });
  const other = makeProduct({ slug: "bebedouro-automatico", title: "Bebedouro Automático", pet: "ambos", category: "Hidratação" });
  const html = renderProductPage(baseSite, prod, [prod, other]);

  assert.equal(html.includes("<script>alert(1)</script>"), false);
  assert.ok(html.includes("&lt;script&gt;alert(1)&lt;/script&gt;"));
  assert.ok(html.includes(`<meta name="robots" content="noindex"`));
  assert.ok(html.includes(`aria-disabled="true"`));
  assert.ok(html.includes("Link Amazon em breve"));
  assert.equal(html.includes(`href="#"`), false);
  assert.equal(html.includes(`property="og:image"`), false);
  assert.equal(html.includes(`name="twitter:image"`), false);
  assert.ok(html.includes(`<meta name="twitter:card" content="summary">`));
  assert.ok(html.includes(`class="media-placeholder"`));
  assert.equal(html.includes("<img "), false);
  assert.ok(html.includes(`href="/products/bebedouro-automatico/"`));
});

test("renderProductPage renders active Amazon CTA, disclosure, and og:image when set", () => {
  const prod = makeProduct({
    amazonUrl: "https://www.amazon.com.br/dp/B099999999?tag=manual-20",
    image: "assets/images/comedouro-lento.webp",
  });
  const html = renderProductPage(baseSite, prod, [prod]);

  assert.ok(html.includes(`<link rel="canonical" href="https://manualdofocinho.github.io/products/comedouro-lento/">`));
  assert.ok(html.includes(`<meta property="og:url" content="https://manualdofocinho.github.io/products/comedouro-lento/">`));
  assert.equal(html.includes(`name="robots" content="noindex"`), false);
  assert.ok(html.includes(`href="https://www.amazon.com.br/dp/B099999999?tag=manual-20"`));
  assert.ok(html.includes(`rel="sponsored noopener noreferrer"`));
  assert.ok(html.includes(`target="_blank"`));
  assert.ok(html.includes(baseSite.affiliateDisclosure));
  assert.ok(html.includes(`<meta property="og:image" content="https://manualdofocinho.github.io/assets/images/comedouro-lento.webp">`));
  assert.ok(html.includes(`<meta name="twitter:card" content="summary_large_image">`));
  assert.ok(html.includes(`<img src="/assets/images/comedouro-lento.webp"`));
});

test("analytics snippets are omitted by default and emitted when configured", () => {
  const cleanHtml = renderHomePage(baseSite, [makeProduct()]);
  assert.equal(cleanHtml.includes("googletagmanager.com"), false);
  assert.equal(cleanHtml.includes("pinimg.com"), false);

  const trackedSite = {
    ...baseSite,
    analytics: { gaMeasurementId: "G-TEST1234", pinterestTagId: "26123456789" },
  };
  const trackedHtml = renderHomePage(trackedSite, [makeProduct()]);
  assert.ok(trackedHtml.includes("G-TEST1234"));
  assert.ok(trackedHtml.includes("26123456789"));
});

test("renderHomePage includes pet and category filters and product card attributes", () => {
  const products = [
    makeProduct(),
    makeProduct({ slug: "bebedouro-automatico", pet: "ambos", category: "Hidratação" }),
  ];
  const html = renderHomePage(baseSite, products);

  assert.ok(html.includes(`href="/products/comedouro-lento/"`));
  assert.ok(html.includes(`href="/products/bebedouro-automatico/"`));
  assert.ok(html.includes(`data-filter-pet="todos"`));
  assert.ok(html.includes(`data-filter-pet="caes"`));
  assert.ok(html.includes(`data-filter-pet="gatos"`));
  assert.ok(html.includes(`data-filter-category="Alimentação"`));
  assert.ok(html.includes(`data-filter-category="Hidratação"`));
  assert.ok(html.includes(`data-pet="caes"`));
  assert.ok(html.includes(`data-pet="ambos"`));
});

test("renderSobrePage and renderNotFoundPage include required links and disclosure", () => {
  const sobre = renderSobrePage(baseSite);
  assert.ok(sobre.includes(baseSite.pinterestUrl));
  assert.ok(sobre.includes(`mailto:${baseSite.contactEmail}`));
  assert.ok(sobre.includes(baseSite.affiliateDisclosure));
  assert.ok(sobre.includes(`href="/privacidade/"`));

  const privacidade = renderPrivacidadePage(baseSite);
  assert.ok(privacidade.includes("Política de Privacidade"));
  assert.ok(privacidade.includes("GitHub Pages"));
  assert.ok(privacidade.includes("Google Fonts"));
  assert.ok(privacidade.includes(`mailto:${baseSite.contactEmail}`));
  assert.ok(privacidade.includes(baseSite.affiliateDisclosure));

  const notFound = renderNotFoundPage(baseSite);
  assert.ok(notFound.includes(`href="/"`));
});

test("renderSitemapXml excludes products with empty amazonUrl and renderRobotsTxt links sitemap", () => {
  const products = [
    makeProduct({ slug: "comedouro-lento", amazonUrl: "" }),
    makeProduct({ slug: "comedouro-elevado", amazonUrl: "https://www.amazon.com.br/dp/B0123" }),
  ];
  const xml = renderSitemapXml(baseSite, products);
  assert.ok(xml.includes("<loc>https://manualdofocinho.github.io/</loc>"));
  assert.ok(xml.includes("<loc>https://manualdofocinho.github.io/sobre/</loc>"));
  assert.ok(xml.includes("<loc>https://manualdofocinho.github.io/privacidade/</loc>"));
  assert.ok(xml.includes("<loc>https://manualdofocinho.github.io/products/comedouro-elevado/</loc>"));
  assert.equal(xml.includes("comedouro-lento"), false);

  const robots = renderRobotsTxt(baseSite);
  assert.ok(robots.includes("Sitemap: https://manualdofocinho.github.io/sitemap.xml"));
});

test("renderDocumentShell emits favicon link only when site.favicon is configured", () => {
  const withoutIcon = renderHomePage(baseSite, [makeProduct()]);
  assert.equal(withoutIcon.includes(`rel="icon"`), false);

  const withIcon = renderHomePage(
    { ...baseSite, favicon: "assets/images/perfil-manual-do-focinho.jpg" },
    [makeProduct()]
  );
  assert.ok(
    withIcon.includes(
      `<link rel="icon" href="/assets/images/perfil-manual-do-focinho.jpg" type="image/jpeg">`
    )
  );
});

test("renderDocumentShell emits p:domain_verify meta tag only when pinterestDomainVerify is set", () => {
  const withoutVerify = renderHomePage(baseSite, [makeProduct()]);
  assert.equal(withoutVerify.includes(`name="p:domain_verify"`), false);

  const withVerify = renderHomePage(
    { ...baseSite, pinterestDomainVerify: "0f07ad351f0f3cc0f9d7a6191cc23e75" },
    [makeProduct()]
  );
  assert.ok(
    withVerify.includes(
      `<meta name="p:domain_verify" content="0f07ad351f0f3cc0f9d7a6191cc23e75">`
    )
  );
});
