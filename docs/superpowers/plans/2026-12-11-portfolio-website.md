# Portfolio Website Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build Edmond Skender's English, dark "AI-lab" job-application portfolio as a static Astro site, ready to replace `edmondskender.netlify.app`.

**Architecture:** One-page home (anchor nav) plus one detail page per featured project at `/work/<slug>`. Projects are Markdown files in an Astro content collection; profile, experience, skills and quotes are typed TS data files. Interactivity (point cloud, project filter) are two small vanilla-JS islands; all pure logic lives in `src/lib/` and is unit-tested with Vitest. A dist-check test suite asserts privacy and content rules on the built HTML.

**Tech Stack:** Astro 5 (TypeScript strict), plain CSS with custom properties, `@fontsource/geist-sans` + `@fontsource/geist-mono` (self-hosted), `@astrojs/sitemap`, Vitest, PyMuPDF (one-off CV redaction), Netlify.

**Spec:** `docs/design.md`

## Source Notes (for a fresh session)

- Old site `https://edmondskender.netlify.app/projects/1..3` is a JS-rendered SPA: plain HTTP fetch returns only the title. Read it with the built-in browser (`get_page_text`).
- Reference PDFs: `referenzen/` (CV English, Arbeitszeugnisse BMW ×2, Inova, UKR). Read with `pdftotext -layout`.
- Further sources: GitHub `DominikHommer/Schula`, `edmondskender/image-cpp`, `edmondskender/MLP-Pytorch` (via `gh`); Google Drive `~/GoogleDrive/` (`BA_DRUCKEXEMPLAR.pdf`, `MML Project 2: CIFAR-10 Image Recognition.pptx`, `Food-Waste Aware Recommender.pdf`).
- Visual references: `referenzen/mobbin-referenzen.html` (direction B: H2/H3, P1/P3/P4, E2).
- Node v26 / npm 11 via nvm (`source ~/.nvm/nvm.sh`).

## Global Constraints

- All site copy in **English**. Planning docs stay German.
- Never on the site or in the public CV: street address, phone number, birth date, photo. The exact strings are regexes in the git-ignored file `.private-patterns` (one per line, local only) — never write them into tracked files.
- Contact: `skender.edmond@gmail.com`, `https://www.linkedin.com/in/edmond-skender-635807223`, `https://github.com/edmondskender`.
- Availability line verbatim: `M.Sc. Data Science student – open to working student roles and selected full-time opportunities.`
- Role line verbatim: `Data Scientist & ML Engineer`; location line: `M.Sc. Data Science · Regensburg`.
- No invented numbers or metrics: a card `metric` is a fact from the sources (e.g. `8 months`, `real-time`) or omitted.
- No confidential company detail beyond what is in the CV, references, or old site.
- No requests to third-party hosts at runtime (no Google Fonts, no CDNs, no analytics).
- One accent colour; text contrast ≥ WCAG AA (4.5:1) on the background.
- Animations respect `prefers-reduced-motion`.
- `site` URL: `https://edmondskender.netlify.app`.

## Review Focus

- Narrow phone (360 px wide): no horizontal scroll on any page; hero cloud shrinks or hides; timeline stays readable.
- JavaScript disabled: all featured projects visible, filter chips hidden, no blank hero area.
- `prefers-reduced-motion: reduce`: point cloud renders one static frame, no animation loop.
- Draft project (Witt) leaks nowhere: no card, no `/work/witt-*` page, not in `sitemap-*.xml`.
- Direct deep link / reload of `/work/<slug>` works and unknown paths show the custom 404 with a link home.

---

### Task 1: Project scaffold, design tokens, base layout

**Files:**
- Create: `package.json`, `astro.config.mjs`, `tsconfig.json`, `vitest.config.ts`, `.gitignore`, `netlify.toml`
- Create: `src/styles/tokens.css`, `src/styles/global.css`
- Create: `src/layouts/Base.astro`
- Create: `src/pages/index.astro` (placeholder `<h1>` only)
- Create: `public/favicon.svg` (monogram "ES")

**Interfaces:**
- Produces: `Base.astro` props `{ title: string; description: string; ogImage?: string }`; renders `<head>` meta, `<slot />`. CSS vars `--bg --surface --border --text --muted --accent --font-sans --font-mono --space-1..8 --radius`.

