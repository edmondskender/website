# German Localization Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add a complete German version of the portfolio with a no-JavaScript `EN / DE` switcher while preserving every existing English URL and behavior.

**Architecture:** Astro i18n keeps English unprefixed and places German under `/de/`. Thin locale route wrappers render shared page components; typed UI messages, localized data and a parallel German project collection provide the content. Stable project slugs, filter IDs and section IDs keep switching and interactions consistent.

**Tech Stack:** Astro 7.5, TypeScript, Astro Content Collections, Vitest, Playwright, Netlify static redirects; no new dependencies.

**Spec:** `docs/superpowers/specs/2026-12-22-german-localization-design.md`

## Global Constraints

- Use `locales: ['en', 'de']`, `defaultLocale: 'en'` and `routing.prefixDefaultLocale: false`; never migrate English URLs to `/en/`.
- German project URLs use the English slug under `/de/work/<slug>/`; section IDs remain `work`, `experience` and `contact`.
- Translate the complete website, including interactive and SEO text, but keep established technical terms and proper names where natural.
- The selected UI is direct `EN / DE` navigation with the active locale in teal; it must work without JavaScript and stay on the current project.
- No browser-language redirect, locale cookie, runtime translation service or new package.
- Keep the English CV at `/cv-edmond-skender.pdf`; label it as English in German and never publish `referenzen/`.
- Preserve existing English rendering, animations, filtering, scroll/focus behavior, CV generation and private-data checks.
- Every behavior change starts with a failing test. Run targeted tests before each commit so the repository's “all test files are tracked” test does not fail on a new, not-yet-committed test file.

## Review Focus

1. **Prefix lookalikes and missing trailing slashes:** `/de`, `/de/` and `/deutsch/…` must not produce malformed switch links. Task 1 pins exact pathname cases.
2. **Missing or structurally divergent translations:** every English project, including drafts and non-featured entries, needs the same German ID/filter/order/flags. Tasks 2 and 8 check source parity and emitted routes.
3. **German text on narrow screens:** all three section links and both locales must remain visible without horizontal overflow at 320 and 390 px. Task 8 owns browser measurements.
4. **Localized labels leaking into logic:** clicking a German cloud/filter label must still emit the stable English filter ID and update the correct cards. Task 6 tests the visible German label and underlying ID together.
5. **404 handling versus real files:** unknown `/de/*` paths need the German 404, while real German pages/assets must not be shadowed. Task 7 checks the Netlify rule and existing-page behavior.

---

### Task 1: Locale, URL and Message Primitives

**Files:**
- Create: `src/i18n/locales.ts`
- Create: `src/i18n/messages.ts`
- Test: `tests/unit/i18n.test.ts`

**Interfaces:**
- Produces: `Locale`, `LOCALES`, `DEFAULT_LOCALE`, `otherLocale(locale)`, `localeFromPathname(pathname)`, `localizedPath(locale, path)`, `languageSwitchPath(pathname, target)`, `localizedPeriod(period, locale)`.
- Produces: `Messages`, `getMessages(locale): Messages`; later tasks consume nested groups `meta`, `nav`, `hero`, `work`, `experience`, `skills`, `quotes`, `contact`, `project`, `notFound`, `filters`, plus `projectCount(count)` and `filterStatus(shown, total, label?)`.

- [ ] **Step 1: Write failing unit tests**

Cover exact mappings:
`localizedPath('de', '/') === '/de/'`, `localizedPath('en', '/work/a/') === '/work/a/'`, `localizedPath('de', '/work/a/') === '/de/work/a/'`;
`languageSwitchPath('/de/work/a/', 'en') === '/work/a/'`, `languageSwitchPath('/work/a/', 'de') === '/de/work/a/'`, `languageSwitchPath('/de', 'en') === '/'`;
`localeFromPathname('/deutsch/x') === 'en'` and `localeFromPathname('/de/x') === 'de'`;
`localizedPeriod('10/2026 – present', 'de') === '10/2026 – heute'`.
Assert German samples `nav.work === 'projekte'`, `work.title === 'Ausgewählte Projekte'`, `projectCount(2) === '2 Projekte'`, and `filterStatus(2, 8, 'NLP') === '2 von 8 Projekten: NLP'`; assert equivalent English plurals/status.

