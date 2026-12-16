# Manual do Focinho — Design Specification

**Date:** 2026-12-16
**Repository:** `manualdofocinho.github.io`
**Target Host:** GitHub Pages (`https://manualdofocinho.github.io`)

---

## 1. Intent & Why

**Manual do Focinho** is a Brazilian Portuguese (`pt-BR`) curated pet-product guide connecting Pinterest Pin traffic to Amazon Brasil affiliate product pages.

Pinterest blocks or penalizes automatic redirects and doorway links, and both Pinterest and Amazon Associates penalize thin "bridge pages" that offer no value beyond an affiliate button. The goal is to turn every Pin click into a fast, helpful, trustworthy **Mini-Guia Direto** that solves a real everyday pet-care problem (anxiety, posture, hydration, safety) with affordable, quality products—earning user trust and higher click-through intent before sending the visitor to Amazon.

---

## 2. Goals, Non-Goals & Anti-Goals

### Goals
- Provide dedicated, clean-URL static landing pages (`/<slug>/`) tailored to mobile Pinterest visitors (20–40 second scan).
- Deliver genuine educational value on every product page (problem addressed, practical benefits, an honest caveat, usage/selection tip, and 1–2 quick FAQs) so pages stand on their own merit.
- Offer a browsable, filterable Home catalog (`/`) for visitors arriving from the Pinterest profile bio (`https://br.pinterest.com/ManualDoFocinho/`) or exploring more recommendations, plus a `/sobre/` transparency page.
- Bake per-product `<title>`, `<meta name="description">`, canonical URLs, and Open Graph (`og:*`) / Twitter metadata directly into static HTML for Pinterest and search crawlers.
- Automatically guard draft/unlinked products (`amazonUrl: ""`) with `<meta name="robots" content="noindex">` and exclude them from `sitemap.xml` until their real Amazon affiliate link is added.
- Make publishing a new Pin/product trivial: add one structured JSON entry + image file and run a single zero-dependency build script.

### Non-Goals (v1)
- Multi-variant or multi-product comparison pages (each Mini-Guia points to **1 single specific Amazon product** for now).
- Server-side rendering, user accounts, comments, shopping cart, or external headless CMS.
- Automated Amazon PA-API integration or dynamic price fetching.
- Bundling third-party JS frameworks or complex CSS toolchains (`node_modules`).

### Anti-Goals
- Automatic redirects (`meta refresh` or `window.location` redirects) or empty doorway pages.
- Hardcoded prices in text or buttons (violates Amazon Associates policy).
- Downloading and re-hosting Amazon listing images (violates Amazon Associates policy; images are owner-generated AI assets).
- Unmaintainable duplicated HTML files across dozens of products.

---

## 3. Constraints & Platform Compliance

1. **Amazon Associates (Brasil):**
   - Never display static product prices; the primary CTA invites the visitor to check the live price on Amazon (*"Conferir preço na Amazon →"*).
   - Every product page (directly below the primary CTA) and the site footer / `/sobre/` page must display a clear affiliate disclosure (e.g., *"Como associado da Amazon, podemos receber comissão por compras qualificadas, sem custo extra para você."*).
   - Outbound Amazon affiliate links must carry `target="_blank"` and `rel="sponsored noopener noreferrer"`.
   - Product visuals must be owner-supplied (AI-generated images matching the Pinterest Pin aesthetic), stored locally in `assets/images/`. When an image is not yet supplied, render an intentional, styled placeholder frame rather than broken image links.
2. **Pinterest & GitHub Pages:**
   - Static hosting on GitHub Pages (`main` branch, root directory).
   - Clean directory URLs (`/<slug>/index.html` served at `/<slug>/`) with full static HTML and Open Graph tags.
   - Mobile-first layout (majority of Pinterest clicks occur on smartphones).
   - All user-facing copy, UI labels, metadata, and slugs in Brazilian Portuguese (`lang="pt-BR"`).

---

## 4. Approaches Considered

