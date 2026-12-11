# V3 Website Editability Contract & Coverage Audit (E4.4)

## Overview
Fastwebs V3 supports direct Build-mode inspection, contextual canvas editing, and unified single-step undoable edits across both section-scoped content and global business information (`doc.brand`).

This document defines the DOM marker contract, validation boundaries, intentional non-inline exceptions, and the full audit status across all registered V3 component variants.

---

## 1. Schema-to-DOM Marker Contract

1. **Section & Chrome Root Containers**
   - Every rendered section, header, and footer must emit:
     - `data-v3-section-id={section.id}`
     - `data-v3-section-type={section.type}`
     - `data-v3-section-variant={section.variant}`
     - `data-v3-role="header" | "body" | "footer"`
2. **Section Scalar Text Fields**
   - Text elements map directly to schema field keys via `data-v3-field="<fieldKey>"`.
   - For inline canvas editing (`useInlineText.ts`):
     - The marked DOM element must be a leaf element (`element.childElementCount === 0`) with no ancestor `[data-v3-field]`.
     - It must not sit inside an interactive element (`button`, `[data-button-slot]`, `input`, `textarea`, `select`, `[contenteditable=true]`, or `<a>`—except explicitly bound `brand.*` leaf spans inside non-navigating Build links).
     - Its `textContent` must match the stored schema string (`target.value`, or `“${target.value}”` for quote fields).
3. **List Item Fields**
   - Every list item row emits `data-v3-item-id={item.id}`.
   - Visible item fields emit `data-v3-field="<listKey>[<idx>].<itemField>"`.
   - `resolveInlineFieldPath` resolves the DOM index to the stable `item.id` before committing edits so reorders cannot target the wrong item.
4. **Media & Button Slots**
   - Media slots emit `data-v3-field` matching the media field path (e.g. `media`, `secondaryMedia`, `items[i].image`, `items[i].portrait`) inside `V3Media`.
   - Interactive buttons emit `data-button-slot={slot.id}` and `data-v3-field={slot.labelKey}` via `V3Button`. Button labels/links/variants are edited via `V3ButtonToolbar` / `V3ContextualButtonDialog` and the left sidebar, not raw inline text overlays.

---

## 2. Global Business Information (`brand.*`) Contract

1. **Supported Inline Global Fields (`src/site/v3/preview/globalText.ts`)**
   - `GLOBAL_TEXT_FIELDS = ["name", "phone", "email", "address", "hours"]`
   - Limits & line-break rules match `parseBrandV3`:
     - `brand.name`: single-line, max `2000` chars (`MAX_TEXT_LENGTH_V3`)
     - `brand.phone`: single-line, max `200` chars
     - `brand.email`: single-line, max `320` chars
     - `brand.address`: multiline (`\n` allowed), max `2000` chars
     - `brand.hours`: multiline (`\n` allowed), max `2000` chars
   - Unknown or prototype keys (e.g. `brand.__proto__`, `brand.toString`, `brand.linkedin`) resolve to `null`.
2. **DOM Markers for Global Contact & Identity**
   - Displayed `doc.brand.*` values in `V3Header`, `V3HeaderEditorial`, `V3Footer`, `V3FooterEditorial`, and `V3Contact` emit `data-v3-field="brand.<key>"`.
   - When `brand.name`, `brand.phone`, or `brand.email` renders inside `<V3Link>`, the `data-v3-field="brand.*"` attribute must sit on an inner leaf `<span>` inside `<V3Link>`, never on the `<a>` itself, and static labels/icons remain unmarked.
   - Multiline `brand.address` and `brand.hours` elements must preserve line breaks with `whitespace-pre-line`.
3. **Link & Cross-Page Sync**
   - Editing `brand.*` in Build mode commits through `applyGlobalText` -> `updateBrand(doc, patch)` as a single undoable history entry.
   - Changing `brand.phone` or `brand.email` updates matching `phone` / `email` `LinkTargetV3` values across navigation items, section buttons, scalar links, list item links, and `mobileActionBar.primaryTarget` via `syncMatchingPhoneLinks` / `syncMatchingEmailLinks`, while preserving intentional custom overrides and frozen published snapshots.
4. **Sidebar Connection & Accessibility**
   - Canvas pencil triggers and inline inputs for `brand.*` announce `"Edit business information — updates across website"`.
   - `V3BuildPanel` exposes reusable `BrandInputControl` controls shared with `V3PitchPanel`, auto-expanding and highlighting the matching field when a `brand.*` element is selected on canvas.

---

## 3. Token-Interpolated Text (`{{name}}`, `{{phone}}`, `{{email}}`, `{{address}}`, `{{hours}}`)

- Rendered text with brand tokens displays interpolated output (`Welcome to Acme`), while `section.data` retains the raw template (`Welcome to {{name}}`).
- `isEditableVisibleScalar` compares `element.textContent === target.value`; when interpolation changes the visible string, canvas inline editing intentionally declines to overwrite the `{{token}}` template.
- Clicking the element still selects the field in the left Build inspector (`SchemaContentFieldsEditor`), where the author edits the raw template string directly, and editing global business info updates all token outputs live.

---