- [ ] **Step 2: Run the tests and verify the failure**

Run: `npx vitest run tests/unit/i18n.test.ts`
Expected: FAIL because `src/i18n/locales.ts` and `src/i18n/messages.ts` do not exist.

- [ ] **Step 3: Implement the locale helpers and complete dictionaries**

Normalize only a leading `/de` path segment, preserve the remaining pathname and never treat `/deutsch` as German. English paths are unchanged; German paths receive exactly one `/de` prefix. Replace only the whole word `present` with `heute` for German periods.

Define an explicit `Messages` interface so both dictionaries must have identical keys. Include filter labels `Computer Vision`, `NLP`, `Zeitreihen`, `ML-Theorie`, `Software`, the label `alle`, all UI/accessibility strings listed in the spec, `meta.homeDescription`, `meta.ogImageAlt`, `meta.ogLocale`, and the German CV label `CV (PDF, Englisch)`. Keep dictionaries client-safe: no Astro or Node imports.

- [ ] **Step 4: Run the tests and type checking**

Run: `npx vitest run tests/unit/i18n.test.ts && npx astro check`
Expected: tests PASS; Astro reports no new errors.

- [ ] **Step 5: Commit**

```bash
git add src/i18n/locales.ts src/i18n/messages.ts tests/unit/i18n.test.ts
git commit -m "add locale routing and message helpers"
```

### Task 2: Localized Data and Parallel German Project Content

**Files:**
- Modify: `src/content.config.ts`
- Modify: `src/data/site.ts`, `src/data/experience.ts`, `src/data/quotes.ts`, `src/data/skills.ts`
- Create: `src/lib/project-parity.ts`
- Create: `src/lib/localized-projects.ts`
- Create: `src/content/projects-de/*.md` (one for each of the 11 English files)
- Test: `tests/unit/localized-content.test.ts`

**Interfaces:**
- Produces: `projectParityErrors(english: ProjectEntry[], german: ProjectEntry[]): string[]`; compares IDs and `(filter, featured, order, draft)` and returns one useful message per missing/extra/mismatched ID.
- Produces: `getLocalizedProjects(locale: Locale): Promise<ProjectEntry[]>`; loads `projects` for English and `projectsDe` for German without unsafe casts.
- Produces: `site.availabilityDe`; `Quote.de`; `ExtraTarget.de`; `projectLabelsDe`; every experience item keeps a complete `de` website translation. Existing English fields and CV-consumed `de` fields remain compatible.

- [ ] **Step 1: Write failing parity and data-completeness tests**

Test `projectParityErrors` with a missing German ID, an extra ID and a changed `featured/order/filter/draft` value. Using `readFileSync`/`readdirSync`, also compare the actual Markdown filename sets and the flat frontmatter fields `filter`, `featured`, `order` and `draft` for every pair; normalize an absent `draft` to `false` and require no YAML dependency. Assert every experience item has `de.role`, `de.org` and its own `de.text` property (an intentionally empty text is allowed), every quote has `de.text/source/role`, every extra target has `de.label/title`, and every English `projectLabels` key occurs in `projectLabelsDe`. Assert `site.availabilityDe` contains `Werkstudentenstellen`.

- [ ] **Step 2: Run the test and verify the failure**

Run: `npx vitest run tests/unit/localized-content.test.ts`
Expected: FAIL because the parity helper and new translated fields do not exist.

- [ ] **Step 3: Add the shared schema, collection loader and parity helper**

Factor the existing Zod object into one reused project schema. Register `projects` and `projectsDe` with glob roots `src/content/projects` and `src/content/projects-de`. Implement the pure parity helper without importing `astro:content`; keep the Astro loader in `localized-projects.ts` so existing pure project tests remain runnable.