*(A client-side SPA using `produto.html?id=...` was rejected upfront because Pinterest's scraper and SEO crawlers require per-URL static HTML `<title>` and `og:*` metadata.)*

1. **Approach 1 — JSON Catalog + Zero-Dependency Static Generator (Selected):**
   - Maintain product data in `data/products.json` and global settings in `data/site.json`. A small Node.js script (`scripts/build.mjs`, zero external npm dependencies) validates the data and generates `/index.html`, `/sobre/index.html`, `/<slug>/index.html`, `/404.html`, `/sitemap.xml`, and `/robots.txt` using shared templates and pure CSS/JS assets.
   - *Trade-off:* Requires running `node scripts/build.mjs` (locally before pushing, or optionally via GitHub Actions later) when adding/updating products, in exchange for zero `node_modules` maintenance, guaranteed layout consistency across all product pages, and baked-in per-URL Open Graph metadata.
2. **Approach 2 — Hand-Written Static HTML per Product:**
   - Manually copy an HTML template into `/<slug>/index.html` for each product.
   - *Trade-off:* Zero build step, but any layout, disclosure, or footer improvement requires manually editing every existing HTML file—error-prone once the catalog grows past 10–15 Pins.
3. **Approach 3 — Full Static Site Generator (Astro / Eleventy):**
   - Standard npm-based SSG with `package.json`, dependencies, and Actions build pipeline.
   - *Trade-off:* Powerful for large multi-format editorial blogs, but unnecessary dependency weight and tooling overhead for a 3-template site.

**Why Approach 1:** Keeps the repository dependency-free and dead-simple for GitHub Pages while eliminating manual HTML duplication and enforcing schema/link validation before deployment.

---

## 5. Architecture, Visual Design & Content

### 5.1 Visual Identity ("Editorial Carismático")
A warm, approachable hybrid between editorial coziness and tactile personality:
- **Color Palette:**
  - Page canvas: `#FAF6F0` (warm sand/cream)
  - Secondary surface / card accent: `#F4EFE4` and `#EFE6D8`
  - Primary CTA & action accent: `#D85C34` (terracotta, darker hover `#C24E29`)
  - Trust & positive accents: `#355E47` (olive forest green)
  - Category/pet badges: `#F5C249` (honey yellow)
  - Ink & tactile borders: `#2D2018` (heading ink), `#4A382C` (body ink), `#3B2D24` (crisp 1.5px tactile borders and `0 3px 0 #3B2D24` button/pill shadows)
- **Typography:** Warm editorial serif for headings paired with clean humanist sans-serif for body/UI (loaded safely with `Georgia, serif` and `system-ui, sans-serif` fallbacks), prioritizing mobile legibility (`16px`+ base body size, generous line height).
- **Motion & Accessibility:** Semantic HTML5 landmarks, keyboard-focusable controls, sufficient color contrast across all badges/buttons, and `prefers-reduced-motion` support.

### 5.2 Pages & Routes

#### A. Home / Catalog (`/index.html`)
- Compact brand header with Manual do Focinho mark and link to `/sobre/`.
- Concise hero introducing the curation promise: practical, affordable pet well-being finds for dogs and cats.
- Client-side interactive filter bar:
  - **Pet filter:** `Todos`, `Cães`, `Gatos` (products tagged `"ambos"` appear under both `Cães` and `Gatos` as well as `Todos`).
  - **Category filter:** `Todas`, plus the distinct categories present in the catalog (e.g., `Alimentação`, `Hidratação`, `Passeio & Segurança`).
- Responsive card grid showing each active product's image (or styled placeholder), pet/category badge, benefit-oriented title, 1-line hook, and link to `/<slug>/` (including initial seed products while `amazonUrl` is pending so the live site can be previewed).
- Consistent footer with affiliate disclosure, Pinterest profile link (`https://br.pinterest.com/ManualDoFocinho/`), contact email (`manualdofocinho@proton.me`), and link to `/sobre/`.

#### B. Mini-Guia Direto (`/<slug>/index.html`)
Single-column mobile-first layout (`max-width: 680px` reading container) structured in strict reading order:
1. **Top Bar:** Clickable brand link back to `/` + Pet & Category pill (e.g., `Cães • Alimentação`).
2. **Hero Media Frame:** Owner-supplied AI image (`assets/images/...`) inside a framed rounded container (`#3B2D24` border). If no image file is configured yet, displays a clean styled placeholder box with a subtle icon and caption.
3. **Problem-First Title & Summary:** Clear `<h1>` focused on the pet problem solved + 1–2 line summary.
4. **"Por que vale a pena" (Benefits):** 3–4 concise, scannable bullet points.
5. **"Dica honesta" (Caveat):** Highlighted callout box (`#355E47` left accent) stating 1 candid limitation or buyer watch-out (e.g., snout shape, pet size, adaptation period).
6. **Primary Amazon CTA + Disclosure:** High-contrast tactile terracotta button (*"Conferir preço na Amazon →"*) with `target="_blank" rel="sponsored noopener noreferrer"`, followed immediately by the short Amazon Associates disclosure. If `amazonUrl` is empty (`""`) while pending the owner's affiliate link, the page still renders for preview with a disabled `"Link Amazon em breve"` button (`aria-disabled="true"`), emits `<meta name="robots" content="noindex">`, and is excluded from `/sitemap.xml` until `amazonUrl` is populated.
7. **"Como escolher e usar na prática":** 2–3 lines of actionable, product-specific guidance that delivers immediate value to the reader.
8. **"Dúvidas rápidas":** 1–2 short Q&A items specific to that product (using accessible `<details>`/`<summary>` or clean stacked Q&A blocks).
9. **Secondary Subtle CTA + Related Guides:** A compact secondary link/button to Amazon at the bottom of the article, followed by **"Outros achados do Manual do Focinho"** (up to 2–3 related Mini-Guia cards) and a link back to the full catalog (`/`).
10. **Footer:** Affiliate disclosure + link to `/sobre/`.

#### C. Transparency Page (`/sobre/index.html`)
- Explains the mission of Manual do Focinho, curation criteria (everyday problem-solving + cost-benefit), why AI/original visuals are used, the full Amazon Associates affiliate disclosure, link to the official Pinterest profile (`https://br.pinterest.com/ManualDoFocinho/`), and contact email (`manualdofocinho@proton.me`).

#### D. Utility Outputs & Social Tag Fallback (Builder Call)
- `/404.html`: Branded error page with a clear button back to `/`.
- `/sitemap.xml` and `/robots.txt`: Generated from `site.baseUrl`, including `/`, `/sobre/`, and every product with a non-empty `amazonUrl` (products with `amazonUrl: ""` are excluded from `sitemap.xml` and carry `<meta name="robots" content="noindex">`).
- **Social/OG Fallback (our call):** When a product's `image` is empty (`""`), templates omit `og:image` and `twitter:image` and emit `twitter:card="summary"` so Pinterest/social crawlers do not cache a generic placeholder. Once a local image path is set, templates emit `og:image` (resolved against `site.baseUrl`) and `twitter:card="summary_large_image"`. Home and `/sobre/` follow the same rule using an optional `defaultOgImage` in `data/site.json` (empty by default).

### 5.3 Data Schema & Validation (`data/site.json`, `data/products.json`)
- `data/site.json`:
  - `siteName`, `tagline`, `baseUrl` (`https://manualdofocinho.github.io`), `pinterestUrl` (`https://br.pinterest.com/ManualDoFocinho/`), `contactEmail` (`manualdofocinho@proton.me`), `affiliateDisclosure`, `defaultOgImage` (`""`), `analytics` (`{ gaMeasurementId: "", pinterestTagId: "" }`).
  - When both analytics IDs are empty, zero external tracking scripts are emitted. When configured, `<head>` injects the corresponding tag and attaches a lightweight click listener on `[data-affiliate-cta]` to log outbound affiliate clicks.
- `data/products.json`: Array of product entries with fields:
  - `slug` (kebab-case URL segment, unique, validated against reserved names like `sobre`, `assets`, `data`, `scripts`)
  - `title`, `subtitle`, `metaDescription`
  - `pet` (`"caes" | "gatos" | "ambos"`)
  - `category` (string, e.g. `"Alimentação"`, `"Hidratação"`, `"Passeio & Segurança"`)
  - `image` (optional relative path under `assets/images/`, e.g. `"assets/images/comedouro-lento.webp"`, or `""` when pending)
  - `imageAlt`
  - `benefits` (array of 3–4 non-empty strings)
  - `honestTip` (non-empty string)
  - `howToUse` (non-empty string)
  - `faqs` (array of 1–2 `{ question, answer }` objects)
  - `amazonUrl` (valid `https://` URL string, or `""` while pending owner affiliate link—triggers `noindex` + disabled CTA + sitemap exclusion)
  - `relatedSlugs` (array of valid slugs in `products.json`, excluding self)
  - `published` (optional boolean, defaults to `true`; setting `false` hides a work-in-progress entry completely from build output and Home)
- **Fail-Fast Validation in `scripts/build.mjs`:**
  - Rejects duplicate slugs, reserved slugs, invalid `pet` values, empty required copy arrays/fields, missing local image files (when `image` is non-empty), non-`https://` `amazonUrl` values (when non-empty), and unknown `relatedSlugs`.
  - All HTML interpolations are safely escaped to prevent malformed markup.

### 5.4 Initial Seed Products (4 Products)
1. `comedouro-lento` — Comedouro Lento Antiansiedade (`caes`, `Alimentação`)
2. `comedouro-elevado` — Comedouro Elevado Ergonômico (`ambos`, `Alimentação`)
3. `bebedouro-automatico` — Bebedouro Automático / Fonte de Água (`ambos`, `Hidratação`)
4. `coleira-com-tag` — Coleira com Tag de Identificação (`ambos`, `Passeio & Segurança`)

Each initial entry ships with complete, authentic Brazilian Portuguese Mini-Guia copy, `image: ""` (rendering the clean visual placeholder until AI art is added), and `amazonUrl: ""` (ready for the owner to paste their Amazon Associates short/full links and rebuild).

### 5.5 Repository Hygiene
- `.gitignore` ignores `.superpowers/`, `.DS_Store`, `Thumbs.db`, and editor scratch files.

---

## 6. Left to the Builder

- Exact Google Fonts pairing choice (or self-hosted/fallback font tuning), CSS custom properties, spacing scale, responsive grid breakpoints, and tactile SVG paw/brand icon craft.
- Internal helper decomposition inside `scripts/build.mjs` (validation, HTML escaping, page renderers, sitemap/robots generation).
- Automated verification suite using Node's built-in `node --test` runner covering schema validation failures, HTML output assertions (OG tags, `rel="sponsored noopener noreferrer"`, affiliate disclosure presence, placeholder vs. linked CTA behavior, Home filtering attributes), and clean build generation.
