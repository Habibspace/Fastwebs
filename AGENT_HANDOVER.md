# Fastwebs: Agent Handover

This is the permanent handover for any Agent continuing Fastwebs. Read it fully before changing code. It records what the product is, how it is built, what is finished, what is not, and decisions that must not be reversed by accident.

---

## 1. Product vision

**What Fastwebs is.** A premium, sector-specific website builder for freelancers. A freelancer picks an industry template, enters a client's details, customizes the site in an editor, previews it, and eventually publishes it.

**What it is not.**
- Not a generic AI website generator. No AI-generated websites.
- Not a blank-canvas builder. Every site starts from a curated industry template.
- Not a place where templates are free-form pages. Every site is a structured document rendered by one engine.

**Target users.** Freelancers and small agencies who build sites for clients in specific sectors (dental, restaurants, legal, fitness, and so on). They need a credible, premium result in minutes, and some control over the result.

**Product workflow.**
1. Choose a template in the marketplace (`/templates`, or the landing page template section).
2. "Use This Template" creates a new, independent website (`/websites/new?template=<id>`).
3. The editor (`/editor/<websiteId>`) opens it. The freelancer uses **Pitch Mode** for quick personalization, or **Build Mode** for structure and design.
4. Preview on desktop, tablet and mobile.
5. Publish is not implemented yet (see limitations).

**Principles for premium, distinctive industry sites.**
- Different industries must look genuinely different: different palettes, type, layouts and imagery. Never make every template look like the same generic design with different text.
- Premium means considered spacing, real photography, real copy, and restrained colour. Placeholder copy is not acceptable in a template.
- Templates are curated. No free-form site generation.
- Customization is structured: reusable sections, variants, and typed fields. Nothing lets a user write arbitrary CSS or markup.

---

## 2. Architecture

The project is one Vite + React + TypeScript + Tailwind app. Two areas must stay separate.

### 2.1 Platform UI vs Website Engine

| Area | Purpose | Main folders |
|---|---|---|
| **Platform UI** | Landing page, marketplace, dashboard, editor chrome, navigation | `src/pages/`, `src/LandingPage.tsx`, `src/ui/` (Subframe-exported components) |
| **Website Engine** | Website document, types, template registry, section registry, renderer, themes, editing operations, persistence | `src/site/`, `src/templates/` |

**Rule.** The platform's design system must not leak into client websites. Client websites are styled only by their template's palette, font and the engine's theme tokens. Platform components (`src/ui/`) may be used inside the editor chrome, but a client site must never depend on a platform-only style.

### 2.2 Website document

One `SiteDocument` = one client website (`src/site/types.ts`).

```
SiteDocument {
  schemaVersion: 2
  websiteId        // unique per website, random ("site_<hex>"), never from the template
  templateId       // which template it was created from; fixed after creation
  theme?           // "light" | "dark"
  headingFont?     // "serif" | "sans" (website-level override)
  brand            // { name, phone, email }  (tokens {{name}} {{phone}} {{email}} allowed in text)
  sections[]       // ordered SectionInstance list
}
SectionInstance {
  id, type, variant, props: Record<string,string>,
  style?       // tone / spacing choices (fixed set, no free CSS)
  buttons?     // per-slot button settings (only non-default values stored)
  buttonGroups?// per-group order / gap / direction / align
}
```

All values are strings. There is no free-form HTML, CSS or script in the document.

**Validation is strict.** `parseSiteDocument` refuses unknown keys, unknown variants, unknown style values and malformed buttons. It never silently trims data, because trimming would lose the user's work on save. Damaged documents are handled by `salvage.ts` (best-effort rebuild under a new id) and the recovery panel. Documents from a newer schema are shown read-only and never overwritten.

### 2.3 Section registry and variants

`src/site/registry.ts` is the single source of truth for section types and variants.

