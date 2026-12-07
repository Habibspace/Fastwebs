# Fastwebs — Universal Engine Consolidation (Unified V3 Complete)

> **Current Verified Baseline (Phase D Complete):** `287/287` passing Node engine & integration tests, `0` TypeScript errors (`tsc -b --noEmit`), `0` `oxlint` warnings/errors, `15` rendered component types (`17` registered schemas), `39` rendered section variants (`41` total registered variants), `9` native WCAG-verified palettes, and **all 7 public catalogue templates running exclusively on the unified V3 engine (`engineVersion: 3`)**.

---

## 1. Template Inventory & Phase B Consolidation Status

| Template ID | Public Name | Engine State | Key V3 Implementation Highlights |
|---|---|---|---|
| `smithdental` | Smith Dental | **V3 (Phase A Complete)** | `core.stats/metric-band`, `core.about/split-details`, `core.team/cards`, `/privacy` via `core.legal/standard`; V2 backward compat retained |
| `restaurant` | Marigold & Oak | **V3 (Phase B Step 1 Complete)** | `ember-hearth` palette, `atelier-sans` pairing, `industry.menu/categories` (12 grouped dishes + dotted-leader pricing), reservations CTA, mobile bar |
| `legal` | Hale & Mercer | **V3 (Phase B Step 2 Complete)** | `navy-bronze` palette, `monograph-serif` pairing, contrast-tone Approach band, face-cropped attorney cards, `/privacy` + `/terms` legal pages |
| `forma` | Forma | **V3 (Phase B Step 3 Complete)** | `paper-vermilion` palette, 6 pages (`/`, `/studio`, `/residences`, `/casa-sol`, `/journal`, `/contact`), `core.articles/editorial-grid`, `core.contact/multi-office`, custom `itemLinkLabel` + `meta` on `visual-portfolio` |
| `maison-architecture` | Maison Architecture | **V3** | `ivory-forest` palette, multi-page studio + projects architecture blueprint (`MAISON_BLUEPRINT`) |
| `crown-blade` | Crown & Blade | **V3** | `obsidian-ivory` palette (`CROWN_BLADE_BLUEPRINT`) |
| `serenity-glow` | Serenity Glow Studio | **V3** | `rose-editorial` palette, `editorial-directory` hero (`SERENITY_GLOW_BLUEPRINT`) |

---

## 2. Capabilities Added Across Phase A & Phase B

### Phase A (`smithdental`)
- **Schemas & Renderers (`src/site/v3/`)**: `core.legal/standard` (`V3Legal.tsx`), `core.stats/metric-band` (`V3Stats.tsx`), `core.about/split-details` (`V3About.tsx`), `core.team/cards` (`V3Team.tsx`).
- **Blueprint Precedence**: `listCatalogTemplates()` and creation/preview helpers resolve V3 blueprints before legacy `isTemplateId()`, ensuring each migrated ID appears **once** in the catalogue with `engineVersion: 3`.

### Phase B (`restaurant`, `legal`, `forma`)
1. **Palettes (`src/site/v3/theme.ts`)**:
   - `ember-hearth` (Marigold & Oak — warm cream linen, deep oak bark ink, wood-fired terracotta)
   - `navy-bronze` (Hale & Mercer — ivory stationery, deep navy counsel ink, bronze accents)
   - `paper-vermilion` (Forma — warm gallery paper, crisp monograph ink, vermilion accents)
2. **Restaurant Menu Component (`industry.menu/categories`)**:
   - `INDUSTRY_MENU_SCHEMA` (`tier: "industry"`, `sector: "restaurant"`) and `V3Menu.tsx` supporting 1–3 column grouped course layouts, dietary notes, pricing, and live-click editing preserving original `items[<idx>]` indices.
3. **Portfolio, Team & Multi-Office Extensions**:
   - `core.services/visual-portfolio` (`V3ServicesEditorial.tsx`): added optional `itemLinkLabel` section field (defaults to `"View Service"`, enabling domain labels such as `"EXPLORE CASA SOL"`) and optional item `meta` (e.g., pricing/spec line).
   - `core.team/cards` (`V3Team.tsx`): added `showPhotos` boolean option (`default: true`) and made `item.image` optional (`required: false`) so text-only practitioner rosters render cleanly without placeholder gaps.
   - `core.contact/multi-office` (`V3Contact.tsx`): added 2–4 column regional office & hours directory (`items: { title, line1, line2?, line3? }`).
4. **Filterable Editorial Articles (`core.articles/editorial-grid`)**:
   - `CORE_ARTICLES_SCHEMA` and `V3Articles.tsx` with interactive category filter controls (`All` + unique item categories) and index-preserving `data-v3-field="items[<realIdx>].*"` editing targets.
