# Manual do Focinho Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build the Manual do Focinho static site and zero-dependency Node.js generator for GitHub Pages (`manualdofocinho.github.io`), linking Pinterest Pins to Amazon Brasil via high-value Mini-Guia Direto product pages, a filterable Home catalog, and a `/sobre/` transparency page.

**Architecture:** A single `data/site.json` and `data/products.json` source of truth feeds a zero-dependency Node.js build script (`scripts/build.mjs`) composed of pure validation (`scripts/lib/validate.mjs`) and HTML/XML rendering (`scripts/lib/render.mjs`) modules. Running the build outputs static HTML (`index.html`, `sobre/index.html`, `<slug>/index.html`, `404.html`), `sitemap.xml`, and `robots.txt` styled by shared `assets/styles.css` and enhanced by `assets/app.js`.

**Tech Stack:** Node.js 22 ESM (zero external dependencies, `node:test` + `node:assert/strict`), semantic HTML5, pure CSS3, vanilla ES modules.

**Spec:** `docs/superpowers/specs/2026-12-16-manual-do-focinho-design.md`

## Global Constraints

- Zero external npm dependencies (`node_modules` must not exist); use Node.js built-in modules only.
- Target host is GitHub Pages root (`https://manualdofocinho.github.io`), serving static files from the `main` branch.
- All user-facing copy, UI labels, metadata (`lang="pt-BR"`), and product slugs must be in Brazilian Portuguese.
- Never display static product prices; active affiliate links must use `target="_blank" rel="sponsored noopener noreferrer"` and be paired immediately with the Amazon Associates disclosure.
- Products with `amazonUrl: ""` must still render for preview with a disabled `"Link Amazon em breve"` CTA (`aria-disabled="true"`), emit `<meta name="robots" content="noindex">`, and be excluded from `sitemap.xml`.
- Products with `image: ""` must render an intentional styled placeholder in HTML and omit `og:image` / `twitter:image` (emitting `twitter:card="summary"`).
- Analytics scripts remain unemitted unless `gaMeasurementId` or `pinterestTagId` is non-empty in `data/site.json`.
- Visual identity ("Editorial Carismático"): `#FAF6F0` background, `#F4EFE4` / `#EFE6D8` secondary surfaces, `#D85C34` primary CTA, `#355E47` trust accent, `#F5C249` badges, `#3B2D24` tactile borders/shadows, serif headings + humanist sans body.

## Review Focus

- HTML/XML special characters (`<`, `>`, `&`, `"`) inside `title`, `subtitle`, `honestTip`, `howToUse`, or `faqs` corrupting rendered markup or opening XSS vectors — pinned in Task 3 (`tests/render.test.mjs`).
- Draft/unlinked products (`amazonUrl: ""`) accidentally receiving `index` robots status, appearing in `sitemap.xml`, or rendering a broken `<a href="#">` — pinned in Task 3 (`tests/render.test.mjs`) and Task 5 (`tests/build.test.mjs`).
- Products with `pet: "ambos"` failing to match when the Home filter selects either `caes` or `gatos` — pinned in Task 4 (`tests/app-filter.test.mjs`).
- Products with `image: ""` emitting a broken `<img>` tag or stale/empty `og:image` meta tag — pinned in Task 3 (`tests/render.test.mjs`).
- Removing or setting `published: false` on a previously generated product leaving orphaned `<slug>/index.html` directories in the repo on rebuild — pinned in Task 5 (`tests/build.test.mjs`).

---

### Task 1: Repository Hygiene, Site Config & Initial Seed Catalog

**Files:**
- Create: `.gitignore`
- Create: `data/site.json`
- Create: `data/products.json`
- Test: `tests/seed-data.test.mjs`

**Interfaces:**
- Produces:
  - `data/site.json` matching `{ siteName, tagline, baseUrl, pinterestUrl, contactEmail, affiliateDisclosure, defaultOgImage, analytics: { gaMeasurementId, pinterestTagId } }`
  - `data/products.json` containing the 4 seed objects (`comedouro-lento`, `comedouro-elevado`, `bebedouro-automatico`, `coleira-com-tag`) with fields `{ slug, title, subtitle, metaDescription, pet, category, image, imageAlt, benefits, honestTip, howToUse, faqs, amazonUrl, relatedSlugs, published }`