- `SECTION_VARIANT_IDS` lists every type and its variant ids. The renderer tables are typed against it, so a variant cannot exist in one place and be missing from another (TypeScript fails).
- `SECTION_REGISTRY` declares, for each type, its label, variants, and each variant's **props** (`PropSpec`: key, label, kind `text|multiline|icon`, optional `pitch` tag).
- Pinned chrome is declared, not hard-coded: `placement: "top" | "bottom"` (header, footer) and `required: true` (hero). `FIXED_TYPES` and `REQUIRED_TYPES` are derived from these.
- Buttons are declared per variant (`buttons`, `buttonGroups`) — see §2.6.
- `VARIANT_DESCRIPTIONS` gives one line per variant (a test requires it).
- Numbered props (`card1Title`, `item2Body`, `cat1Item3Price`) are grouped by Build Mode via `buildModel.ts → groupFields`. A group needs at least two props sharing the same numbered prefix (`image1Src`, `image1Alt`), otherwise its fields are not grouped.

Current section types: `header, hero, stats, services, about, team, testimonials, cta, location, footer, menu, gallery`.

### 2.4 Renderer

- `src/site/render.tsx` — `SiteRenderer` turns a `SiteDocument` into React. The desktop renderer table `RENDERERS` maps each `type → variant → (ctx) => ReactNode`. It is typed exhaustively.
- `src/site/render.mobile.tsx` — `MOBILE_RENDERERS`, optional phone-specific layouts. A variant without an entry falls back to its desktop renderer (which is responsive).
- `src/site/SiteButton.tsx` — the single button renderer (see §2.6).
- `src/site/sectionParts.tsx` — reusable page parts: `FullBleedHero`, `MenuCategories`, `GalleryMosaic`.
- Every string on the page comes from the document (`ctx.get(key)`), with `{{name}}` etc. resolved.
- Images pass through `urls.ts → safeImageUrl` (only https/http, root-relative paths, and inline raster images). Links pass through `buttons.ts → resolveDestination`.
- Field selection in the editor preview: `fieldMatch.ts` maps a clicked element back to a prop by its rendered text or image source. Renderers must therefore show each editable prop's value as visible text or as an `<img src>`.

### 2.5 Themes, palettes and fonts

- `src/site/themes.ts` — `resolveTheme`, `getFontClass`, `getThemeClass`. A website's root gets `theme-light|theme-dark` + the template's palette class + the font class.
- `src/index.css` — tone scopes. `.theme-light` / `.theme-dark` re-map the semantic colour tokens (`--color-surface-*`, `--color-text-*`, `--color-action-*`, `--color-border-*`). `.tone-soft` / `.tone-muted` are section tints. `.font-display-serif` (Playfair) and `.font-display-sans` (Clash Display) change heading faces.
- **Template palettes.** A template may declare `palette: { light, dark }` (CSS class names). Those classes are defined in `index.css` (`.palette-ember-light`, `.palette-ember-dark`). The palette blocks also apply to nested `.theme-light` / `.theme-dark` wrappers (contrast sections, button groups on photos), so shared components pick up the palette with no per-template code. A template with no palette uses the platform neutral theme (Smith Dental).
- Section "contrast" tone inverts the site theme for that section only (`styleClasses.ts`).

### 2.6 Shared Button System

One definition, one renderer, used by every section.