5. **Template-Neutral Authoring Samples (`src/site/v3/studio/sampleData.ts`)**:
   - Added generic placeholder presets (`V3Menu`, `V3Articles`, `core.contact/multi-office`); zero template or brand names inside `src/site/**`.

---

## 3. Current Backward Compatibility Contract (Active During Phase B)

- **Existing Saved V2 Websites (`schemaVersion: 2`)**: `websiteStorage.ts`, `websiteLibrary.ts`, and `recovery.ts` dispatch by `schemaVersion` so previously saved V2 records and V1 localStorage drafts (`fastwebs.site-draft.<templateId>`) remain loadable, editable, duplicable, and salvageable via `parseSiteDocument` / `parseLegacySiteDocument` / `salvageSiteDocument`.
- **Frozen V2 Shared Snapshots (`/draft#fw1...`)**: `snapshot.ts` routes V2 snapshot payloads through `parseSiteDocument` -> `SiteView` while newly shared links for any of the 7 catalogue templates emit `schemaVersion: 3` snapshots rendered by `V3WebsiteRenderer`.
- **Template Registration**: Legacy `registerSiteTemplate(...)` entries for `smithdental`, `restaurant`, `legal`, and `forma` remain in `src/templates/index.ts` strictly for legacy saved-site / snapshot fallback; public creation and template viewing resolve the V3 blueprints exclusively.

---

## 4. Legacy Retirement Readiness Assessment

All 7 public catalogue templates now materialize exclusively as V3 documents (`engineVersion: 3`). No legacy V2 code was removed during Phase B. Before executing future decommission phases (Phase D/E), use the inventory and risk assessment below.

### 4.1 Remaining V2 Runtime Dependencies
- **Schema & Parsing**: `src/site/types.ts` (`SCHEMA_VERSION = 2`, `SiteDocument`, `SectionType`, `TemplateId`), `src/site/document.ts` (`parseSiteDocument`, `parseLegacySiteDocument`, prop/style/page mutators), `src/site/salvage.ts` (`salvageSiteDocument`), `src/site/defaults.ts` (`TEMPLATE_IDS`, `buildDocument`), `src/site/template.ts`, `src/site/registry.ts` (21 V2 `SectionType` specs), `src/site/fieldMatch.ts`.
- **V2 Renderer & Styling**: `src/site/render.tsx`, `src/site/render.mobile.tsx`, `src/site/renderUtils.ts`, `src/site/sectionParts.tsx`, `src/site/layoutSections.tsx`, `src/site/SiteView.tsx`, `src/site/SitePage.tsx`, `src/site/SiteButton.tsx`, `src/site/headerLinks.ts`, `src/site/themes.ts`, plus legacy template `.palette-*` / `.font-*` / layout CSS helpers in `src/index.css`.
- **Legacy Template Definitions**: `src/templates/{smithdental,restaurant,legal,forma}/{index,content}.ts` (note: `src/templates/forma/assets.ts` is actively imported by `src/templates/forma/v3Blueprint.ts` and must be kept or relocated before removing the legacy Forma files).
- **Mixed V2/V3 App Routers & Bridges**: `src/templates/registry.ts` (fallback `buildDocument`/`isTemplateId`), `src/site/editor/websiteStorage.ts`, `src/site/editor/websiteLibrary.ts`, `src/site/editor/recovery.ts`, `src/site/snapshot.ts`, `src/pages/EditorPage.tsx`, `src/pages/WebsitePreviewPage.tsx`, `src/pages/PublicPreviewPage.tsx`, `src/pages/TemplateViewerPage.tsx`, `src/pages/PublishDemoPage.tsx`, `src/site/preview/SiteFramePage.tsx`, `src/site/preview/SitePreviewPage.tsx`.

### 4.2 Remaining V2 Editor Dependencies
- Inline V2 `WebsiteEditor` component in `src/pages/EditorPage.tsx`, plus:
  - `src/site/editor/BuildPanel.tsx`, `PitchPanel.tsx`, `DesignPanel.tsx`, `PagePanel.tsx`, `BrandControls.tsx`, `useSiteDocument.ts`, `history.ts`, `SiteEditorFrame.tsx` / `EditorPreview.tsx` (V2 frame bridge).