- [ ] **Step 4: Translate data and all project files**

Add natural German website text without changing CV semantics. Reuse existing German experience/skills values where suitable. Add faithful German quote renderings and labels, not claims of verbatim originals. Mirror all 11 Markdown filenames and preserve structural frontmatter; translate titles, summaries, prose headings/body, metrics and link labels while retaining URLs and technical accuracy.

- [ ] **Step 5: Verify content, schema and unchanged CV data**

Run: `npx vitest run tests/unit/localized-content.test.ts tests/unit/projects.test.ts tests/cv/cv.test.ts && npm run build`
Expected: all selected tests PASS; build validates both collections and exits 0.

- [ ] **Step 6: Commit**

```bash
git add src/content.config.ts src/data src/lib/project-parity.ts src/lib/localized-projects.ts src/content/projects-de tests/unit/localized-content.test.ts
git commit -m "add complete German project content"
```

### Task 3: Shared Base, Direct Language Switcher and German Home Route

**Files:**
- Create: `src/components/LanguageSwitcher.astro`
- Create: `src/components/pages/HomePage.astro`
- Create: `src/pages/de/index.astro`
- Modify: `src/layouts/Base.astro`, `src/components/Nav.astro`, `src/pages/index.astro`, `astro.config.mjs`
- Test: `tests/e2e/i18n.spec.ts`

**Interfaces:**
- `Base.astro` adds optional `locale?: Locale = 'en'` and `localized?: boolean = false`; existing callers remain valid. Shared pages whose counterpart exists pass `localized: true` to derive self-canonical and `en`/`de`/`x-default` alternates from the current pathname, avoiding interim alternate links to unbuilt routes.
- `Nav.astro` accepts `{ locale?: Locale; switchPathname?: string }` and renders the switcher only when `switchPathname` is supplied; this prevents interim links to not-yet-built German projects.
- `LanguageSwitcher.astro` accepts `{ locale: Locale; pathname: string }`. `HomePage.astro` accepts `{ locale: Locale }`, becomes the single home template used by both wrappers, passes `localized: true` to `Base`, and passes its current pathname to `Nav`.

- [ ] **Step 1: Write failing navigation and metadata browser tests**

In `i18n.spec.ts`, assert `/de/` returns 200, `<html lang="de">`, German navigation labels, canonical `/de/`, alternates `/` and `/de/`, and `x-default` pointing to `/`. Assert `DE` is current and `EN` links back. With JavaScript disabled, open `/`, activate `DE`, and reach `/de/`; repeat back to English. Assert the English navigation and metadata remain unchanged.

- [ ] **Step 2: Run the browser test and verify the failure**

Run: `npm run build && npx playwright test tests/e2e/i18n.spec.ts`
Expected: FAIL because `/de/` and the switcher do not exist.

- [ ] **Step 3: Implement shared layout/navigation and locale configuration**

Move the current home markup into `HomePage.astro`, leaving thin English/German wrappers. Add Astro i18n and sitemap `i18n: { defaultLocale: 'en', locales: { en: 'en-US', de: 'de-DE' } }`. Set `html lang`, translated skip link, OG locale and image alt. Do not emit canonical/alternates/OG URL on `noindex` pages.

Render active locale as `<span aria-current="page">` and the other as an `<a hreflang>` using Task 1's switch helper. Keep the slash decorative and provide a localized group label. Use real links, teal active styling, visible focus and at least 44 px touch targets.

- [ ] **Step 4: Run navigation, no-JS and existing landing tests**

Run: `npm run build && npx playwright test tests/e2e/i18n.spec.ts tests/e2e/landing.spec.ts`
Expected: all selected tests PASS.

- [ ] **Step 5: Commit**