- [ ] **Step 1:** `git init` in project root; `.gitignore` ignores `node_modules dist .astro .venv referenzen/*.pdf`. (Reference PDFs are private and must not be committed.)
- [ ] **Step 2:** `npm create astro@latest . -- --template minimal --typescript strict --no-install --no-git --yes`, then `npm i @fontsource/geist-sans @fontsource/geist-mono @astrojs/sitemap && npm i -D vitest`.
- [ ] **Step 3:** `astro.config.mjs`: `site: 'https://edmondskender.netlify.app'`, `integrations: [sitemap()]`. `netlify.toml`: build `npm run build`, publish `dist`. Scripts: `"test": "vitest run"`, `"test:dist": "npm run build && vitest run tests/dist"`.
- [ ] **Step 4:** `tokens.css`: near-black bg (`#0a0b0d`-ish), light text, one cool green-cyan accent; verify accent and `--muted` against bg ≥ 4.5:1 (note ratios in a CSS comment). `global.css`: reset, Geist imports, focus-visible outline in accent, `scroll-behavior: smooth` only inside `@media (prefers-reduced-motion: no-preference)`.
- [ ] **Step 5:** Run `npm run build` → exits 0, `dist/index.html` exists.
- [ ] **Step 6:** Commit `chore: scaffold astro site with design tokens`.

### Task 2: Data model and pure helpers

**Files:**
- Create: `src/content.config.ts`
- Create: `src/data/site.ts`, `src/data/experience.ts`, `src/data/skills.ts`, `src/data/quotes.ts`
- Create: `src/lib/projects.ts`
- Test: `tests/unit/projects.test.ts`

**Interfaces:**
- Produces: collection `projects`, frontmatter schema (zod): `title: string`, `org?: string`, `period: string`, `summary: string` (≤ 160 chars), `tags: string[]`, `filter: 'computer vision' | 'nlp' | 'time series' | 'ml theory' | 'software'`, `metric?: string`, `featured: boolean`, `order: number`, `draft: boolean` (default `false`), `links?: { label: string; href: string }[]`.
- Produces in `src/lib/projects.ts` (operate on `{ data: ProjectData; id: string }[]`):
  - `visibleProjects(all)` → drops `draft`
  - `featuredProjects(all)` → visible + `featured`, sorted by `order` asc
  - `moreProjects(all)` → visible + not featured, sorted by `order` asc
  - `projectFilters(projects)` → unique `filter` values in first-seen order
  - `matchesFilter(project, active: string | 'all')` → boolean
- Produces: `site` `{ name, role, location, availability, email, links: { github, linkedin }, cvPath: '/cv-edmond-skender.pdf' }`; `experience: { period, role, org, kind: 'work'|'education', text }[]` (newest first, from CV incl. education); `skills: { group, items: string[] }[]`; `quotes: { text, source, role }[]`.

- [ ] **Step 1: Failing tests** in `tests/unit/projects.test.ts` with an inline fixture of 4 projects (one `draft: true` featured, two featured with `order` 2 and 1, one not featured):
  - `featuredProjects` returns ids in order `[order1, order2]` and excludes the draft
  - `moreProjects` returns only the non-featured one
  - `projectFilters` has no duplicates and excludes the draft's filter if unique to it
  - `matchesFilter(p, 'all')` true; `matchesFilter(p, other)` false
- [ ] **Step 2:** `npx vitest run tests/unit` → FAIL (module missing).
- [ ] **Step 3:** Implement `src/lib/projects.ts` and `src/content.config.ts` (glob loader on `src/content/projects/*.md`).
- [ ] **Step 4:** Fill data files from `referenzen/cv_edmond_skender.pdf` (`pdftotext -layout`). `site.ts` uses Global Constraints values verbatim. `quotes.ts`: 2–3 entries, faithful short English renderings: BMW ("outstanding technical knowledge", "work pace far exceeded expectations", source `BMW Group, Regensburg plant`, role `Predictive Maintenance internship`), UKR (collaboration "on equal footing"; communication "direct, clear and honest", source `University Hospital Regensburg, Dept. of Surgery`). Label section copy as translated.
- [ ] **Step 5:** `npx vitest run tests/unit` → PASS.
- [ ] **Step 6:** Commit `feat: project content model and helpers`.

### Task 3: Project content

**Files:**
- Create in `src/content/projects/`: `bmw-anomaly-detection.md` (order 1), `ukr-surgical-vision.md` (2), `witt-email-topic-modeling.md` (3, **`draft: true`**), `schula-handwriting.md` (4), `bachelor-thesis-overparameterization.md` (5) — all `featured: true`; `gitea-gitlab-migration.md`, `cifar10-mlp-vs-cnn.md`, `cpp-image-class.md`, `food-waste-recommender.md` — `featured: false`.