### 4.3 Shared Modules Retained Post-V2 (Do NOT Retire)
- `src/site/brandtheme.ts`, `src/site/themeCatalogue/`, `src/site/buttons.ts`, `src/site/socialLinks.tsx`, `src/site/urls.ts`, `src/site/personalize.ts`, `src/site/share.ts`, `src/site/imageUpload.ts`, `src/site/visitorTheme.ts`, `src/site/useVisitorTheme.ts`, `src/site/VisitorThemeToggle.tsx`, `src/site/useIsPhone.ts`, `src/site/websiteId.ts`, `src/site/catalogue.ts`.
- `src/site/editor/` shared utilities actively used by V3 or platform chrome: `autosaveController.ts`, `SaveStatus.tsx`, `RecoveryPanel.tsx`, `ImageDropZone.tsx`, `ChoiceRow.tsx`, `ButtonControls.tsx`, `ThemeCard.tsx`, `useResizableSidebar.ts`, `siteStatus.ts`.
- `src/ui/` and `@subframe/core` application UI system.

### 4.4 Conversion Feasibility & Architectural Risks
1. **Saved V2 Websites (`schemaVersion: 2`) & V1 Local Drafts**:
   - **Feasibility: High.** Because V2 `SiteDocument` has fixed per-template `templateId`, structured `sections[]`, `brand`, `design`, `buttons`, and `headerLinks`, a deterministic per-template V2→V3 upgrader can map each saved V2 site onto its corresponding V3 blueprint (`smithdental`, `restaurant`, `legal`, `forma`) and replay edited text props, button configs, brand values, theme/palette overrides, and custom uploaded images.
   - **Pre-upgrade Safety Rule:** Before saving an upgraded V3 record over a `schemaVersion: 2` key, persist a raw recovery backup under `fastwebs.recovery.v1.*` and validate edge cases (reordered/added/deleted V2 sections, custom CSS palette overrides, `forma` 6-page edits) against fixture saves from all 4 legacy templates.
2. **Frozen Shared Snapshots (`/draft#fw1...`)**:
   - **Feasibility: Medium (Immutable External URLs).** Existing shared links carry gzipped V2 JSON in URL hashes that the server never sees. Either preserve a minimal read-only V2→V3 adapter in `openSnapshot()` (upgrading V2 payloads in-memory into V3 for `V3WebsiteRenderer`) or retain read-only `SiteView` until legacy V2 links age out. Keeping an in-memory V2→V3 snapshot adapter lets us delete the entire V2 renderer without breaking historical URLs.
3. **Critical File Coupling to Untangle Before Deleting V2**:
   - **`src/site/types.ts` Split (Blocker):** Shared domain types actively imported by V3 (`Brand`, `SOCIAL_KEYS`, `Button*`, `SectionStyle`, `SectionTone`, `SectionSpacing`, `SiteHeadingFont`, `Design` tokens) currently live inside `src/site/types.ts` alongside V2 `SiteDocument`, `SectionType`, and `TemplateId`. Extract shared primitives into a V3/shared types module before deleting V2 types.
   - **`src/templates/forma/assets.ts`:** Imported directly by `src/templates/forma/v3Blueprint.ts` — keep `assets.ts` intact when removing `src/templates/forma/{index,content}.ts`.
   - **Legacy Engine Tests (`tests/engine/*.test.cjs`):** Numerous existing suites (`build.test.cjs`, `buttons.test.cjs`, `restaurant.test.cjs`, `legal.test.cjs`, `forma.test.cjs`, `pages.test.cjs`, `layout-pages.test.cjs`, `snapshot.test.cjs`, `persistence.test.cjs`, `engine.test.cjs`) directly import V2 helpers; update or replace those with V2→V3 migration + V3 equivalents when executing Phase D/E.

### 4.5 Recommended Next-Stage Retirement Sequence (When Ready)
1. **Phase D (V2→V3 Upgrader & Creation Freeze):** Extract shared primitives out of `src/site/types.ts`; implement and fixture-test a deterministic V2→V3 upgrader covering `websiteStorage.loadWebsite()`, `recovery`, and `openSnapshot()`; stop registering legacy `registerSiteTemplate(...)` entries at runtime.
2. **Phase E (V2 Decommission):** Remove V2 branches in `EditorPage`, `WebsitePreviewPage`, `PublicPreviewPage`, `TemplateViewerPage`, `PublishDemoPage`, `SiteFramePage`, and `SitePreviewPage`; delete V2 renderer (`render*`, `SiteView`, `SitePage`, `SiteButton`, `sectionParts`, `layoutSections`, `themes`, `fieldMatch`, `headerLinks`), V2 document/salvage/defaults/registry, V2 editor panels (`BuildPanel`, `PitchPanel`, `DesignPanel`, `PagePanel`, `BrandControls`, `history`), legacy `content.ts`/`index.ts` template definitions, and unused V2 CSS rules.