- [ ] **Step 1: Write the failing test for seed data structure**

Create `tests/seed-data.test.mjs` asserting:
- `data/site.json` parses cleanly and includes `baseUrl === "https://manualdofocinho.github.io"`, `pinterestUrl === "https://br.pinterest.com/ManualDoFocinho/"`, `contactEmail === "manualdofocinho@proton.me"`, empty `analytics.gaMeasurementId` and `analytics.pinterestTagId`, and non-empty `affiliateDisclosure`.
- `data/products.json` parses as an array of length `4` with slugs `["comedouro-lento", "comedouro-elevado", "bebedouro-automatico", "coleira-com-tag"]`, each having 3–4 `benefits`, 1–2 `faqs`, `amazonUrl === ""`, `image === ""`, and `published === true`.

- [ ] **Step 2: Run test to verify it fails**

Run: `node --test tests/seed-data.test.mjs`
Expected: FAIL with `ENOENT` on `data/site.json` / `data/products.json`.

- [ ] **Step 3: Create `.gitignore`, `data/site.json`, and `data/products.json`**

- `.gitignore`: ignore `.superpowers/`, `.DS_Store`, `Thumbs.db`, `*.log`, `.env`.
- `data/site.json`: populate exact spec values (`siteName: "Manual do Focinho"`, `baseUrl: "https://manualdofocinho.github.io"`, `pinterestUrl: "https://br.pinterest.com/ManualDoFocinho/"`, `contactEmail: "manualdofocinho@proton.me"`, `defaultOgImage: ""`, `analytics: { gaMeasurementId: "", pinterestTagId: "" }`, clear Portuguese `tagline` and `affiliateDisclosure`).
- `data/products.json`: author authentic, concise Brazilian Portuguese Mini-Guia copy (zero prices!) for the 4 seed products (`comedouro-lento`, `comedouro-elevado`, `bebedouro-automatico`, `coleira-com-tag`), cross-linking `relatedSlugs` among them.

- [ ] **Step 4: Run test to verify it passes**

Run: `node --test tests/seed-data.test.mjs`
Expected: PASS (all assertions green).

- [ ] **Step 5: Commit**

```powershell
git add -- .gitignore data/site.json data/products.json tests/seed-data.test.mjs
git commit -m "chore: add gitignore, site config, and initial 4-product seed catalog"
```

---

### Task 2: Data Validation Module (`scripts/lib/validate.mjs`)

**Files:**
- Create: `scripts/lib/validate.mjs`
- Test: `tests/validate.test.mjs`

**Interfaces:**
- Consumes: `data/site.json` and `data/products.json` shapes from Task 1.
- Produces:
  - `RESERVED_SLUGS`: `Set(["sobre", "assets", "data", "scripts", "docs", "tests", "404"])`
  - `VALID_PETS`: `Set(["caes", "gatos", "ambos"])`
  - `isValidHttpsUrl(value: string): boolean`
  - `validateSiteConfig(site: unknown, rootDir: string): SiteConfig` (throws `Error` with descriptive message on invalid/missing fields or missing `defaultOgImage` file when non-empty)
  - `validateProducts(products: unknown, rootDir: string): Product[]` (returns normalized products with `published` defaulted to `true`; throws `Error` on duplicate/reserved/non-kebab `slug`, invalid `pet`, empty required copy fields, `benefits` outside 3–4 items or `faqs` outside 1–2 items, invalid non-empty `amazonUrl`, missing local `image` file when `image` is non-empty, or self/unknown `relatedSlugs`)

- [ ] **Step 1: Write the failing tests in `tests/validate.test.mjs`**