**Interfaces:**
- Consumes: Task 2 schema. Body sections for featured projects, as `##` headings exactly: `Context`, `Problem`, `Approach`, `Outcome`, `Stack`.

- [ ] **Step 1:** Write featured bodies in concise English from sources: BMW and UKR and Inova from old site pages `/projects/1..3` + references; Schula from GitHub `DominikHommer/Schula` README (`gh api repos/DominikHommer/Schula/readme`) + CV; thesis from CV line (+ `~/GoogleDrive/BA_DRUCKEXEMPLAR.pdf` abstract only). Witt body: one line `Content coming soon.` Metrics only factual: BMW `8 months` (confirmed by Edmond: 08/2024–03/2025), UKR `real-time`, others omit unless a source states a number.
- [ ] **Step 2:** Non-featured: frontmatter + 1–2 sentence body; `links` to public repos only (`image-cpp`, `MLP-Pytorch` if it is the CIFAR work — check README; Gitea tool repo is private → no link).
- [ ] **Step 3:** `npx astro check && npm run build` → 0 errors.
- [ ] **Step 4:** Commit `content: add project write-ups`.

### Task 4: Home page sections

**Files:**
- Create in `src/components/`: `Nav.astro`, `Hero.astro`, `SelectedWork.astro`, `ProjectCard.astro`, `MoreProjects.astro`, `Experience.astro`, `Skills.astro`, `Quotes.astro`, `Contact.astro`, `Footer.astro`
- Modify: `src/pages/index.astro`

**Interfaces:**
- Consumes: Task 2 helpers and data; `getCollection('projects')`.
- Produces: section ids `#work #experience #contact`; each card is an `<a href="/work/<id>">` with `data-filter="<filter>"`; filter chip container `[data-filter-bar]` rendered with `hidden` attribute (JS un-hides); hero cloud slot `<canvas data-cloud aria-hidden="true">`.

- [ ] **Step 1:** Build sections per spec order: Nav (monogram `ES_`, links work · experience · contact), Hero (name, role, location, availability with accent status dot, buttons `View work` → `#work`, `CV ↓` → `site.cvPath` with `download`, GitHub/LinkedIn icon links with `aria-label`), Selected Work (card: `0N` number, title, org, mono tags, metric right-aligned), More Projects (text rows: title · filter · year, optional external link), Experience (vertical timeline, mono period, kind label), Skills (grouped), Quotes (render nothing when `quotes.length === 0`; small "translated from German references" note), Contact (mailto + LinkedIn + GitHub), Footer (©, year).
- [ ] **Step 2:** Mobile: single column under 720 px; no element wider than viewport at 360 px.
- [ ] **Step 3:** `npm run build` → 0 errors; open `npm run preview` and visually check 1280 px and 360 px.
- [ ] **Step 4:** Commit `feat: home page sections`.

### Task 5: Interactive islands (filter + point cloud)

**Files:**
- Create: `src/scripts/filter.ts`, `src/scripts/cloud.ts`, `src/lib/cloud.ts`
- Modify: `SelectedWork.astro`, `Hero.astro` (add `<script>` imports)
- Test: `tests/unit/cloud.test.ts`

**Interfaces:**
- Consumes: Task 4 DOM contract; `matchesFilter` from Task 2.
- Produces in `src/lib/cloud.ts`: `generateClusters(seed: number, clusters: number, perCluster: number) → { x: number; y: number; c: number }[]` with x,y in [0,1], deterministic for a given seed.

- [ ] **Step 1: Failing tests:** same seed → identical arrays; length = `clusters * perCluster`; all coords within [0,1]; `c` in `[0, clusters)`.
- [ ] **Step 2:** `npx vitest run tests/unit/cloud.test.ts` → FAIL.
- [ ] **Step 3:** Implement with a small seeded PRNG (mulberry32) and Gaussian blobs, clamped.
- [ ] **Step 4:** `cloud.ts` script: draws points on the canvas, slow drift via `requestAnimationFrame`; if `matchMedia('(prefers-reduced-motion: reduce)')` → draw once, no loop; pause when tab hidden; resize-aware with devicePixelRatio. Canvas hidden under 480 px via CSS.
- [ ] **Step 5:** `filter.ts`: un-hide `[data-filter-bar]`, chips are `<button aria-pressed>`; click toggles card `hidden` via `matchesFilter`.
- [ ] **Step 6:** `npx vitest run` → PASS; preview: filter works, reduced-motion (DevTools emulation) shows static cloud, JS disabled shows all cards and no chips.
- [ ] **Step 7:** Commit `feat: project filter and hero point cloud`.

