import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import {
  isValidHttpsUrl,
  validateSiteConfig,
  validateProducts,
} from "../scripts/lib/validate.mjs";

const ROOT = process.cwd();

function makeValidProduct(overrides = {}) {
  return {
    slug: "comedouro-teste",
    title: "Comedouro Teste: ajuda na digestao do pet",
    subtitle: "Subtitulo claro para o mini-guia.",
    metaDescription: "Descricao SEO com tamanho adequado para o snippet.",
    pet: "caes",
    category: "Alimentacao",
    image: "",
    imageAlt: "Foto ilustrativa do comedouro teste",
    benefits: ["Beneficio 1", "Beneficio 2", "Beneficio 3"],
    honestTip: "Ponto de atencao sincero para tutores.",
    howToUse: "Instrucao pratica de uso diario.",
    faqs: [{ question: "Serve para caes pequenos?", answer: "Sim, escolha o porte P." }],
    amazonUrl: "",
    relatedSlugs: [],
    ...overrides,
  };
}

test("isValidHttpsUrl accepts valid https URLs and rejects http/invalid strings", () => {
  assert.equal(isValidHttpsUrl("https://www.amazon.com.br/dp/B000000"), true);
  assert.equal(isValidHttpsUrl("http://www.amazon.com.br/dp/B000000"), false);
  assert.equal(isValidHttpsUrl("not-a-url"), false);
  assert.equal(isValidHttpsUrl(""), false);
});

test("validateSiteConfig accepts real site.json and rejects invalid configs", () => {
  const realSite = JSON.parse(fs.readFileSync(path.join(ROOT, "data", "site.json"), "utf8"));
  const validated = validateSiteConfig(realSite, ROOT);
  assert.equal(validated.baseUrl, "https://manualdofocinho.github.io");

  assert.throws(
    () => validateSiteConfig({ ...realSite, baseUrl: "http://manualdofocinho.github.io" }, ROOT),
    /baseUrl/i
  );
  assert.throws(
    () => validateSiteConfig({ ...realSite, affiliateDisclosure: "   " }, ROOT),
    /affiliateDisclosure/i
  );
  assert.throws(
    () => validateSiteConfig({ ...realSite, defaultOgImage: "assets/images/missing.png" }, ROOT),
    /defaultOgImage/i
  );
  assert.throws(
    () => validateSiteConfig({ ...realSite, favicon: "assets/images/missing-icon.jpg" }, ROOT),
    /favicon/i
  );
  assert.throws(
    () => validateSiteConfig({ ...realSite, pinterestDomainVerify: "bad token!" }, ROOT),
    /pinterestDomainVerify/i
  );
  assert.throws(
    () =>
      validateSiteConfig(
        { ...realSite, analytics: { gaMeasurementId: "G-123';alert(1)", pinterestTagId: "" } },
        ROOT
      ),
    /gaMeasurementId/i
  );
  assert.throws(
    () =>
      validateSiteConfig(
        { ...realSite, analytics: { gaMeasurementId: "", pinterestTagId: "abc 123" } },
        ROOT
      ),
    /pinterestTagId/i
  );

  const withValidIds = validateSiteConfig(
    {
      ...realSite,
      pinterestDomainVerify: "0f07ad351f0f3cc0f9d7a6191cc23e75",
      analytics: { gaMeasurementId: "G-TEST1234", pinterestTagId: "26123456789" },
    },
    ROOT
  );
  assert.equal(withValidIds.pinterestDomainVerify, "0f07ad351f0f3cc0f9d7a6191cc23e75");
});

test("validateProducts accepts real products.json and defaults omitted published to true", () => {
  const realProducts = JSON.parse(fs.readFileSync(path.join(ROOT, "data", "products.json"), "utf8"));
  const validatedReal = validateProducts(realProducts, ROOT);
  assert.equal(validatedReal.length, 10);

  const normalized = validateProducts(
    [makeValidProduct(), makeValidProduct({ slug: "segundo-item", published: false })],
    ROOT
  );
  assert.equal(normalized[0].published, true);
  assert.equal(normalized[1].published, false);
});

test("validateProducts rejects invalid slugs, pets, counts, URLs, relatedSlugs, and missing images", () => {
  assert.throws(
    () => validateProducts([makeValidProduct(), makeValidProduct()], ROOT),
    /duplicate/i
  );
  assert.throws(
    () => validateProducts([makeValidProduct({ slug: "sobre" })], ROOT),
    /reserved/i
  );
  assert.throws(
    () => validateProducts([makeValidProduct({ slug: "privacidade" })], ROOT),
    /reserved/i
  );
  assert.throws(
    () => validateProducts([makeValidProduct({ slug: "Comedouro Lento" })], ROOT),
    /slug/i
  );
  assert.throws(
    () => validateProducts([makeValidProduct({ pet: "passaros" })], ROOT),
    /pet/i
  );
  assert.throws(
    () => validateProducts([makeValidProduct({ benefits: ["A", "B"] })], ROOT),
    /benefits/i
  );
  assert.throws(
    () => validateProducts([makeValidProduct({ faqs: [] })], ROOT),
    /faqs/i
  );
  assert.throws(
    () => validateProducts([makeValidProduct({ amazonUrl: "http://amazon.com.br/dp/123" })], ROOT),
    /amazonUrl/i
  );
  assert.throws(
    () => validateProducts([makeValidProduct({ relatedSlugs: ["comedouro-teste"] })], ROOT),
    /relatedSlugs/i
  );
  assert.throws(
    () => validateProducts([makeValidProduct({ relatedSlugs: ["nao-existe"] })], ROOT),
    /relatedSlugs/i
  );

  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "focinho-val-"));
  try {
    assert.throws(
      () => validateProducts([makeValidProduct({ image: "assets/images/missing.webp" })], tmpDir),
      /image/i
    );

    const imagesDir = path.join(tmpDir, "assets", "images");
    fs.mkdirSync(imagesDir, { recursive: true });
    fs.writeFileSync(path.join(imagesDir, "pic.webp"), "stub");

    assert.throws(
      () => validateProducts([makeValidProduct({ image: "assets/images" })], tmpDir),
      /file/i
    );

    assert.throws(
      () => validateProducts([makeValidProduct({ image: "assets/images/Pic.webp" })], tmpDir),
      /exact|case/i
    );

    const normalizedPic = validateProducts(
      [makeValidProduct({ image: "./assets/images/pic.webp" })],
      tmpDir
    );
    assert.equal(normalizedPic[0].image, "assets/images/pic.webp");
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});
