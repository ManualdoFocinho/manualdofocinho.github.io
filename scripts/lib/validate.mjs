import fs from "node:fs";
import path from "node:path";

export const RESERVED_SLUGS = new Set([
  "sobre",
  "privacidade",
  "products",
  "assets",
  "data",
  "scripts",
  "docs",
  "tests",
  "404",
]);

export const VALID_PETS = new Set(["caes", "gatos", "ambos"]);

const KEBAB_SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const SAFE_ID_TOKEN_RE = /^[A-Za-z0-9_-]+$/;

function assertOptionalIdToken(value, label) {
  if (value === undefined) {
    return "";
  }
  if (typeof value !== "string") {
    throw new Error(`Invalid ${label}: expected a string`);
  }
  const trimmed = value.trim();
  if (trimmed && !SAFE_ID_TOKEN_RE.test(trimmed)) {
    throw new Error(`Invalid ${label}: contains unsupported characters`);
  }
  return trimmed;
}

/**
 * Checks whether a value is a well-formed HTTPS URL.
 * @param {unknown} value
 * @returns {boolean}
 */
export function isValidHttpsUrl(value) {
  if (typeof value !== "string" || !value.trim()) {
    return false;
  }
  try {
    const parsed = new URL(value);
    return parsed.protocol === "https:";
  } catch {
    return false;
  }
}

function assertNonEmptyString(value, label) {
  if (typeof value !== "string" || !value.trim()) {
    throw new Error(`Invalid or missing ${label}: expected a non-empty string`);
  }
  return value.trim();
}

function hasExactPathCasing(resolvedRoot, relativePath) {
  const segments = relativePath.split(path.sep).filter(Boolean);
  let current = resolvedRoot;
  for (const segment of segments) {
    const entries = fs.readdirSync(current);
    if (!entries.includes(segment)) {
      return false;
    }
    current = path.join(current, segment);
  }
  return true;
}

function assertLocalAssetExists(relativePath, label, rootDir) {
  if (typeof relativePath !== "string") {
    throw new Error(`Invalid ${label}: expected a string`);
  }
  const trimmed = relativePath.trim();
  if (!trimmed) {
    return "";
  }
  const resolvedRoot = path.resolve(rootDir);
  const fullPath = path.resolve(resolvedRoot, trimmed);
  if (!fullPath.startsWith(resolvedRoot + path.sep)) {
    throw new Error(`Invalid ${label}: path escapes project root (${trimmed})`);
  }
  if (!fs.existsSync(fullPath)) {
    throw new Error(`Invalid ${label}: file not found at ${trimmed}`);
  }
  if (!fs.statSync(fullPath).isFile()) {
    throw new Error(`Invalid ${label}: expected a file at ${trimmed}`);
  }
  const normalizedRel = path.relative(resolvedRoot, fullPath);
  if (!hasExactPathCasing(resolvedRoot, normalizedRel)) {
    throw new Error(`Invalid ${label}: exact case mismatch at ${trimmed}`);
  }
  return normalizedRel.replace(/\\/g, "/");
}

/**
 * Validates and normalizes `data/site.json`.
 * @param {unknown} site
 * @param {string} rootDir
 */
export function validateSiteConfig(site, rootDir) {
  if (!site || typeof site !== "object" || Array.isArray(site)) {
    throw new Error("Invalid site config: expected a JSON object");
  }

  const siteName = assertNonEmptyString(site.siteName, "siteName");
  const tagline = assertNonEmptyString(site.tagline, "tagline");
  const baseUrlRaw = assertNonEmptyString(site.baseUrl, "baseUrl");
  if (!isValidHttpsUrl(baseUrlRaw)) {
    throw new Error(`Invalid baseUrl: must be an https:// URL (${baseUrlRaw})`);
  }
  const baseUrl = baseUrlRaw.replace(/\/+$/, "");

  const pinterestUrl = assertNonEmptyString(site.pinterestUrl, "pinterestUrl");
  if (!isValidHttpsUrl(pinterestUrl)) {
    throw new Error(`Invalid pinterestUrl: must be an https:// URL (${pinterestUrl})`);
  }

  const contactEmail = assertNonEmptyString(site.contactEmail, "contactEmail");
  if (!contactEmail.includes("@")) {
    throw new Error(`Invalid contactEmail: ${contactEmail}`);
  }

  const affiliateDisclosure = assertNonEmptyString(
    site.affiliateDisclosure,
    "affiliateDisclosure"
  );
  const favicon = assertLocalAssetExists(site.favicon ?? "", "favicon", rootDir);
  const defaultOgImage = assertLocalAssetExists(
    site.defaultOgImage ?? "",
    "defaultOgImage",
    rootDir
  );

  const analyticsRaw = site.analytics ?? {};
  if (typeof analyticsRaw !== "object" || Array.isArray(analyticsRaw)) {
    throw new Error("Invalid analytics config: expected an object");
  }

  const pinterestDomainVerify = assertOptionalIdToken(
    site.pinterestDomainVerify ?? "",
    "pinterestDomainVerify"
  );
  const gaMeasurementId = assertOptionalIdToken(
    analyticsRaw.gaMeasurementId ?? "",
    "analytics.gaMeasurementId"
  );
  const pinterestTagId = assertOptionalIdToken(
    analyticsRaw.pinterestTagId ?? "",
    "analytics.pinterestTagId"
  );

  return {
    siteName,
    tagline,
    baseUrl,
    pinterestUrl,
    contactEmail,
    affiliateDisclosure,
    favicon,
    defaultOgImage,
    pinterestDomainVerify,
    analytics: {
      gaMeasurementId,
      pinterestTagId,
    },
  };
}

