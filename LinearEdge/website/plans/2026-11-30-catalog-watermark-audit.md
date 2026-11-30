# Linear Edge site: full catalog, clean photos, no Yiğit branding, audit & fixes Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Expand linearedge.gr from 15 to all LED, skirting and stair products of the supplier. Remove the faint tiled watermark from all photos. Remove every public trace of the supplier's name. Then audit the whole site (a11y, SEO, performance, HTML, links, security, design) and fix what the audit finds.

**Architecture:** The static builder `build.mjs` reads `src/products.mjs`, which becomes a generated file. A new script `tools/import-catalog.mjs` turns the supplier feed (`products.json`) plus translated texts into `src/catalog.json`, and `products.mjs` loads it. A Python script `tools/dewatermark.py` estimates the shared watermark across all images by median high-pass and subtracts it. Audits run as scripts in `tools/audit/` against `dist/` served on localhost.

**Tech Stack:** Node 22 (ESM), Python 3 + Pillow + NumPy, Playwright + Chromium (preinstalled), npm dev tools: `@axe-core/playwright`, `html-validate`, `lighthouse`.

**Spec:** the user's answers of 30/11/2026 in chat:
- remove only the faint pattern (the big logo printed on profiles stays until the supplier sends clean files)
- "Yiğit must not appear at all" on the site
- add all LED, skirting and stairs products
- audit and fix the website in detail

Plus `LinearEdge/website/BRIEF.md`.

## Global Constraints
- 4 languages, identical keys: `el`, `en`, `de`, `fr`. Greek is the default.
- No supplier name ("Yiğit", "Yigit", "YİĞİT") in any file under `dist/` or `docs/`. It may stay only in internal source data under `src/` and `tools/`.
- Product codes follow `LE-<FAMILY><NN>`. The existing 15 codes keep their codes, texts and URLs.
- Photo processing is limited to resize, crop, colour and watermark removal (permitted by the supplier licence of 30.11.2026).
- Prices stay behind login. Demo prices derive from the supplier TL price × 2.4 / 55.93 (EUR), rounded to 0.10.
- Pages must work at 390 px width with no horizontal scroll. Lighthouse accessibility ≥ 95, SEO ≥ 95 on home, product list and product page.

## Review Focus
1. Product with no dimensions in its title or text → spec rows show "On request", never "undefined"/"null".
2. Product whose only photo still shows the big printed logo → it is not used as the category or hero image.
3. Greek product slug collisions (two products → same URL) → the build fails loudly instead of overwriting a page.
4. Very long product names (DE) on cards at 390 px → wrap, no overflow (checked by the a11y/overflow audit).
5. Portal list containing a code removed from the catalogue → it shows "—" and is excluded from totals, no crash.

---

### Task 1: De-watermark photos
**Files:** Create `tools/dewatermark.py`. Output overwrites `static/assets/img/photos/product-*.webp`.
- [ ] Estimate the watermark: median over all 2048² source images of `img − gaussian_blur(img, σ=6)`, per channel.
- [ ] Per image, solve the least-squares scale `k` for `img − k·W`, clamp `k` to [0, 1.5], subtract, and save as webp (q80, max 1200 px).
- [ ] Verify: the mean absolute high-pass correlation with W drops ≥ 70% on 5 sample images. Visual check on a contact sheet.

### Task 2: Remove supplier branding from the public site
**Files:** Modify `src/i18n/{el,en,de,fr}.mjs` (about.body[1], home.productionText, footer.photos), `src/layout.mjs` (drop the credit line), `build.mjs` (admin payload without `ref`), `static/assets/js/admin.js` (drop the Ref column).
- [ ] Add a test `tools/audit/no-supplier.mjs`: grep `dist/` for `/y[iı]ğ?g?it/i`. It is expected to fail before the change.
- [ ] Rewrite texts as "our production partner in Türkiye", in 4 languages.
- [ ] Run the test. Expected: 0 matches.

### Task 3: Import the full catalogue (LED, skirting, stairs)
**Files:** Create `tools/import-catalog.mjs` and `src/catalog.json`. Modify `src/products.mjs` (load catalog.json, add a 4th category `led`).
**Interfaces:** catalog entry `{code, ref, cat: 'skirting'|'ceiling'|'stairs'|'led', section, led:boolean, specs:{w?,h?,d?,len}, finishes:[...], name:{el,en,de,fr}, desc:{el,en,de,fr}, photos:[filename], demoPrice:number}`.
- [ ] Selection: `product_type` matches /LED|Süpürgelik|Merdiven|Alçıpan Z|Trimless|Slim/i, or the title matches /merdiven/i for stainless.
- [ ] Mapping: type → cat/section. Dimensions come from the title regex (`(\d+[.,]?\d*)\s*(CM|MM)`, `(\d+)X(\d+)`). Variants → finishes (SİYAH→black, BEYAZ→white, ANTRASİT→anth, GRİ→grey, MAT/HAM→anod, BOYALI→ral, GOLD→bronze).
- [ ] Translations: 4 parallel agents produce `name`/`desc` per language from the TR text, in the tone of the existing copy.
- [ ] Build test: unique codes and slugs. Every product has ≥ 1 photo and all 4 languages.

### Task 4: Design pass (refero-design skill)
**Files:** `static/assets/css/site.css`, `build.mjs` templates.
- [ ] Product list grows from 15 to about 100 cards: add per-category subnav, product counts, and a sticky filter bar. Lazy-load images with width/height set.
- [ ] Product page: the photo gallery is first, the drawing and colour preview come second.

### Task 5: Audit & fix
**Files:** Create `tools/audit/{axe.mjs,links.mjs,html.mjs,lh.sh,overflow.mjs}`.
- [ ] axe on 8 key URLs × 2 viewports → 0 serious/critical.
- [ ] Link crawl of all `dist/` pages → 0 broken internal links or images.
- [ ] html-validate → 0 errors.
- [ ] Lighthouse on home, list and product → a11y ≥ 95, SEO ≥ 95. Record performance.
- [ ] Overflow check at 390 px on all pages → 0.
- [ ] Security review of the portal/admin JS and SQL (XSS through `innerHTML` with DB data, RLS gaps).

### Task 6: Rebuild, preview, ZIP, push
- [ ] `node build-preview.mjs`, re-run all audits, zip `dist/`, commit, push.