- `src/site/buttons.ts` — pure rules: the closed choice sets (style: solid/outline/soft/ghost/link; shape: square/rounded/pill; size; width; icon and position; colour: brand/accent/neutral/custom `#rrggbb`; link types), `resolveButton` (stored settings over the slot's designed look), `normalizeButtonConfig` (defaults store nothing), `parseButtons`/`parseButtonGroups` (strict validation), `carryButtonSettings` (keep settings the new layout also supports), `resolveDestination` (the only place link safety is decided).
- `src/site/SiteButton.tsx` — renders a slot (`renderSlot`) or a configured group (`renderGroup`). With no stored settings it renders the same button the template designed.
- A layout declares its slots in the registry: `buttons: [{ id, label, labelKey, defaults:{style,size}, onInverse?, supports:[...] }]`, plus optional `buttonGroups`. `labelKey` names the text prop that holds the button label, so Pitch Mode and Build Mode edit the same text.
- **Destinations.** `section` (a section on the same page; a missing section is inert), `url` (https/http, root-relative only), `phone` (`tel:`), `email` (`mailto:`). `javascript:`, `data:`, `//host` and everything else resolve to nothing: the button stays inert, and Build Mode shows a warning. Unsafe values are *stored* but never *followed*, so a half-typed address never breaks a document.
- Build Mode controls: `src/site/editor/ButtonControls.tsx`. They are generated from the slot declaration, so a layout only offers what it supports.

### 2.7 Pitch Mode and Build Mode

Both edit the **same** `SiteDocument` through the same typed operations (`document.ts`), the same undo history and the same persistence. Switching modes never resets content.

- **Pitch Mode** (`src/site/editor/PitchPanel.tsx`): a short fixed list of fields. Each is a `PitchField` (`businessName`, `phone`, `eyebrow`, `headline`, `heroDescription`, `service1..3`). The template binds each field to one canonical section id (`pitchBindings`). A field whose section is missing or whose layout lacks the prop is shown disabled with the reason. Templates may relabel service fields (`pitchLabels`).
- **Build Mode** (`src/site/editor/BuildPanel.tsx`): navigator (click to select, drag or arrows to reorder), add / duplicate / delete (confirmed in place), layout switching, field editing (grouped), appearance (tone, spacing), button controls, reset section, website-wide heading typeface and reset website.
- Preview: desktop, tablet (820 px) and mobile viewports (`SitePreviewFrame.tsx`, `SiteFramePage.tsx`, protocol in `preview/protocol.ts`). Clicks in the preview select sections and fields.
- Undo/redo: `editor/history.ts` (in memory, 100 steps, consecutive keystrokes in one field coalesce). History is never saved and is cleared when another website loads. This is accepted for the current phase.

### 2.8 Templates: registration and new websites

A template is a folder under `src/templates/<id>/` that exports a `SiteTemplate` (`src/site/template.ts`):

- `meta` (id, name, category, sectorLabel, description) — shown on marketplace cards.
- `defaultTheme`, `fontClass`, optional `palette`.
- `createDocument(websiteId)` — the starting document (copy, images, buttons, links).
- `pitchBindings`, optional `pitchLabels`, `headerSectionIds` (what header links 1–4 jump to).
- `variantDefaults` — starter copy for layouts the starting document does not use, so a switched or added layout is never blank.
- `pages` — optional static pages (for example privacy).

**To register a template:**
1. Add its id to the `TemplateId` union (`src/site/types.ts`) and to `TEMPLATE_IDS` (`src/site/defaults.ts`).
2. Create `src/templates/<id>/index.ts`, `content.ts`, and optionally `variants.ts`.
3. Register it in `src/templates/index.ts` (`registerSiteTemplate(...)`).
4. Add a test file (copy `tests/engine/restaurant.test.cjs`).

The marketplace (`/templates`), the landing template section, and the template viewer (`/templates/:id`) all read the registry. **Do not hard-code a template in those pages.**

**New websites.** `/websites/new?template=<id>` always creates a new website with a fresh random `websiteId` (`websiteStorage.ts → createWebsite`). `/editor/:websiteId` opens an existing one. `/editor?template=<id>` is the legacy entry: it migrates the old single draft once, or reuses the compatibility website. Creating or switching templates never changes an existing website's identity.

**Persistence.** `src/site/editor/websiteStorage.ts`: each website is stored under its own key derived from `websiteId` (never from the template). Saves are validated before writing. Autosave is debounced; there is a save-status indicator, a flush on unload, and a retry. The browser store is `localStorage`; the module accepts any `KeyValueStore`, which is how tests run without a browser.

### 2.9 Relevant folders and files

```
src/
  LandingPage.tsx                 landing page; template section reads TEMPLATE_LIST; category chips filter
  App.tsx                         routes
  pages/
    EditorPage.tsx                editor shell (Pitch/Build, preview, undo)
    TemplateViewerPage.tsx        /templates/:templateId
    WebsiteEntryPages.tsx         /editor (legacy), /websites/new
    WebsiteRecoveryScreen.tsx     damaged / newer-schema websites
    site/TemplatesPage.tsx        /templates marketplace
  site/
    types.ts                      SiteDocument, SectionInstance, PitchField, button types
    defaults.ts                   TEMPLATE_IDS, buildDocument, templateSections, templateVariantDefaults
    template.ts                   SiteTemplate contract and registry
    registry.ts                   section registry, variants, icons, button slots (THE source of truth)
    document.ts                   every document operation (pure, returns new docs)
    buttons.ts                    button rules, validation, destinations
    SiteButton.tsx                button renderer
    render.tsx / render.mobile.tsx  renderers
    sectionParts.tsx              reusable page parts (hero, menu, gallery)
    style.ts / styleClasses.ts    tone and spacing choices
    themes.ts                     theme/palette/font classes
    urls.ts                       safe image and link checks
    salvage.ts                    best-effort repair of damaged documents
    fieldMatch.ts                 preview click -> field mapping
    editor/
      BuildPanel.tsx, ButtonControls.tsx, ChoiceRow.tsx, PitchPanel.tsx
      buildModel.ts               field grouping, navigator names
      history.ts                  undo/redo (pure)
      useSiteDocument.ts          React hook over history
      websiteStorage.ts           persistence, validation, create/load/save
      autosaveController.ts       debounced saves and status
      recovery.ts, RecoveryPanel.tsx, SaveStatus.tsx
    preview/                      device preview frame and protocol
    TemplatePreview.tsx           marketplace thumbnails (renders the real site in an iframe)
  templates/
    index.ts                      registers every template
    registry.ts                   marketplace catalogue (metadata only)
    smithdental/                  Smith Dental template (content.ts, index.ts, variants.ts)
    restaurant/                   Marigold & Oak template (content.ts, index.ts, variants.ts)
  index.css                       tokens, tone scopes, template palettes, fonts
  ui/                             Subframe-exported platform components (do not hand-edit casually)

tests/
  run-engine-tests.mjs            compiles src/site + src/templates (.ts only) and runs tests/engine
  engine/engine.test.cjs          registry, documents, schema, persistence basics
  engine/build.test.cjs           Build Mode operations and contracts
  engine/buttons.test.cjs         button system and undo
  engine/persistence.test.cjs     storage, autosave, recovery
  engine/restaurant.test.cjs      Marigold & Oak
  engine/fixtures/smithdental-template.json   golden copy of Smith Dental's starting document
```

`src/ui/components/Template_*` (Apex, BuildCraft, CarePulse) and some hard-coded "Smith Dental" strings in `Platform_Dashboard` / `Platform_Editor` are **legacy platform mock-ups**, not registered templates. Do not treat them as templates.

---

## 3. Current project state

### 3.1 Branch and commits

- Branch: `checkpoint/pre-phase1`
- Commits (oldest first):
  - `ab5800a` Phase 1: website identity and reliable persistence
  - `6571c6a` Phase 2: website engine architecture
  - `18120ce` Phase 2 safety: strict document validation, privacy review notice
  - `1415d98` Phase 3: Build Mode (navigator, add/duplicate/delete/reorder, layouts, content, appearance, undo/redo)
  - `e0073d3` Phase 3 follow-up: reusable Button System, registry-driven page chrome, starter copy for every layout
  - Phase 4 commit (latest): Marigold & Oak restaurant template, template palette hook, menu and gallery sections, full-bleed hero, visit-with-actions location layout, landing page templates from the registry, category filter chips
  - Run `git log --oneline -1` for the exact hash of the latest commit.

### 3.2 Smith Dental (`smithdental`)

- The original template. Healthcare, dental practice. Neutral platform theme, serif (Playfair) headings, light by default, dark available.
- Sections in order: header (simple), hero (split with photo), stats (four figures), services (six cards), about (photo with points), team (three people), testimonials (quote cards), cta (band), location (details with photo), footer (minimal).
- Buttons: header button, hero primary/secondary, CTA band button. Destinations on the migrated site were not set by default.
- Pitch fields bound: eyebrow, headline, heroDescription (hero), service1–3 (services), businessName, phone.
- Privacy page: placeholder copy, **reviewNote shown on the page** — not verified legal text. Must be replaced by the practice before publishing.
- **Frozen for preservation.** Its starting document is locked by `tests/engine/fixtures/smithdental-template.json`. A change that alters it is a regression unless explicitly requested.
- Added in Phase 4 (non-visual): new layout `location/visit-actions` only exists as an option; the default Smith Dental site is unchanged.
- Migrated site id used during testing: `site_migrated_smithdental` (legacy draft migration).

### 3.3 Marigold & Oak (`restaurant`)

- A wood-fired restaurant in a fictional town. Hospitality category. Espresso and terracotta palette (`palette-ember-*`), sans display headings (Clash Display), light by default.
- Sections in order: header (simple, "Reserve a table" linked to the reservation band), hero (`full-bleed`, photo with overlaid headline, "View the menu" and "Reserve a table"), about (story, photo with points), menu (`categories`, three columns, 4 dishes each, name / leader / price / description), services (signature dishes, three cards with food icons), gallery (`mosaic`, one large plus three photos), team (three people), testimonials (quote cards), cta (`centered` reservation card: reserve + call), location (`visit-actions`: hours, address, directions and call buttons), footer (multi-column).
- Pitch fields: eyebrow, headline, heroDescription (hero); service1–3 relabelled "Signature dish 1–3".
- **Sample content only.** Address `12 Example Lane, Riverside`, booking link `https://reservations.example/...`, map link `https://maps.example/...`, phone `+1 (555) 014-7720`. Reserved example domains and a fictional number. **Replace all of these before any real use.**
- Photos are public Unsplash CDN URLs, verified as loading, **not licensed** for production.
- No static pages yet; footer "Privacy" and "Terms" have no pages.
- Fields that the editor cannot edit through Pitch Mode: photos, email, button labels, menu items (Build Mode only).

### 3.4 Verification at this commit

- `npm test`: 136 of 136 engine tests pass.
- `npx tsc -b`: clean.
- `npm run lint`: 0 errors, about 71 warnings (pre-existing style warnings plus two `only-export-components` warnings in `SiteButton.tsx` and `render.mobile.tsx`).
- `npm run build`: succeeds.
- Browser (desktop, tablet, mobile): Smith Dental and Marigold & Oak rendered and edited; dark mode checked on the restaurant; marketplace, landing template section and category filter checked; Smith Dental desktop unchanged versus the golden document.

### 3.5 Remaining limitations and known issues

- **Publishing is not implemented.** The editor's Publish button only flips a local "✓ Published" label (`EditorPage.tsx`, `isPublished` state, not saved). No hosting, no auth, no billing (out of scope this phase).
- **Pitch Mode** does not cover main images, email, primary button labels or menu items. These are Build Mode only.
- **Pitch Mode** service labels are template-specific; the generic names are used by Smith Dental.
- **Undo history** is in memory only, is shared across Pitch and Build, and resets on reload. Acceptable for now; survives nothing.
- **Button coverage**: form submit buttons, the newsletter button, card "Learn more" links and the mobile Call/Book bar are not part of the Button System yet. Mobile buttons never go full width unless the layout's mobile renderer says so.
- **Buttons** are `<button>` elements: links work on click only (no middle-click or "open in new tab" from the context menu). They are inert in the editor preview.
- **Mobile**: `full-bleed` hero and visit-with-actions have no mobile-specific renderer (they use their responsive desktop layout). Visit buttons spacing below the info block is loose.
- **Restaurant**: contrast (inverted) sections were not visually verified; Accent and Neutral colour choices and custom colours were not visually verified across all sections.
- **Smith Dental** mobile was not re-verified after Phase 4 (desktop was).
- **Tests**: the test runner compiles only `.ts` files. React components are verified in the browser, not in automated tests.
- **Lint warnings**: `only-export-components` in `SiteButton.tsx` (exports helpers next to the component) and `render.mobile.tsx`. Harmless, but a future cleanup should move the helpers.
- **Marketplace category chips** are derived from template categories; categories with no template are hidden on purpose.
- **Browser test data**: during Phase 4 testing, a "Marigold & Oak" test website was created in the browser's local storage (`site_5cca164c81b2d4da7b700a9f`, left in dark mode). There is no delete control in this tooling; remove it from the dashboard or ignore it. It is not part of the repository.
- **Legacy mock-ups** in `src/ui/components/Template_*` and Smith Dental strings in `Platform_Dashboard` / `Platform_Editor` are static design-system mock-ups, not live data.

### 3.6 Important decisions: do not reverse accidentally

1. **Schema v2, strict validation.** Unknown keys, values or variants are refused, never silently dropped. Dropping data loses the user's work.
2. **Website identity is random and fixed.** `websiteId` is never derived from the template. Creating a website from a template always makes a new one. Switching templates never changes identity.
3. **Each website stores only its own document.** Templates are blueprints; websites never share a record.
4. **Defaults store nothing.** A button or section that matches its designed look stores no override, so templates can improve without rewriting user sites.
5. **One engine.** Templates supply content, palette, font, pitch bindings and starter copy. The renderer, editor and button system are shared. Do not add per-template branches to shared code (a test enforces this: the engine and editor must not name a template).
6. **Links are checked when rendered.** Unsafe destinations are stored but inert, so typing never breaks a document. Do not make `resolveDestination` permissive.
7. **Fixed chrome is declared in the registry** (`placement`, `required`), not hard-coded in engine code.
8. **Smith Dental's starting document is frozen** by the golden fixture. Update that fixture only on an explicit request.
9. **Undo history is in-memory.** It is not persisted, and changes applied through tools are not in the editor's own undo stack. Do not add persistence for history without a decision.
10. **Subframe sync has not been run.** Do not run it without explicit approval.
11. **No destructive Git operations** (reset, force push, branch rewrites) without approval. Commit only when asked.
12. **Test website data** lives in the user's browser storage, not in the repository.

---

## 4. Design-production strategy (official)

We have officially chosen a **hybrid, reference-driven workflow**. It is how new templates and visually ambitious sections are produced from now on.

1. **Design Studio.** Use a separate Subframe workspace as the Design Studio.
2. **Reference websites.** Create complete, visually ambitious reference websites there, one per template, each with its own direction.
3. **Sources.** Explore and use components from 21st.dev and other suitable design and motion resources.
4. **Export.** Export complete Subframe code, images, assets and visual references.
5. **Bring in.** Bring those into this project as references, not as final code.
6. **Extract.** Extract reusable components and section variants from the reference.
7. **Integrate.** Integrate each reference website into the existing Website Engine: sections in the registry, renderers, palettes, starter copy, buttons declared in the registry.
8. **Preserve.** Keep Pitch Mode, Build Mode, persistence, responsiveness and template independence working.

Individual components and animation references may be brought into the main project directly, if they are integrated through the same rules.

### Non-negotiable instructions

- **Never bypass the Website Engine** by inserting an entire independent website as one component or page.
- **Never compromise existing editor functionality** for visual similarity. If a design needs something the engine cannot express, extend the engine in a reusable way, with tests, and keep Smith Dental unchanged.
- **Reuse existing components** where they fit.
- **Build genuinely reusable components** when they are missing. Put them in `src/site/` (renderer parts) or as registry variants, not inside one template.
- **Allow industry-specific sections and distinctive visual designs** — and do not make all templates look alike.
- **Do not invent new templates from generic prompts.** Use supplied references and a documented brief.
- **Do not run Subframe sync** without explicit approval.
- **Do not perform destructive Git operations**, or overwrite existing work, without approval.

---

## 5. Working preferences

- Work in meaningful, complete tasks: implement, test, verify in the browser, then report once.
- Avoid endless inspect-plan-report-prompt loops. Make reasonable decisions and record them.
- Complete the implementation, the tests and the verification before reporting.
- Explain important decisions clearly, briefly, with the reason.
- Do not request screenshots unnecessarily. Use the browser to verify behaviour when it matters.
- Keep reports concise: what changed, what was verified, what is still open.
- When adding a template: update the registry, the variant defaults, the tests, and the marketplace-independence checks. Verify desktop, tablet and mobile.

---

## 6. Quick start for the next Agent

```
npm ci            # install from package-lock.json (Bun alternative: bun install --frozen-lockfile)
npm test          # engine tests
npx tsc -b        # type check
npm run lint      # oxlint (warnings only, expected)
npm run build     # production build
npm run dev       # http://localhost:5173
```

Routes: `/` landing · `/templates` marketplace · `/templates/<id>` template viewer · `/websites/new?template=<id>` create · `/editor/<websiteId>` editor · `/site-frame/<id>` and `/site-preview` (preview frames).