Test both happy path (`data/site.json` + `data/products.json` pass) and explicit failure modes:
- `validateSiteConfig` rejects non-HTTPS `baseUrl` or missing `affiliateDisclosure`.
- `validateProducts` rejects duplicate `slug`, reserved `slug` (`"sobre"`), uppercase/invalid `slug` (`"Comedouro Lento"`), invalid `pet` (`"passaros"`), `benefits` with fewer than 3 items, empty `faqs`, `amazonUrl: "http://insecure.example"`, `relatedSlugs` pointing to self or unknown slug, and non-empty `image` path that does not exist under `rootDir`.
- `validateProducts` normalizes omitted `published` to `true` and preserves `published: false`.

- [ ] **Step 2: Run test to verify it fails**

Run: `node --test tests/validate.test.mjs`
Expected: FAIL with `ERR_MODULE_NOT_FOUND` for `scripts/lib/validate.mjs`.

- [ ] **Step 3: Implement `scripts/lib/validate.mjs`**

Implement `isValidHttpsUrl`, `validateSiteConfig`, and `validateProducts` with fail-fast `Error` messages and `fs.existsSync(path.join(rootDir, relativePath))` checks for non-empty local image paths.

- [ ] **Step 4: Run test to verify it passes**

Run: `node --test tests/validate.test.mjs`
Expected: PASS.

- [ ] **Step 5: Commit**

```powershell
git add -- scripts/lib/validate.mjs tests/validate.test.mjs
git commit -m "feat: add fail-fast site and product catalog validation"
```

---

### Task 3: Static HTML, Sitemap & Robots Renderers (`scripts/lib/render.mjs`)

**Files:**
- Create: `scripts/lib/render.mjs`
- Test: `tests/render.test.mjs`

**Interfaces:**
- Consumes: validated `SiteConfig` and `Product[]` from Task 2.
- Produces:
  - `escapeHtml(value: string): string`
  - `formatPetLabel(pet: "caes" | "gatos" | "ambos"): string` (`"Cães"`, `"Gatos"`, `"Cães e Gatos"`)
  - `renderHomePage(site: SiteConfig, activeProducts: Product[]): string`
  - `renderProductPage(site: SiteConfig, product: Product, activeProducts: Product[]): string`
  - `renderSobrePage(site: SiteConfig): string`
  - `renderNotFoundPage(site: SiteConfig): string`
  - `renderSitemapXml(site: SiteConfig, activeProducts: Product[]): string`
  - `renderRobotsTxt(site: SiteConfig): string`

- [ ] **Step 1: Write the failing tests in `tests/render.test.mjs`**

Assert exact spec behaviors:
- `escapeHtml` escapes `&`, `<`, `>`, `"`, `'` and `renderProductPage` escapes `<script>` injected in `title` / `honestTip` / `faqs`.
- When `product.amazonUrl === ""`: output includes `<meta name="robots" content="noindex">`, renders disabled `"Link Amazon em breve"` (`aria-disabled="true"`), and omits `<a href="#">`.
- When `product.amazonUrl` is a valid HTTPS URL: omits `noindex`, renders primary & secondary CTA links with `target="_blank"` and `rel="sponsored noopener noreferrer"`, and renders `site.affiliateDisclosure` right below the primary CTA.
- When `product.image === ""`: omits `og:image` and `twitter:image`, emits `<meta name="twitter:card" content="summary">`, and renders the `.media-placeholder` fallback instead of `<img>`.
- When `product.image` is set (e.g. `"assets/images/comedouro-lento.webp"`): emits `<meta property="og:image" content="https://manualdofocinho.github.io/assets/images/comedouro-lento.webp">` and `twitter:card="summary_large_image"`.
- Analytics: when `gaMeasurementId` and `pinterestTagId` are `""`, neither `googletagmanager.com` nor `pinimg.com` appears; when populated, both snippets appear.
- `renderHomePage`: includes `data-pet` and `data-category` attributes on product cards plus filter buttons for `Todos`, `Cães`, `Gatos`, and unique categories.
- `renderSobrePage`: includes `site.pinterestUrl` and `mailto:${site.contactEmail}` plus affiliate transparency copy.
- `renderSitemapXml`: includes `/` and `/sobre/`, includes products with non-empty `amazonUrl`, and excludes products with `amazonUrl === ""`.
- `renderRobotsTxt`: points to `${site.baseUrl}/sitemap.xml`.