function validateSingleProduct(raw, index, rootDir) {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    throw new Error(`Invalid product at index ${index}: expected an object`);
  }

  const slug = assertNonEmptyString(raw.slug, `products[${index}].slug`);
  if (!KEBAB_SLUG_RE.test(slug)) {
    throw new Error(`Invalid slug "${slug}": must be lowercase kebab-case`);
  }
  if (RESERVED_SLUGS.has(slug)) {
    throw new Error(`Invalid slug "${slug}": slug is reserved`);
  }

  const title = assertNonEmptyString(raw.title, `${slug}.title`);
  const subtitle = assertNonEmptyString(raw.subtitle, `${slug}.subtitle`);
  const metaDescription = assertNonEmptyString(
    raw.metaDescription,
    `${slug}.metaDescription`
  );

  if (!VALID_PETS.has(raw.pet)) {
    throw new Error(`Invalid pet "${raw.pet}" on "${slug}": expected caes, gatos, or ambos`);
  }

  const category = assertNonEmptyString(raw.category, `${slug}.category`);
  const image = assertLocalAssetExists(raw.image ?? "", `${slug}.image`, rootDir);
  const imageAlt = assertNonEmptyString(raw.imageAlt, `${slug}.imageAlt`);

  if (!Array.isArray(raw.benefits) || raw.benefits.length < 3 || raw.benefits.length > 4) {
    throw new Error(`Invalid benefits on "${slug}": expected 3 to 4 items`);
  }
  const benefits = raw.benefits.map((item, i) =>
    assertNonEmptyString(item, `${slug}.benefits[${i}]`)
  );

  const honestTip = assertNonEmptyString(raw.honestTip, `${slug}.honestTip`);
  const howToUse = assertNonEmptyString(raw.howToUse, `${slug}.howToUse`);

  if (!Array.isArray(raw.faqs) || raw.faqs.length < 1 || raw.faqs.length > 2) {
    throw new Error(`Invalid faqs on "${slug}": expected 1 to 2 items`);
  }
  const faqs = raw.faqs.map((faq, i) => {
    if (!faq || typeof faq !== "object") {
      throw new Error(`Invalid ${slug}.faqs[${i}]: expected an object`);
    }
    return {
      question: assertNonEmptyString(faq.question, `${slug}.faqs[${i}].question`),
      answer: assertNonEmptyString(faq.answer, `${slug}.faqs[${i}].answer`),
    };
  });

  const amazonUrl = typeof raw.amazonUrl === "string" ? raw.amazonUrl.trim() : "";
  if (raw.amazonUrl !== undefined && typeof raw.amazonUrl !== "string") {
    throw new Error(`Invalid amazonUrl on "${slug}": expected a string`);
  }
  if (amazonUrl !== "" && !isValidHttpsUrl(amazonUrl)) {
    throw new Error(`Invalid amazonUrl on "${slug}": must be empty or an https:// URL`);
  }

  if (!Array.isArray(raw.relatedSlugs)) {
    throw new Error(`Invalid relatedSlugs on "${slug}": expected an array`);
  }
  const relatedSlugs = raw.relatedSlugs.map((s, i) =>
    assertNonEmptyString(s, `${slug}.relatedSlugs[${i}]`)
  );

  const published = raw.published === undefined ? true : Boolean(raw.published);
  if (raw.published !== undefined && typeof raw.published !== "boolean") {
    throw new Error(`Invalid published on "${slug}": expected a boolean`);
  }

  return {
    slug,
    title,
    subtitle,
    metaDescription,
    pet: raw.pet,
    category,
    image,
    imageAlt,
    benefits,
    honestTip,
    howToUse,
    faqs,
    amazonUrl,
    relatedSlugs,
    published,
  };
}

/**
 * Validates and normalizes `data/products.json`.
 * @param {unknown} products
 * @param {string} rootDir
 */
export function validateProducts(products, rootDir) {
  if (!Array.isArray(products)) {
    throw new Error("Invalid products catalog: expected a JSON array");
  }

  const seenSlugs = new Set();
  const normalized = products.map((raw, index) => {
    const product = validateSingleProduct(raw, index, rootDir);
    if (seenSlugs.has(product.slug)) {
      throw new Error(`Duplicate product slug detected: "${product.slug}"`);
    }
    seenSlugs.add(product.slug);
    return product;
  });

  for (const product of normalized) {
    for (const rel of product.relatedSlugs) {
      if (rel === product.slug) {
        throw new Error(`Invalid relatedSlugs on "${product.slug}": cannot reference self`);
      }
      if (!seenSlugs.has(rel)) {
        throw new Error(
          `Invalid relatedSlugs on "${product.slug}": unknown slug "${rel}"`
        );
      }
    }
  }

  return normalized;
}