```bash
git add astro.config.mjs src/layouts/Base.astro src/components/Nav.astro src/components/LanguageSwitcher.astro src/components/pages/HomePage.astro src/pages/index.astro src/pages/de/index.astro tests/e2e/i18n.spec.ts
git commit -m "add direct English German navigation"
```

### Task 4: Localize Every Home Component and Internal Link

**Files:**
- Modify: `src/components/pages/HomePage.astro`
- Modify: `src/components/Hero.astro`, `SelectedWork.astro`, `MoreProjects.astro`, `ProjectCard.astro`, `Experience.astro`, `Skills.astro`, `Quotes.astro`, `Contact.astro`
- Test: `tests/e2e/i18n.spec.ts`

**Interfaces:**
- Each home section accepts `locale: Locale`; `ProjectCard.astro` additionally retains `{ id, data, wide? }`.
- Each project-loading component consumes `getLocalizedProjects(locale)` from Task 2. Links use `localizedPath`; display text uses `getMessages`, localized data and `localizedPeriod`.

- [ ] **Step 1: Add failing German home-content assertions**

Assert German headings for selected/more work, experience, skills, quotes and contact; German availability and CTA; a German experience entry and quote; German spoken-language labels; `CV (PDF, Englisch)` linking to the unchanged PDF. Assert every featured card link starts `/de/work/`, skills project links use `/de/work/`, and section links use `/de/#…`. Assert the English home still contains its original headings and availability.

- [ ] **Step 2: Run the expanded test and verify the failure**

Run: `npm run build && npx playwright test tests/e2e/i18n.spec.ts`
Expected: FAIL on untranslated home content and unprefixed links.

- [ ] **Step 3: Localize components without changing their visual structure**

Pass `locale` from `HomePage`. Translate headings, labels, alt/ARIA text and summaries. Keep `data-filter` values and cloud `topic` IDs stable, while adding a localized `label` for visible SVG/canvas text. Select German data fields rather than duplicating entries. Preserve the existing DOM order, animations, card layout and anchor IDs.

- [ ] **Step 4: Run localized home and existing interaction tests**

Run: `npm run build && npx playwright test tests/e2e/i18n.spec.ts tests/e2e/home.spec.ts`
Expected: all selected tests PASS; existing English cloud/filter behavior is unchanged.

- [ ] **Step 5: Commit**

```bash
git add src/components tests/e2e/i18n.spec.ts
git commit -m "localize the complete home page"
```

### Task 5: Shared Localized Project Detail Pages

**Files:**
- Create: `src/components/pages/ProjectPage.astro`
- Create: `src/pages/de/work/[slug].astro`
- Modify: `src/pages/work/[slug].astro`
- Test: `tests/e2e/i18n.spec.ts`

**Interfaces:**
- `ProjectPage.astro` accepts `{ locale: Locale; data: ProjectData }`, renders the Markdown through a default `<slot/>`, passes `localized: true` to `Base`, and passes its current pathname as `switchPathname` to `Nav` now that both project routes exist.
- Each route wrapper loads its own concrete collection entry, calls `render(entry)`, and passes `{ locale, data: entry.data }`; this avoids union-entry typing in the shared view.

- [ ] **Step 1: Add failing German project tests**

Assert `/de/work/bmw-anomaly-detection/` returns 200 on direct load and reload, has German title/body headings (`Kontext`, `Problem`, `Vorgehen`, `Ergebnis`, `Technologien`), a `/de/#work` back link and German contact line. Assert switching to EN preserves `/work/bmw-anomaly-detection/` and switching back restores DE. Iterate all eight German featured card links and require status 200 plus a visible H1.

- [ ] **Step 2: Run the project tests and verify the failure**

Run: `npm run build && npx playwright test tests/e2e/i18n.spec.ts`
Expected: FAIL because German project routes do not exist.

- [ ] **Step 3: Implement the shared project view and both thin routes**

Move existing project markup/styles into `ProjectPage.astro`. Localize back/contact/accessible text and prefix internal links; render title, org, period, tags, metric, external links and slotted Markdown from the selected collection. Generate static paths only from featured, non-draft entries in the matching locale.