---

## 5. Phase C — Lossless V2 Conversion, Safe Upgrade & Decommission Plan

> **Phase C Verified Baseline:** `437/437` passing Node engine & integration tests (`tests/engine/*.test.cjs`), `0` TypeScript errors (`tsc -b --noEmit`), and clean Vite production build (`npm run build`). Zero V2 files or user storage entries were removed during Phase C.

### 5.1 Lossless-Gated V2→V3 Document Converter (`src/site/legacyToV3.ts`)
- **Contract:** `convertV2ToV3Document(doc, options?)` deterministically converts `SiteDocument` (`schemaVersion: 2`) into a schema-validated `WebsiteDocumentV3` (`schemaVersion: 3`) via existing V3 blueprints and `defaultV3Registry`, never mutating the input V2 document.
- **Preserved Customizations:**
  - `websiteId`, `brand` (`name`, `phone`, `email`, optional `linkedin`/`instagram`/`facebook`, plus location-extracted `address`/`hours`).
  - `design` (`theme` light/dark, `brandTheme` preset + custom primary/accent hex overrides, `headingFont`, blueprint `paletteId` & `fontPairingId`).
  - Body section order, section ID remapping (including section-targeted button & navigation links and rebuilt `pitchBindings`), section styles (`tone`, `spacing`), custom images (including `data:image/*` uploads), buttons (`style`, `shape`, `size`, `width`, `color`, `customColor`, `icon`, `link`), and button groups.
  - Structured sections: heroes (`split-photo`, `full-bleed`, `centered`), services (`three-cards`, `six-cards`), `features/columns`, `about/split-details`, `intro/statement`, `team/three-cards`, `testimonials/*`, `cta/centered`, `cta/band`, `menu/categories`, `gallery/mosaic`, `stats/four-up`, `facts/table` (supporting both spec `label->value` and metric-first `24 -> RESIDENCES` rows), `faq/accordion`, `offices/columns`, paired `page/title` + `properties/cards` → `core.services/visual-portfolio`, `properties/index` → `core.services/editorial-index`, `form/enquiry` (up to 4 standard fields), `location/*`, and secondary `doc.pageCopy` legal page edits.
- **Explicit Refusal Rules (No Silent Data Loss):**
  Returns `{ ok: false, limitations, reason }` and leaves the V2 document untouched whenever any unsupported variant (`hero/split-form`, `hero/split-image`, `services/split-list`, `cta/split`, un-paired `page/title`), customized multi-column newsletter/link columns, non-default unlinked footer links, duplicate/diverging/custom-row `location` sections, styled `location` directions buttons, non-default `services/six-cards` `linkLabel`, multi-button/custom-group `hero/centered`, 5th `form/enquiry` field, missing required photo, unknown `pageCopy` key, or unknown `brandTheme.preset` is encountered.

### 5.2 Safe One-Site Storage Upgrade & Compatibility Fallback
- **On-Demand Per-Site Upgrade (`upgradeStoredWebsiteV2ToV3` in `src/site/editor/websiteStorage.ts`):**
  1. **No bulk migration:** `localStorage` is never batch-migrated; upgrades occur strictly on individual website open in `EditorPage.tsx`.
  2. **Idempotent:** Opening an already-V3 site returns `{ status: "already-v3" }` with zero writes.
  3. **Recovery-first & quota-safe:** Validates `convertV2ToV3Document` + `parseWebsiteDocumentV3` *before* writing anything, persists the raw V2 JSON envelope under `fastwebs.recovery.v1.pre-v3-<websiteId>.<ms>`, overwrites `fastwebs.website.v1.<websiteId>` with verified read-back, and rolls back cleanly on quota/write failure without corrupting the V2 record or `originKey`.
  4. **Dashboard & status continuity:** Preserves `websiteId`, external `fastwebs.site-status.v1` (`siteStatus`), and `hasBeenWorkedOn` semantics (untouched V2 template sites stay hidden via updated `TEMPLATE_ORIGIN`, previously worked-on sites and `COPY_ORIGIN` duplicates remain visible).
  5. **Fallback:** Unsupported V2 sites or upgrade failures write nothing and open cleanly in the legacy `WebsiteEditor` with an explanatory status banner.
- **Frozen Shared Snapshots (`resolveSnapshotDocumentV3` in `src/site/snapshot.ts`, wired in `src/pages/DraftPreviewPage.tsx`):**
  - Historical `/draft#fw1...` V2 links stay valid with zero changes to `openSnapshot()`. Eligible V2 snapshots upgrade deterministically in memory for `LazyV3WebsiteRenderer`; unsupported V2 snapshots fall back cleanly to read-only `SiteView`.

