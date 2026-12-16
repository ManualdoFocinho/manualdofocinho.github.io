# Manual do Focinho (`manualdofocinho.github.io`)

Static GitHub Pages site connecting Pinterest Pins to Amazon Brasil affiliate product pages via focused, educational **Mini-Guias Diretos**.

## Project Structure

- `data/site.json` — Global site metadata, affiliate disclosure, Pinterest URL, contact email, and optional analytics IDs.
- `data/products.json` — Source of truth for all product Mini-Guias.
- `assets/images/` — Owner-supplied product/Pin artwork (AI-generated assets).
- `assets/styles.css` & `assets/app.js` — Shared styles and Home catalog filtering.
- `scripts/build.mjs` — Zero-dependency static site generator (`scripts/lib/validate.mjs`, `scripts/lib/render.mjs`).
- `tests/` — Automated test suite using Node's built-in test runner.

## Adding or Updating a Product

1. Place your product image (`.webp` or `.png`) inside `assets/images/` (or leave `image: ""` while drafting).
2. Add or edit the entry in `data/products.json` (`slug`, `pet`: `"caes" | "gatos" | "ambos"`, `category`, `benefits` [3–4], `honestTip`, `howToUse`, `faqs` [1–2], `amazonUrl`, `relatedSlugs`).
   - While `amazonUrl` is `""`, the page renders for preview with `<meta name="robots" content="noindex">`, a disabled `"Link Amazon em breve"` CTA, and stays excluded from `sitemap.xml`.
   - Set `"published": false` to omit a draft completely from the build output.
3. Run the generator and test suite:

```powershell
node scripts/build.mjs
node --test
```

4. Commit the updated `data/`, `assets/`, and generated HTML files and push to GitHub Pages (`main`).