- [ ] **Step 2: Run test to verify it fails**

Run: `node --test tests/render.test.mjs`
Expected: FAIL with `ERR_MODULE_NOT_FOUND` for `scripts/lib/render.mjs`.

- [ ] **Step 3: Implement `scripts/lib/render.mjs`**

Build clean shared layout helper (`renderDocumentShell`) and the 6 page/output renderers matching Section 5.2 of the spec (including inline SVG paw logo mark, ordered Mini-Guia Direto sections: Top Bar -> Hero Media -> Problem-First Title & Summary -> Benefits -> Honest Tip -> Primary Amazon CTA + Disclosure -> How to Use -> Quick FAQs `<details>` -> Secondary CTA & Related Guides -> Footer).

- [ ] **Step 4: Run test to verify it passes**

Run: `node --test tests/render.test.mjs`
Expected: PASS.

- [ ] **Step 5: Commit**

```powershell
git add -- scripts/lib/render.mjs tests/render.test.mjs
git commit -m "feat: add static HTML, sitemap, and robots renderers"
```

---

### Task 4: "Editorial Carismático" Stylesheet & Client Filter Script (`assets/styles.css`, `assets/app.js`)

**Files:**
- Create: `assets/styles.css`
- Create: `assets/app.js`
- Test: `tests/app-filter.test.mjs`

**Interfaces:**
- Consumes: DOM classes and `data-pet` / `data-category` / `data-affiliate-cta` attributes emitted by `scripts/lib/render.mjs` in Task 3.
- Produces:
  - `assets/styles.css`: complete "Editorial Carismático" responsive design system.
  - `assets/app.js`: exports `matchesProductFilter({ pet, category }, { selectedPet, selectedCategory }): boolean` and attaches browser-guarded (`if (typeof document !== "undefined")`) Home filter interactivity (updating visible cards, `aria-pressed`, visible count / empty-filter message, and optional GA/Pinterest outbound CTA event hooks).

- [ ] **Step 1: Write the failing test in `tests/app-filter.test.mjs`**

Import `matchesProductFilter` from `../assets/app.js` and assert:
- `{ selectedPet: "todos", selectedCategory: "todas" }` matches any product.
- `{ selectedPet: "caes", selectedCategory: "todas" }` matches `pet: "caes"` AND `pet: "ambos"`, and rejects `pet: "gatos"`.
- `{ selectedPet: "gatos", selectedCategory: "todas" }` matches `pet: "gatos"` AND `pet: "ambos"`, and rejects `pet: "caes"`.
- Combined filter (`selectedPet: "gatos"`, `selectedCategory: "Hidratação"`) matches only products satisfying both conditions.

- [ ] **Step 2: Run test to verify it fails**

Run: `node --test tests/app-filter.test.mjs`
Expected: FAIL with `ERR_MODULE_NOT_FOUND` for `assets/app.js`.

- [ ] **Step 3: Implement `assets/app.js` and `assets/styles.css`**

- `assets/app.js`: export `matchesProductFilter` and wire up DOM filter pills + empty-state reset button + `[data-affiliate-cta]` click tracking when `window.gtag` or `window.pintrk` is present.
- `assets/styles.css`: implement the Editorial Carismático visual system (Google Fonts Fraunces + Plus Jakarta Sans with `Georgia, serif` / `system-ui, sans-serif` fallbacks, exact palette variables `#FAF6F0`, `#F4EFE4`, `#EFE6D8`, `#D85C34`, `#C24E29`, `#355E47`, `#F5C249`, `#3B2D24`, `#2D2018`, tactile `1.5px solid #3B2D24` borders & `0 3px 0 #3B2D24` shadows, `680px` Mini-Guia container, `1040px` Home grid, styled `.media-placeholder`, accessible focus-visible outlines, and `@media (prefers-reduced-motion: reduce)`).

