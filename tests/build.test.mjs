import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { buildSite } from "../scripts/build.mjs";

function setupTempProject(site, products) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "focinho-build-"));
  fs.mkdirSync(path.join(dir, "data"), { recursive: true });
  fs.mkdirSync(path.join(dir, "assets", "images"), { recursive: true });
  fs.writeFileSync(path.join(dir, "data", "site.json"), JSON.stringify(site, null, 2));
  fs.writeFileSync(path.join(dir, "data", "products.json"), JSON.stringify(products, null, 2));
  return dir;
}

const sampleSite = {
  siteName: "Manual do Focinho",
  tagline: "Curadoria prática para cães e gatos.",
  baseUrl: "https://manualdofocinho.github.io",
  pinterestUrl: "https://br.pinterest.com/ManualDoFocinho/",
  contactEmail: "manualdofocinho@proton.me",
  affiliateDisclosure: "Como associado da Amazon, podemos receber comissão.",
  defaultOgImage: "",
  analytics: { gaMeasurementId: "", pinterestTagId: "" },
};

function makeItem(slug, overrides = {}) {
  return {
    slug,
    title: `Produto ${slug}`,
    subtitle: "Subtitulo claro para o guia.",
    metaDescription: "Meta description valida para SEO e Pinterest.",
    pet: "caes",
    category: "Alimentação",
    image: "",
    imageAlt: `Imagem do ${slug}`,
    benefits: ["Beneficio 1", "Beneficio 2", "Beneficio 3"],
    honestTip: "Ponto de atencao sincero.",
    howToUse: "Dica pratica de uso.",
    faqs: [{ question: "Pergunta?", answer: "Resposta clara." }],
    amazonUrl: "",
    relatedSlugs: [],
    published: true,
    ...overrides,
  };
}

test("buildSite generates static pages, excludes unpublished entries, and excludes pending amazonUrl from sitemap", () => {
  const dir = setupTempProject(sampleSite, [
    makeItem("item-ativo", { amazonUrl: "https://www.amazon.com.br/dp/B001" }),
    makeItem("item-pendente", { amazonUrl: "" }),
    makeItem("item-rascunho", { published: false }),
  ]);

  try {
    const result = buildSite({ rootDir: dir });
    assert.deepEqual(result.builtSlugs, ["item-ativo", "item-pendente"]);

    assert.equal(fs.existsSync(path.join(dir, "index.html")), true);
    assert.equal(fs.existsSync(path.join(dir, "sobre", "index.html")), true);
    assert.equal(fs.existsSync(path.join(dir, "privacidade", "index.html")), true);
    assert.equal(fs.existsSync(path.join(dir, "404.html")), true);
    assert.equal(fs.existsSync(path.join(dir, "robots.txt")), true);
    assert.equal(fs.existsSync(path.join(dir, "products", "item-ativo", "index.html")), true);
    assert.equal(fs.existsSync(path.join(dir, "products", "item-pendente", "index.html")), true);
    assert.equal(fs.existsSync(path.join(dir, "products", "item-rascunho", "index.html")), false);

    const home = fs.readFileSync(path.join(dir, "index.html"), "utf8");
    assert.ok(home.includes("/products/item-ativo/"));
    assert.ok(home.includes("/products/item-pendente/"));
    assert.equal(home.includes("item-rascunho"), false);

    const sitemap = fs.readFileSync(path.join(dir, "sitemap.xml"), "utf8");
    assert.ok(sitemap.includes("/products/item-ativo/"));
    assert.equal(sitemap.includes("item-pendente"), false);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test("buildSite removes stale generated slug directories when products are unpublished or removed", () => {
  const dir = setupTempProject(sampleSite, [
    makeItem("item-um", { amazonUrl: "https://www.amazon.com.br/dp/B001" }),
    makeItem("item-dois", { amazonUrl: "https://www.amazon.com.br/dp/B002" }),
  ]);

  try {
    buildSite({ rootDir: dir });
    assert.equal(fs.existsSync(path.join(dir, "products", "item-dois", "index.html")), true);

    fs.writeFileSync(
      path.join(dir, "data", "products.json"),
      JSON.stringify([makeItem("item-um", { amazonUrl: "https://www.amazon.com.br/dp/B001" })], null, 2)
    );

    const second = buildSite({ rootDir: dir });
    assert.deepEqual(second.removedSlugs, ["item-dois"]);
    assert.equal(fs.existsSync(path.join(dir, "products", "item-dois")), false);
    assert.equal(fs.existsSync(path.join(dir, "products", "item-um", "index.html")), true);
    assert.equal(fs.existsSync(path.join(dir, "assets")), true);
    assert.equal(fs.existsSync(path.join(dir, "data")), true);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test("buildSite fails fast on invalid products without writing partial output", () => {
  const dir = setupTempProject(sampleSite, [makeItem("Bad Slug")]);

  try {
    assert.throws(() => buildSite({ rootDir: dir }), /slug/i);
    assert.equal(fs.existsSync(path.join(dir, "index.html")), false);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});
