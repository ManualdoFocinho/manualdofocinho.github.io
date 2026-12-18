import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const ROOT = process.cwd();

test("site.json matches expected configuration", () => {
  const sitePath = path.join(ROOT, "data", "site.json");
  const site = JSON.parse(fs.readFileSync(sitePath, "utf8"));

  assert.equal(site.siteName, "Manual do Focinho");
  assert.equal(site.baseUrl, "https://manualdofocinho.github.io");
  assert.equal(site.pinterestUrl, "https://br.pinterest.com/ManualDoFocinho/");
  assert.equal(site.contactEmail, "manualdofocinho@proton.me");
  assert.equal(site.favicon, "assets/images/perfil-manual-do-focinho.jpg");
  assert.equal(site.defaultOgImage, "");
  assert.equal(site.pinterestDomainVerify, "7e3c805163b2693d1ae1c7ac1b51fb0f");
  assert.deepEqual(site.analytics, { gaMeasurementId: "", pinterestTagId: "" });
  assert.equal(fs.existsSync(path.join(ROOT, ".nojekyll")), true);
  assert.ok(site.tagline && site.tagline.length > 10);
  assert.ok(site.affiliateDisclosure && site.affiliateDisclosure.includes("Amazon"));
});

test("products.json contains the 20 curated products with images and patalegre-20 links", () => {
  const productsPath = path.join(ROOT, "data", "products.json");
  const products = JSON.parse(fs.readFileSync(productsPath, "utf8"));

  assert.equal(Array.isArray(products), true);
  assert.equal(products.length, 20);

  const slugs = products.map((p) => p.slug);
  assert.deepEqual(slugs, [
    "comedouro-lento",
    "comedouro-elevado",
    "bebedouro-automatico",
    "coleira-com-tag",
    "escova-autolimpante-pet",
    "limpa-patas-pos-passeio",
    "rampa-cama-pet",
    "guia-maos-livres-cachorro",
    "comedouro-elevado-porcelana-gato",
    "cama-gato-janela1",
    "alimentador-automatico-pet",
    "portao-cachorro-sem-furar",
    "capa-banco-carro-pet",
    "comedouro-bola-devagar",
    "kit-anti-ansiedade-cao",
    "cama-caverna-gato-feltro",
    "toca-feltro-gato-aconchegante",
    "placa-id-pet-aco-inox",
    "sanitario-cachorro-pratico",
    "caixa-areia-fechada-gaveta",
  ]);

  for (const product of products) {
    assert.ok(product.title.length > 10);
    assert.ok(product.subtitle.length > 10);
    assert.ok(product.metaDescription.length > 20);
    assert.ok(["caes", "gatos", "ambos"].includes(product.pet));
    assert.ok(product.category.length > 2);
    assert.ok(
      product.image.startsWith("assets/images/") &&
        (product.image.endsWith(".jpg") || product.image.endsWith(".png"))
    );
    assert.equal(fs.existsSync(path.join(ROOT, product.image)), true);
    assert.ok(product.imageAlt.length > 5);
    assert.ok(product.benefits.length >= 3 && product.benefits.length <= 4);
    assert.ok(product.honestTip.length > 10);
    assert.ok(product.howToUse.length > 10);
    assert.ok(product.faqs.length >= 1 && product.faqs.length <= 2);
    assert.ok(product.amazonUrl.startsWith("https://www.amazon.com.br/"));
    assert.ok(product.amazonUrl.includes("tag=patalegre-20"));
    assert.ok(Array.isArray(product.relatedSlugs) && product.relatedSlugs.length >= 2);
    assert.equal(product.published, true);
  }
});