- [ ] **Step 4: Run test to verify it passes**

Run: `node --test tests/app-filter.test.mjs`
Expected: PASS.

- [ ] **Step 5: Commit**

```powershell
git add -- assets/styles.css assets/app.js tests/app-filter.test.mjs
git commit -m "feat: add Editorial Carismatico styles and Home catalog filter logic"
```

---

### Task 5: Build CLI, End-to-End Tests, Initial Site Generation & README

**Files:**
- Create: `scripts/build.mjs`
- Test: `tests/build.test.mjs`
- Modify: `README.md`
- Generate: `index.html`, `sobre/index.html`, `404.html`, `sitemap.xml`, `robots.txt`, `.build-manifest.json`, `comedouro-lento/index.html`, `comedouro-elevado/index.html`, `bebedouro-automatico/index.html`, `coleira-com-tag/index.html`

**Interfaces:**
- Consumes: `validateSiteConfig`, `validateProducts` (Task 2) and all `render*` functions (Task 3).
- Produces:
  - `buildSite({ rootDir }: { rootDir: string }): { builtSlugs: string[], removedSlugs: string[] }`
  - CLI entrypoint running `buildSite({ rootDir: process.cwd() })` when `scripts/build.mjs` is executed directly (`node scripts/build.mjs`), exiting non-zero on validation errors.
  - `.build-manifest.json` tracking previously generated product slugs so removing or setting `published: false` on a product removes its stale `<slug>/` directory on rebuild without touching non-generated directories.

- [ ] **Step 1: Write the failing tests in `tests/build.test.mjs`**

Using `fs.mkdtempSync`:
- Test 1: Given valid `data/site.json`, `data/products.json` (one linked product, one `amazonUrl: ""` product, one `published: false` product) and stub `assets/`, `buildSite({ rootDir })` creates `index.html`, `sobre/index.html`, `404.html`, `sitemap.xml`, `robots.txt`, `.build-manifest.json`, and product pages for the two `published: true` products, while omitting the `published: false` product from disk and Home, and omitting the `amazonUrl: ""` product from `sitemap.xml`.
- Test 2: Updating `products.json` in the temp dir to remove or unpublish a previously built slug and calling `buildSite({ rootDir })` removes the stale `<slug>/index.html` directory cleanly.
- Test 3: Invalid `products.json` causes `buildSite` to reject/throw before writing output files.

- [ ] **Step 2: Run test to verify it fails**

Run: `node --test tests/build.test.mjs`
Expected: FAIL with `ERR_MODULE_NOT_FOUND` for `scripts/build.mjs`.

- [ ] **Step 3: Implement `scripts/build.mjs` and run `node --test`**

Implement `buildSite` and CLI main guard (`import.meta.url === pathToFileURL(process.argv[1]).href`). Run full test suite:
Run: `node --test`
Expected: All tests across all 4 test files PASS.

- [ ] **Step 4: Build the real site, update `README.md`, and verify generated output**

- Run: `node scripts/build.mjs`
- Inspect generated `index.html`, `comedouro-lento/index.html`, `sobre/index.html`, `sitemap.xml`, and `robots.txt` to confirm links, `noindex` on pending `amazonUrl: ""` products, affiliate disclosure, and Pinterest/contact details.
- Update `README.md` (in English per technical docs rule, keeping it concise) documenting how to add a new product in `data/products.json`, add its AI image in `assets/images/`, run `node scripts/build.mjs`, and run `node --test`.
- Re-run `node --test` to confirm everything passes after final edits.

- [ ] **Step 5: Commit**

```powershell
git add -- scripts/build.mjs tests/build.test.mjs README.md .build-manifest.json index.html sobre/index.html 404.html sitemap.xml robots.txt comedouro-lento/index.html comedouro-elevado/index.html bebedouro-automatico/index.html coleira-com-tag/index.html
git commit -m "feat: add static site builder and generate initial Manual do Focinho site"
```