### Task 6: Project detail pages and 404

**Files:**
- Create: `src/pages/work/[slug].astro`, `src/pages/404.astro`

**Interfaces:**
- Consumes: `featuredProjects` (drafts excluded) for `getStaticPaths`; `render(entry)`.

- [ ] **Step 1:** Detail layout: back link `← All work` (`/#work`), title, mono meta row (org · period · tags), rendered body, links list, footer contact CTA (`Interested? skender.edmond@gmail.com`).
- [ ] **Step 2:** 404: short message + link home, same Base layout.
- [ ] **Step 3:** `npm run build` → `dist/work/bmw-anomaly-detection/index.html` exists; `dist/work/witt-email-topic-modeling` does **not**.
- [ ] **Step 4:** Commit `feat: project detail pages and 404`.

### Task 7: Public CV without address and phone

**Files:**
- Create: `scripts/redact_cv.py`
- Create: `public/cv-edmond-skender.pdf` (generated, committed)

**Interfaces:**
- Produces: file at `site.cvPath`.

- [ ] **Step 1:** `python3 -m venv .venv && .venv/bin/pip install pymupdf`.
- [ ] **Step 2:** `redact_cv.py <in> <out>`: find the header line on page 1 that matches the street-address pattern from `.private-patterns`, add a redaction annotation over that line's rect, apply, then insert text `Regensburg · skender.edmond@gmail.com · GitHub · LinkedIn` at the same position in a matching font size; re-add link annotations for GitHub/LinkedIn to the URLs in Global Constraints. Keep all other pages untouched.
- [ ] **Step 3:** Run `.venv/bin/python -I scripts/redact_cv.py referenzen/cv_edmond_skender.pdf public/cv-edmond-skender.pdf`.
- [ ] **Step 4:** Verify: `pdftotext public/cv-edmond-skender.pdf - | grep -Ef <(grep -v "^#" .private-patterns)` → no output; `pdftotext ... | grep skender.edmond@gmail.com` → match. Visually check page 1 header in the browser pane.
- [ ] **Step 5:** Commit `feat: public CV without private contact details`.

### Task 8: SEO, OG image, dist checks

**Files:**
- Create: `public/og.png` (1200×630, dark, name + role, generated from an SVG via a one-off script or hand-made SVG→PNG with `rsvg-convert`/browser screenshot)
- Modify: `src/layouts/Base.astro` (og:title/description/image, canonical, `theme-color`)
- Test: `tests/dist/dist.test.ts`

- [ ] **Step 1: Failing tests** reading every `dist/**/*.html` and `dist/sitemap-*.xml`:
  - no file matches any regex in `.private-patterns` (test fails if that file is missing), nor contains `Kostenlos`, `fonts.googleapis`
  - no file contains `witt-email-topic-modeling`
  - `dist/index.html` contains `mailto:skender.edmond@gmail.com`, the LinkedIn URL, the availability line verbatim, and `href="/cv-edmond-skender.pdf"`
  - every `href="/…"` in dist resolves to an existing file or `…/index.html` (anchors stripped)
  - every page has non-empty `<title>` and `meta name="description"`
- [ ] **Step 2:** `npm run test:dist` → FAIL on OG/meta parts.
- [ ] **Step 3:** Add meta + OG image.
- [ ] **Step 4:** `npm run test:dist` and `npm test` → PASS.
- [ ] **Step 5:** Commit `feat: seo meta, og image, dist checks`.

### Task 9: Deploy to Netlify (needs Edmond)

- [ ] **Step 1:** Ask Edmond how the existing Netlify site is connected (Git repo `edmondskender/website` vs. manual deploy) and whether to create a new GitHub repo for this project. **Do not push or deploy without his explicit OK.**
- [ ] **Step 2:** After OK: push repo, point the existing Netlify site at it (build `npm run build`, publish `dist`), or `npx netlify deploy --prod` if manually deployed.
- [ ] **Step 3:** Verify live: home, one `/work/` page, CV download, 404, and Witt absent.
