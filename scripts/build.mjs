import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import {
  RESERVED_SLUGS,
  validateProducts,
  validateSiteConfig,
} from "./lib/validate.mjs";
import {
  renderHomePage,
  renderNotFoundPage,
  renderPrivacidadePage,
  renderProductPage,
  renderRobotsTxt,
  renderSitemapXml,
  renderSobrePage,
} from "./lib/render.mjs";

const MANIFEST_FILENAME = ".build-manifest.json";

function readJsonFile(filePath) {
  const raw = fs.readFileSync(filePath, "utf8");
  return JSON.parse(raw);
}

function readPreviousManifest(manifestPath) {
  if (!fs.existsSync(manifestPath)) {
    return [];
  }
  const parsed = readJsonFile(manifestPath);
  return Array.isArray(parsed?.slugs) ? parsed.slugs : [];
}

function writeTextFile(filePath, content) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, content, "utf8");
}

/**
 * Validates catalog data and writes the static GitHub Pages output into `rootDir`.
 * @param {{ rootDir: string }} options
 * @returns {{ builtSlugs: string[], removedSlugs: string[] }}
 */
export function buildSite({ rootDir }) {
  const resolvedRoot = path.resolve(rootDir);
  const siteRaw = readJsonFile(path.join(resolvedRoot, "data", "site.json"));
  const productsRaw = readJsonFile(path.join(resolvedRoot, "data", "products.json"));

  const site = validateSiteConfig(siteRaw, resolvedRoot);
  const allProducts = validateProducts(productsRaw, resolvedRoot);
  const activeProducts = allProducts.filter((product) => product.published);
  const builtSlugs = activeProducts.map((product) => product.slug);
  const builtSet = new Set(builtSlugs);

  const manifestPath = path.join(resolvedRoot, MANIFEST_FILENAME);
  const previousSlugs = readPreviousManifest(manifestPath);
  const removedSlugs = [];

  const productsRoot = path.join(resolvedRoot, "products");
  for (const oldSlug of previousSlugs) {
    if (
      typeof oldSlug === "string" &&
      oldSlug &&
      !builtSet.has(oldSlug) &&
      !RESERVED_SLUGS.has(oldSlug)
    ) {
      const targetDir = path.resolve(productsRoot, oldSlug);
      if (targetDir.startsWith(productsRoot + path.sep) && fs.existsSync(targetDir)) {
        fs.rmSync(targetDir, { recursive: true, force: true });
        removedSlugs.push(oldSlug);
      }
    }
  }

  writeTextFile(path.join(resolvedRoot, "index.html"), renderHomePage(site, activeProducts));
  writeTextFile(path.join(resolvedRoot, "sobre", "index.html"), renderSobrePage(site));
  writeTextFile(
    path.join(resolvedRoot, "privacidade", "index.html"),
    renderPrivacidadePage(site)
  );
  writeTextFile(path.join(resolvedRoot, "404.html"), renderNotFoundPage(site));
  writeTextFile(
    path.join(resolvedRoot, "sitemap.xml"),
    renderSitemapXml(site, activeProducts)
  );
  writeTextFile(path.join(resolvedRoot, "robots.txt"), renderRobotsTxt(site));

  for (const product of activeProducts) {
    writeTextFile(
      path.join(productsRoot, product.slug, "index.html"),
      renderProductPage(site, product, activeProducts)
    );
  }

  writeTextFile(
    manifestPath,
    JSON.stringify({ slugs: builtSlugs }, null, 2) + "\n"
  );

  return { builtSlugs, removedSlugs };
}

const isCliEntry =
  process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href;

if (isCliEntry) {
  try {
    const { builtSlugs, removedSlugs } = buildSite({ rootDir: process.cwd() });
    console.log(
      `Built Manual do Focinho (${builtSlugs.length} guides: ${builtSlugs.join(", ") || "none"}; removed: ${removedSlugs.length})`
    );
  } catch (error) {
    console.error(`Build failed: ${error.message}`);
    process.exitCode = 1;
  }
}