### 5.3 Grep Audit of Remaining V2 Symbol References (`src/` & `tests/`)
Scoped symbol scan (`SiteView|SiteDocument|buildDocument|isTemplateId|getSiteTemplate|registerSiteTemplate|SITE_TEMPLATES|SECTION_REGISTRY|parseSiteDocument|WebsiteEditor|salvageSiteDocument`):
- **Pages (`src/pages/`):** `EditorPage.tsx` (16 — legacy fallback `WebsiteEditor`), `PublishDemoPage.tsx` (7), `PublicPreviewPage.tsx` (5), `WebsitePreviewPage.tsx` (4), `ShareDraftDialog.tsx` (3 — union type), `DashboardPage.tsx` (2 — union type), `DraftPreviewPage.tsx` (2 — `SiteView` fallback), `PreviewFooterNotice.tsx` (2 — union type). (`V3EditorPreviewPage.tsx` matched only the substring `WebsiteEditor` inside `V3WebsiteEditor`.)
- **Engine (`src/site/`):** Core V2 modules (`document.ts` 56, `editor/websiteStorage.ts` 21, `legacyToV3.ts` 12, `themes.ts` 11, `editor/BuildPanel.tsx` 10, `defaults.ts` 9, `editor/websiteLibrary.ts` 9, `render.tsx` 7, `salvage.ts` 7, `preview/SiteFramePage.tsx` 7, `editor/history.ts` 7, `SiteView.tsx` 6, `editor/BrandControls.tsx` 6, `snapshot.ts` 5, `registry.ts` 5, `template.ts` 5, `editor/buildModel.ts` 5, `preview/SitePreviewPage.tsx` 5, plus 1–4 refs in remaining V2 helpers/adapters).
- **Templates (`src/templates/`):** `index.ts` (5), `registry.ts` (3), and `{forma,legal,restaurant,smithdental}/content.ts` (2 each).
- **Subframe & UI Audit:** `@subframe/core` appears in 15 files under `src/pages`, `src/components`, `src/site` (zero inside `src/site/v3/` pure engine modules — icons are UI-shell only). `src/ui/**`, `@subframe/core`, and `@subframe/cli` stay intact for platform chrome (Landing, Dashboard, Dialogs, Navigation).

### 5.4 Explicit Phase D / Phase E Execution Plan (Delete / Keep / Small-Edit)

#### Blockers to Resolve First in Phase D
1. **Split `src/site/types.ts`:** Extract shared domain contracts imported by V3 (`Brand`, `SOCIAL_KEYS`, `SocialKey`, `ButtonStyle`, `ButtonShape`, `ButtonSize`, `ButtonWidth`, `ButtonAlign`, `ButtonColor`, `ButtonIconId`, `ButtonLinkType`, `ButtonGap`, `ButtonDirection`, `ButtonConfig`, `ButtonSlotSpec`, `ButtonGroupConfig`, `ButtonGroupSpec`, `SectionStyle`, `SectionTone`, `SectionSpacing`, `SiteHeadingFont`, `SiteTheme`, `SiteViewport`, `BrandTheme`) into `src/site/sharedTypes.ts` before removing V2 `SiteDocument` / `SectionType` / `TemplateId` / `SCHEMA_VERSION = 2`.
2. **Preserve `src/templates/forma/assets.ts`:** `src/templates/forma/v3Blueprint.ts` imports `FORMA_IMAGES` from `./assets`. Keep `src/templates/forma/assets.ts` (or move into `src/templates/forma/v3Assets.ts`) when deleting `content.ts`, `index.ts`, and `variants.ts`.
3. **Decide V2 Fallback Policy:** If Phase E retires `WebsiteEditor` and `SiteView`, keep `src/site/legacyToV3.ts` + a minimal read-only V2 parser until stored V2 sites and historical V2 `/draft#fw1` links are aged out, or convert/flag remaining unsupported V2 records explicitly before deletion.