- [ ] **Step 4: Run project, switcher and existing page tests**

Run: `npm run build && npx playwright test tests/e2e/i18n.spec.ts tests/e2e/pages.spec.ts`
Expected: all selected tests PASS.

- [ ] **Step 5: Commit**

```bash
git add src/components/pages/ProjectPage.astro src/pages/work src/pages/de/work tests/e2e/i18n.spec.ts
git commit -m "add German project detail routes"
```

### Task 6: Localize Filter, Cloud and Skills Interactions

**Files:**
- Modify: `src/scripts/filter.ts`, `src/scripts/cloud.ts`, `src/scripts/pipeline.ts`
- Modify: `src/components/Hero.astro`, `src/components/SelectedWork.astro`, `src/components/Skills.astro` only where script-facing data is missing
- Test: `tests/e2e/i18n.spec.ts`

**Interfaces:**
- Cloud `Topic` becomes `{ topic: string; label: string; count: number }`; `topic` remains the event/filter ID and `label` is display-only.
- Client scripts derive their locale from `document.documentElement.lang` and consume `getMessages`; no second translation source.

- [ ] **Step 1: Add failing German interaction tests**

On `/de/`, click the visible `Zeitreihen` chip and assert it still has `data-filter-value="time series"`, one visible card remains, and the polite status reads `1 von 8 Projekten: Zeitreihen`; activate `alle` to restore all eight. Inspect `data-topics` to assert stable `topic: 'time series'` with `label: 'Zeitreihen'` and `projectCount` German output. Focus a skills node without a public project and assert `noch kein öffentliches Projekt`; repeat equivalent English interactions to catch regressions.

- [ ] **Step 2: Run the interaction tests and verify the failure**

Run: `npm run build && npx playwright test tests/e2e/i18n.spec.ts`
Expected: FAIL on English status/caption or missing localized cloud labels.

- [ ] **Step 3: Localize client-visible strings only**

Use `Messages.filterStatus` for live status, the localized `Topic.label` for SVG/canvas labels, and `Messages.projectCount` for highlighted clusters. Keep `names`, `FILTER_REQUEST`, `FILTER_EVENT`, `matchesFilter` and card datasets based on stable IDs. Replace pipeline's idle/caption/summary strings through the same message dictionary.

- [ ] **Step 4: Run interaction and reduced-motion/no-JS tests**

Run: `npm run build && npx playwright test tests/e2e/i18n.spec.ts tests/e2e/home.spec.ts`
Expected: all selected tests PASS, including existing cloud and no-JavaScript checks.

- [ ] **Step 5: Commit**

```bash
git add src/scripts/filter.ts src/scripts/cloud.ts src/scripts/pipeline.ts src/components/Hero.astro src/components/SelectedWork.astro src/components/Skills.astro tests/e2e/i18n.spec.ts
git commit -m "localize interactive project and skills text"
```

### Task 7: Shared Localized 404 and Netlify Routing

**Files:**
- Create: `src/components/pages/NotFoundPage.astro`
- Create: `src/pages/de/404.astro`
- Modify: `src/pages/404.astro`, `netlify.toml`
- Test: `tests/e2e/i18n.spec.ts`, `tests/unit/deploy-config.test.ts`

**Interfaces:**
- `NotFoundPage.astro` accepts `{ locale: Locale }` and always uses `Base` with `noindex`.
- Netlify rule is exactly `from = "/de/*"`, `to = "/de/404.html"`, `status = 404`.

- [ ] **Step 1: Write failing 404 and deploy-rule tests**

Assert the TOML contains the exact rule. Request an unknown `/de/…` path and assert status 404 plus German heading/back link; request a real `/de/work/bmw-anomaly-detection/` afterward and assert 200 to pin shadowing behavior. Assert both 404 variants have no canonical or hreflang and have `noindex`.