## 4. Intentional Non-Inline / Fixed Chrome / Deferred Items

- **Sidebar-only / Interactive Elements**:
  - `<a>` / `<V3Link>` non-brand link labels (`core.hero/editorial-directory` `items[i].link`, `core.contact/studio-directory` `directionsLabel`, `core.services/visual-portfolio` `itemLinkLabel`, `core.footer/*` `quickLinks[i].label`).
  - Accordion `<button>` triggers (`core.faq/accordion` `items[i].question`) and form submit `<button>` (`core.contact/editorial-enquiry` `submitLabel`); clicking opens/selects in sidebar without fighting button behavior.
  - `{{token}}`-interpolated strings (`legal.standard` `reviewNote` fallback to `page.notice`, copyright/heading/body tokens).
  - Unrendered or design-suppressed fields (`core.services/cards` `items[i].icon`, hidden optional fields toggled off via options, collapsed FAQ answers until opened).
- **Multi-item Category Grouping Nuance**:
  - `industry.menu/categories` displays grouped category headers using `items[firstIdx].category`; editing that single item's `category` updates the first item cleanly in sidebar/canvas, which moves that item into its updated category group.
- **Deferred Outside E4.4 Scope**:
  - `doc.chrome.navigation` links & mega-menu chrome (`V3Header` / `V3HeaderEditorial` nav links) — deferred to navigation editing milestone (E5).
  - `doc.chrome.mobileActionBar` — rendered `< md` only; no dedicated editor control yet.
  - Social profile handle inline canvas editing (`linkedin`, `instagram`, `facebook`) — edited in Pitch & Build Business information sidebar controls (`BrandInputControl`).

---

## 5. E4.4 Component Audit Summary

| Component Type | Variant(s) | Marker & Editability Status | E4.4 Action |
|---|---|---|---|
| `core.header` | `navigation`, `minimal`, `editorial-centered`, `inset-frame` | `tagline` (`[data-v3-field]`), `cta` button slot, `brand.name` & `brand.phone` (`[data-v3-field="brand.*"]`); chrome nav deferred (E5) | Added `brand.name` & leaf `brand.phone` markers in `V3Header` & `V3HeaderEditorial` |
| `core.footer` | `simple`, `multi-column`, `monument-wordmark`, `editorial-signature` | `summary`, `copyright`, `quickLinks[i].label`, `brand.name`, `brand.email`, `brand.phone`, `brand.address`, `brand.hours` | Added `brand.*` markers + `whitespace-pre-line` on `brand.hours`; minimal footer renders `copyright` + chrome nav |
| `core.contact` | `studio-directory`, `editorial-enquiry`, `multi-office` | Scalar & list fields marked; `brand.address`, `brand.phone`, `brand.email`, `brand.hours` marked | Added `brand.*` markers across `studio-directory` & `editorial-enquiry`; moved `nameLabel`/`emailLabel`/`phoneLabel`/`messageLabel` `data-v3-field` onto leaf spans separate from `*` |
| `core.hero` | `split-photo`, `centered`, `immersive-dark`, `typographic-monument`, `editorial-mosaic`, `human-portrait`, `framed-cinematic`, `asymmetric-statement`, `editorial-directory` | All visible scalar, media, button-slot, and directory list markers verified | Fixed `framed-cinematic` `<figcaption data-v3-field="caption">` by removing inner `<span>` so inline canvas editing works |
| `core.about` | `editorial-split`, `narrative-lead`, `manifesto`, `editorial-index`, `editorial-process` | All visible scalar, media, button-slot, and process step markers verified | Verified intact (no gap) |
| `core.stats` | `editorial-band` | All visible scalar and `items[i].value`/`label`/`detail` markers verified | Verified intact (no gap) |
| `core.services` | `cards`, `numbered-list`, `editorial-index`, `visual-portfolio`, `service-detail-catalogue` | Text, media, and list markers verified (`cards` omits `item.icon` by design; `itemLinkLabel` inside link is sidebar-edited) | Verified intact |
| `core.team` | `cards`, `editorial-roster` | Portrait media, member text markers, and section headers verified | Verified intact (no gap) |
| `core.gallery` | `grid`, `masonry-feature` | Media, title, caption, metadata, and section headers verified | Verified intact (no gap) |
| `core.articles` | `editorial-grid` | Article media, category, date, title, excerpt, link, and headers verified | Verified intact (no gap) |
| `core.testimonials` | `signature-quote`, `editorial-voices` | Curly-quoted list quotes supported cleanly in `useInlineText.ts`; portrait media & author/role verified | Verified intact (no gap) |
| `core.cta` | `grand-statement`, `cinematic-invitation` | Headings, body, eyebrow, background media, and primary/secondary button slots verified | Verified intact (no gap) |
| `core.faq` | `accordion` | Open answers inline-editable; accordion question button & sidebar edit question/answer cleanly | Verified intact (no gap) |
| `core.legal` | `standard` | Notice-fallback handled (`reviewNote` vs `page.notice`), clauses array and contact note verified | Verified intact (no gap) |
| `industry.menu` | `categories` | Menu items (`name`, `price`, `description`, `dietary`, `category`), `media`, notes verified | Verified intact; category rename nuance documented above |