#### Keep Intact
- `src/site/v3/**` (all V3 schema, operations, blueprints, theme, typography, renderers, studio)
- `src/site/editor/v3/**` (`V3WebsiteEditor`, `V3BuildPanel`, `V3PitchPanel`, `V3DesignPanel`, `V3PreviewFrame`, `useV3Document`)
- `src/site/preview/V3FramePage.tsx`
- Shared platform & theme utilities: `src/site/brandtheme.ts`, `src/site/themeCatalogue/**`, `src/site/buttons.ts`, `src/site/socialLinks.tsx`, `src/site/urls.ts`, `src/site/personalize.ts` (minus `withBrand`/`withBrandName` V2 signature), `src/site/share.ts`, `src/site/catalogue.ts`, `src/site/visitorTheme.ts`, `src/site/useVisitorTheme.ts`, `src/site/VisitorThemeToggle.tsx`, `src/site/useIsPhone.ts`, `src/site/websiteId.ts`, `src/site/preview/protocol.ts`
- Shared editor UI utilities: `src/site/editor/{autosaveController.ts,SaveStatus.tsx,RecoveryPanel.tsx,ImageDropZone.tsx,ChoiceRow.tsx,ButtonControls.tsx,ThemeCard.tsx,imageUpload.ts,siteStatus.ts,useResizableSidebar.ts}`
- Templates: `src/templates/{forma,legal,restaurant,smithdental}/v3Blueprint.ts`, `src/templates/forma/assets.ts`, `src/templates/registry.ts` (simplified to pure V3 lookup)
- Platform UI Kit: `src/ui/**`, `@subframe/core`

#### Delete in Phase E (After Legacy V2 Fallback Sunset)
- **V2 Templates:** `src/templates/{forma,legal,restaurant,smithdental}/{content.ts,index.ts}` and `src/templates/{legal,restaurant,smithdental}/variants.ts`
- **V2 Document & Engine:** `src/site/{defaults.ts,document.ts,salvage.ts,registry.ts,template.ts,fieldMatch.ts,headerLinks.ts,themes.ts,types.ts}` (after extracting shared types)
- **V2 Renderer:** `src/site/{SiteView.tsx,SitePage.tsx,SiteButton.tsx,render.tsx,render.mobile.tsx,renderUtils.ts,sectionParts.tsx,layoutSections.tsx,TemplatePreview.tsx}`
- **V2 Preview Frame:** `src/site/preview/{SiteFramePage.tsx,SitePreviewFrame.tsx,SitePreviewPage.tsx}` (remove App routes to V2 preview frames)
- **V2 Editor:** `src/site/editor/{BuildPanel.tsx,PitchPanel.tsx,PagePanel.tsx,BrandControls.tsx,buildModel.ts,history.ts,types.ts,useSiteDocument.ts}`
- **Legacy Engine Tests to Retire/Replace (`tests/engine/`):** `engine.test.cjs`, `build.test.cjs`, `buttons.test.cjs`, `restaurant.test.cjs`, `legal.test.cjs`, `forma.test.cjs`, `pages.test.cjs`, `layout-pages.test.cjs`; refactor shared storage/snapshot/personalize/visitorTheme/preview-notice tests (`persistence.test.cjs`, `snapshot.test.cjs`, `personalize.test.cjs`, `visitorTheme.test.cjs`, `websiteLibrary.test.cjs`, `preview-footer-notice.test.cjs`) to remove V2 `buildDocument` fixtures once `defaults.ts` is retired. Keep `v3-*.test.cjs` and `brandtheme.test.cjs`.

#### Small Edits Required in Phase D/E
- `src/pages/EditorPage.tsx`: remove inline `WebsiteEditor` component and load directly into `V3WebsiteEditor` (with unsupported-legacy guidance if converter kept headless).
- `src/pages/DraftPreviewPage.tsx`, `src/pages/WebsitePreviewPage.tsx`, `src/pages/PublicPreviewPage.tsx`, `src/pages/PublishDemoPage.tsx`, `src/pages/DashboardPage.tsx`, `src/pages/ShareDraftDialog.tsx`, `src/pages/PreviewFooterNotice.tsx`: narrow `AnySiteDocument` → `WebsiteDocumentV3` and remove `<SiteView>` / `getSiteTemplate` / `buildDocument` branches.
- `src/site/editor/{websiteStorage.ts,websiteLibrary.ts,recovery.ts}`, `src/site/snapshot.ts`, `src/site/visitorTheme.ts`: simplify dual-schema branches to V3-only (plus optional archived V2→V3 ingestion if retaining upgrade compatibility).
- `src/templates/index.ts`, `src/templates/registry.ts`: register only V3 blueprints.
- `src/index.css`: audit and prune unused legacy `.palette-*` and `.font-display-serif` rules once `<SiteView>` is deleted.