- [ ] **Step 2: Run the focused tests and verify the failure**

Run: `npx vitest run tests/unit/deploy-config.test.ts && npm run build && npx playwright test tests/e2e/i18n.spec.ts`
Expected: FAIL because the German 404 and Netlify rule are absent.

- [ ] **Step 3: Implement the shared 404 and redirect rule**

Move existing 404 markup/styles into the shared component and translate title, description, body and home link. Keep English unknown-path behavior unchanged. If the Astro preview does not emulate Netlify's localized 404, retain the direct `/de/404/` browser rendering test and verify the actual unknown-path mapping through the TOML test rather than adding server code.

- [ ] **Step 4: Verify 404 and existing routes**

Run: `npx vitest run tests/unit/deploy-config.test.ts && npm run build && npx playwright test tests/e2e/i18n.spec.ts tests/e2e/pages.spec.ts`
Expected: all selected tests PASS.

- [ ] **Step 5: Commit**

```bash
git add netlify.toml src/pages/404.astro src/pages/de/404.astro src/components/pages/NotFoundPage.astro tests/e2e/i18n.spec.ts tests/unit/deploy-config.test.ts
git commit -m "add localized not found handling"
```

### Task 8: Dist Coverage, Responsive Polish and Full Verification

**Files:**
- Create: `tests/dist/i18n.test.ts`
- Modify: `tests/dist/dist.test.ts` so its existing canonical/noindex rule recognizes both `404.html` and `de/404.html`
- Modify: `src/components/Nav.astro` and/or `src/components/LanguageSwitcher.astro` only if browser measurements require it
- Modify: any file whose final verification exposes a concrete defect

**Interfaces:**
- Consumes all previous public routes and metadata; no new product API.

- [ ] **Step 1: Write failing emitted-output and narrow-screen tests**

In `tests/dist/i18n.test.ts`, require `/de/index.html`, eight German project pages and `/de/404.html`; check every indexable page's `lang`, self-canonical and `en`/`de`/`x-default` links; require both 404 files to be noindex without alternates and absent from the sitemap; require German home/project URLs and alternate links in sitemap XML. Update the existing generic canonical test to treat `de/404.html` like `404.html`. Assert German pages use the unchanged English CV URL and emitted HTML/sitemaps contain no private `referenzen` path.

In Playwright, measure `/de/`, one German project and the German 404 at 320 and 390 px: no horizontal document overflow, all three section links and both language choices visible on home, and the active locale announced once with `aria-current`. Tab to the switch link and require visible focus, then activate it with Enter.

- [ ] **Step 2: Run the new checks and verify their starting state**

Run: `npm run build && npx vitest run tests/dist/i18n.test.ts && npx playwright test tests/e2e/i18n.spec.ts`
Expected: output checks PASS if Tasks 3–7 are complete; any failure becomes the specific regression to fix. Record the actual 320 px result rather than assuming the desktop prototype covers it.

- [ ] **Step 3: Fix only measured layout or output defects**

At very narrow widths, prefer a compact two-row header over hiding links, shrinking text further or reducing touch targets. Do not alter English desktop styling or unrelated components. Correct any missing metadata/route at its owning module and retain the failing test as regression coverage.

- [ ] **Step 4: Run the complete verification suite**

Run: `npm test && npm run test:dist && npm run test:e2e && npm run test:cv && npx astro check`
Expected: every command exits 0; no test failures or Astro type errors.

- [ ] **Step 5: Review the final diff and commit**

Check `git diff --check` and `git status --short`; confirm no files under `referenzen/`, no generated `dist/` files and no prototype files are staged. Commit the final tests and any measured fixes:

```bash
git add tests/dist/i18n.test.ts tests/dist/dist.test.ts tests/e2e/i18n.spec.ts src/components/Nav.astro src/components/LanguageSwitcher.astro
# Also stage any additional owning file changed for a measured, tested defect.
git commit -m "verify localized site and mobile navigation"
```