### 5.5 Residual Limitations & Production Bundle Baseline
- **Media & Draft Snapshot Limits:** Browser-local storage quotas (`localStorage`, ~5–10 MB per origin) and gzipped URL snapshot caps (`SNAPSHOT_MAX_FRAGMENT = 120,000` chars) mean large/multiple embedded `data:image/*` uploads still require external cloud media hosting in a future backend phase.
- **Unconvertible V2 Customizations:** V2 sites using dropped layout variants (`hero/split-form`, `hero/split-image`, `services/split-list`, `cta/split`) or unrecognized `location`/footer/enquiry customizations remain on legacy fallback until manually recreated or given dedicated V3 variants.
- **Verification Scope:** All 437 automated tests (Node engine + React SSR suite) and TypeScript/Vite/oxlint checks ran and passed in local CLI; interactive live-browser click-through testing on `vite preview` was not executed in this environment.
- **Baseline Production Bundle (`dist/assets/`, Phase C verified build):**
  - `dist/index.html`: `0.99 kB` (`gzip: 0.47 kB`)
  - `dist/assets/index-72wELLcY.css`: `152.39 kB` (`gzip: 23.11 kB`)
  - `dist/assets/index-DhVCMRpp.js`: `2,066.68 kB` (`gzip: 531.98 kB`) — main bundle currently still includes V2 editor/renderer + Subframe UI kit until Phase E removal
  - `dist/assets/starterRenderers-DdVXMchv.js`: `183.58 kB` (`gzip: 26.65 kB`)
  - `dist/assets/V3WebsiteEditor-CjRD_E3t.js`: `63.56 kB` (`gzip: 14.48 kB`)
  - `dist/assets/SchemaSectionControls-COHfWe5_.js`: `40.78 kB` (`gzip: 8.35 kB`)
  - `dist/assets/SectionStudioPage-HOXdXH3a.js`: `23.57 kB` (`gzip: 5.32 kB`)
  - `dist/assets/V3DevPreviewPage-CHRCx77l.js`: `9.31 kB` (`gzip: 2.44 kB`)
  - `dist/assets/V3WebsiteRenderer-wSikpZIC.js`: `7.02 kB` (`gzip: 2.55 kB`)
  - `dist/assets/V3FrameHost-Bkofwymk.js`: `3.16 kB` (`gzip: 1.28 kB`)
  - `dist/assets/V3DevPreviewFrame-BWLV1IUK.js`: `0.51 kB` (`gzip: 0.37 kB`)
  - `dist/assets/V3EditorPreviewPage-QWv0HtSx.js`: `0.45 kB` (`gzip: 0.34 kB`)
  - `dist/assets/V3FramePage-C5wK-eAs.js`: `0.26 kB` (`gzip: 0.22 kB`)

---

## 6. Phase D — Final Legacy Engine Retirement (Complete)

> **Unified V3 Baseline (Phase D Complete):** `287/287` passing Node engine & integration tests (`tests/engine/*.test.cjs`), `0` TypeScript errors (`tsc -b --noEmit`), `0` `oxlint` warnings/errors, and clean Vite production build (`npm run build`). V3 (`WebsiteDocumentV3`, `V3WebsiteEditor`, `V3WebsiteRenderer`, `defaultV3Registry`, `V3BlueprintRegistry`) is now the **sole active website engine, editor, renderer, and section registry**.

### 6.1 Retired V2 Architecture (40 Source Files Removed)
- **V2 Engine & Document Model (`src/site/`, 17 files removed):** `defaults.ts`, `document.ts`, `fieldMatch.ts`, `headerLinks.ts`, `layoutSections.tsx`, `registry.ts`, `render.mobile.tsx`, `render.tsx`, `renderUtils.ts`, `salvage.ts`, `sectionParts.tsx`, `SiteButton.tsx`, `SitePage.tsx`, `SiteView.tsx`, `template.ts`, `themes.ts`, `types.ts`.
  - Shared domain primitives (`Brand`, `SOCIAL_KEYS`, `Button*`, `SectionStyle`, `SectionTone`, `SectionSpacing`, `SiteHeadingFont`, `SiteTheme`, `SiteViewport`, `BrandTheme`) were extracted cleanly into `src/site/sharedTypes.ts`.
- **V2 Editor (`src/site/editor/`, 10 files removed):** `BrandControls.tsx`, `buildModel.ts`, `BuildPanel.tsx`, `ButtonControls.tsx`, `history.ts`, `PagePanel.tsx`, `PitchPanel.tsx`, `ThemeCard.tsx`, `types.ts`, `useSiteDocument.ts`.
- **V2 Previews (`src/site/preview/`, 2 files removed):** `SitePreviewFrame.tsx`, `SitePreviewPage.tsx`. (`SiteFramePage.tsx` now renders `LazyV3WebsiteRenderer` for `/site-frame/:templateId`; `V3FramePage.tsx` serves `/v3-frame/:templateId`.)
- **Legacy V2 Template Definitions (`src/templates/`, 11 files removed):** `smithdental/{content,index,variants}.ts`, `restaurant/{content,index,variants}.ts`, `legal/{content,index,variants}.ts`, `forma/{content,index}.ts`. (`src/templates/forma/assets.ts` is retained for `src/templates/forma/v3Blueprint.ts`.)
- **Legacy Engine Tests Retired / Consolidated:** Retired obsolete V2-only suites (`engine.test.cjs`, `build.test.cjs`, `restaurant.test.cjs`, `legal.test.cjs`, `forma.test.cjs`, `pages.test.cjs`, `layout-pages.test.cjs`) and updated remaining cross-cutting tests (`persistence.test.cjs`, `snapshot.test.cjs`, `personalize.test.cjs`, `visitorTheme.test.cjs`, `websiteLibrary.test.cjs`, `buttons.test.cjs`, `brandtheme.test.cjs`, `editor-refinement-checkpoint.test.cjs`, `v3-*.test.cjs`) to use self-contained `tests/engine/fixtures/legacyV2Fixtures.cjs` and V3 contracts.

### 6.2 Retained Lightweight Legacy Compatibility (No V2 Runtime Dependencies)
- **`src/site/legacyToV3.ts`:** Retained as a standalone, V2-independent V2→V3 converter operating strictly against `V3BlueprintRegistry`, `defaultV3Registry`, and `parseWebsiteDocumentV3`.
- **Saved V2 Websites & V1 Drafts (`src/site/editor/websiteStorage.ts`, `src/pages/EditorPage.tsx`, `src/pages/WebsiteEntryPages.tsx`, `src/pages/WebsiteRecoveryScreen.tsx`):**
  - Opening a convertible V2 saved website (`schemaVersion: 2`) or legacy V1 draft upgrades it safely on demand to V3 after archiving a raw recovery backup (`fastwebs.recovery.v1.*`).
  - Unsupported or unreadable legacy saves never mutate stored user data; instead they surface `WebsiteRecoveryScreen` (`legacy-unsupported` / `legacy-unreadable`) with a `.json` backup export action and limitation details.
- **Historical Shared Snapshots (`src/site/snapshot.ts`, `src/pages/DraftPreviewPage.tsx`):**
  - Convertible `/draft#fw1...` V2 snapshot URLs upgrade in-memory inside `openSnapshot()` to `WebsiteDocumentV3` and render via `LazyV3WebsiteRenderer`.
  - Unsupported historical V2 snapshot URLs display a clear compatibility notice rather than requiring a retired V2 renderer.

### 6.3 Verified Post-Retirement Production Bundle (`dist/assets/`)
- `dist/index.html`: `1.08 kB` (`gzip: 0.50 kB`)
- `dist/assets/index-B37Rzk3U.css`: `131.77 kB` (`gzip: 20.07 kB`) — **`-20.62 kB` (`-13.5%`) vs Phase C baseline**
- `dist/assets/index-DUCOv9JD.js`: `1,825.74 kB` (`gzip: 482.24 kB`) — **`-240.94 kB` (`-11.7%`) / `-49.74 kB` gzip vs Phase C baseline**
- `dist/assets/starterRenderers-s2H0QhNj.js`: `183.62 kB` (`gzip: 26.67 kB`)
- `dist/assets/V3WebsiteEditor-DDfAGwFF.js`: `70.96 kB` (`gzip: 16.44 kB`)
- `dist/assets/SchemaSectionControls-Br1-Vk9X.js`: `48.03 kB` (`gzip: 10.68 kB`)
- `dist/assets/SectionStudioPage-BNFNu9IJ.js`: `23.61 kB` (`gzip: 5.34 kB`)
- `dist/assets/V3DevPreviewPage-TZNclh-p.js`: `9.36 kB` (`gzip: 2.46 kB`)
- `dist/assets/V3WebsiteRenderer-D5beBxQI.js`: `7.06 kB` (`gzip: 2.57 kB`)
- `dist/assets/V3FrameHost-Diy05rTC.js`: `3.20 kB` (`gzip: 1.30 kB`)
- `dist/assets/V3DevPreviewFrame-BfOFxSVO.js`: `0.55 kB` (`gzip: 0.40 kB`)
- `dist/assets/V3EditorPreviewPage-CC56cUnl.js`: `0.48 kB` (`gzip: 0.36 kB`)
- `dist/assets/V3FramePage-B3t7vP5p.js`: `0.26 kB` (`gzip: 0.22 kB`)


