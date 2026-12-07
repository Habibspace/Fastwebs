# FASTWEBS SPECIFICATION & ARCHITECTURE REFERENCE

> **Version:** 1.0.1  
> **Repository Root:** `D:\Shabib\insights\Fastwebs`  
> **Status:** Active Reference Manual  
> **Audience:** Core Developers & AI Coding Agents

---

## Table of Contents
1. [Product Vision & Philosophy](#1-product-vision--philosophy)
2. [Technology Stack & Dependencies](#2-technology-stack--dependencies)
3. [System Architecture: Separation of Concerns](#3-system-architecture-separation-of-concerns)
4. [Directory & File Map](#4-directory--file-map)
5. [The Website Document & Schema System](#5-the-website-document--schema-system)
6. [Website Engine Core](#6-website-engine-core)
7. [Editor Architecture](#7-editor-architecture)
8. [Sharing, Preview & Persistence System](#8-sharing-preview--persistence-system)
9. [Registered Industry Templates](#9-registered-industry-templates)
10. [Design & Template Implementation Workflow](#10-design--template-implementation-workflow)
11. [Architectural Rules & Engineering Principles](#11-architectural-rules--engineering-principles)
12. [Current Status & Strategic Roadmap](#12-current-status--strategic-roadmap)
13. [Development, Validation & Testing Conventions](#13-development-validation--testing-conventions)

---

## 1. Product Vision & Philosophy

### 1.1 What Fastwebs Is
**Fastwebs** is a high-conviction, sector-specific website builder SaaS designed specifically for **freelancers and independent agencies** who create professional websites for local business clients.

Instead of facing an intimidating blank canvas or generic AI prompts that hallucinate unpredictable markup, a freelancer using Fastwebs:
1. Selects a curated, industry-specific website template (e.g., healthcare clinic, boutique law firm, high-end restaurant, interior architecture studio).
2. Personalizes the business identity (brand name, phone, email, address, logo, signature offerings).
3. Customizes the structure, sections, typography, palette, and copy via structured, constraint-guided controls.
4. Shares an interactive, zero-setup, hosted preview link with their client to secure feedback and sign-off.
5. Deploys the completed site for the client (publishing infrastructure planned).

### 1.2 Core Product Principles
* **NOT an AI Generator:** No generative chatbots, no unpredictable LLM hallucinated DOM trees, and no messy visual code generation. Fastwebs sites are deterministic, curated documents.
* **NOT a Blank-Canvas Builder:** Fastwebs does not allow free-form absolute dragging or arbitrary raw HTML/CSS injection that produces broken mobile breakpoints. Every layout adheres to design system tokens.
* **Curated, Structured Industry Templates:** Every industry possesses authentic content structures, appropriate legal/trust elements, domain-accurate typography, and curated palettes.
* **Distinctive Visual Identities:** A dental practice must look like a calm, clinical healthcare environment; a restaurant must feel warm and evocative; a law firm must project authority and gravitas; an architectural practice must feel editorial and minimalist. Templates never share a generic cookie-cutter shell.
* **Zero Decision Fatigue:** Freelancers deliver client demos in minutes by starting with realistic, professional copy and curated photography rather than dummy `lorem ipsum` blocks.
* **Design Protection:** Freelancers can deeply personalize copy, imagery, sections, and brand schemes without breaking responsive layouts or accessibility contrast standards.

---

## 2. Technology Stack & Dependencies

| Layer | Technology | Details / Version |
|---|---|---|
| **Runtime Framework** | React 19 | `react ^19.3.1`, `react-dom ^19.3.1` (Strict Mode enabled) |
| **Routing** | React Router 7 | `react-router-dom ^7.18.5` (HTML5 browser history) |
| **Build & Dev Tooling** | Vite 8 + TypeScript 7 | `vite ^8.3.6`, `typescript ~7.0.2` (`@vitejs/plugin-react ^6.1.2`) |
| **CSS Architecture** | Tailwind CSS v4 | `@tailwindcss/vite ^4.3.5`, `tailwindcss ^4.3.5` with CSS theme variables |
| **UI Primitives & Icons** | Subframe Core & Theme | `@subframe/core ^1.155.0`, Feather icon suite, custom design tokens in `src/ui/theme.css` |
| **Code Quality** | Oxlint | `oxlint ^1.90.0` fast Rust-based static linter |
| **Testing Harness** | Node.js Test Runner | Custom compiler/runner `tests/run-engine-tests.mjs` executing `node:test` + `node:assert/strict` |

### Actual Role of Subframe in Fastwebs
Subframe is utilized strictly for the **Platform UI** chrome (buttons, modals, dialogs, drawers, form inputs, dashboard cards, navigation bars) located in `src/ui/`.  
**Critical Boundary:** Subframe components and styling tokens **must never leak into client websites**. Client websites are rendered exclusively by the shared Website Engine using template-specific CSS variables and Tailwind engine styles.

---

## 3. System Architecture: Separation of Concerns

Fastwebs is organized around **three distinct, non-overlapping architectural responsibilities**:

```
┌────────────────────────────────────────────────────────────────────────┐
│                              FASTWEBS                                  │
├───────────────────┬───────────────────────────────┬────────────────────┤
│   PLATFORM UI     │    SHARED WEBSITE ENGINE      │ TEMPLATE INSTANCES │
│ (Freelancer App)  │   (Headless Core & Rules)     │ (Industry Content) │
├───────────────────┼───────────────────────────────┼────────────────────┤
│ • Landing Page    │ • Universal Document Schema   │ • Smith Dental     │
│ • Dashboard       │ • Section & Variant Registry  │ • Marigold & Oak   │
│ • Editor Chrome   │ • Multi-Page Layout Engine    │ • Hale & Mercer    │
│ • Preview Framing │ • Universal Responsive Render │ • Forma Studio     │
│ • Share Dialogs   │ • WCAG AA Contrast Math       │ • Industry Palettes│
│ • Subframe Atoms  │ • LocalStorage Autosave Engine│ • Domain Copy      │
│ • Project Library │ • LZ Hash Snapshot Sharing    │ • Editorial Assets │
└───────────────────┴───────────────────────────────┴────────────────────┘
```

1. **Platform UI (`src/pages/`, `src/ui/`, `src/LandingPage.tsx`):**
   The application shell used by the freelancer. Handles account-free freelancer workflows, dashboard site management, template browsing, editor sidebars, pitch inputs, and modal dialogs. Built using Subframe UI components.
2. **Shared Website Engine (`src/site/`):**
   A standalone, headless website runtime completely independent of the platform shell. Governs document schemas, section definitions, field validation, undo/redo state trees, responsive mobile/desktop rendering, theme contrast math, and snapshot compression. It contains **no hardcoded template conditions or template-specific copy**.
3. **Template Implementations (`src/templates/`):**
   Independent, modular industry blueprints providing starter copy, section blueprints, variant defaults, photography collections, palette mappings, and font pairings. They consume the Website Engine's contracts without altering its generic infrastructure.

---

## 4. Directory & File Map

Verified repository layout:

```
D:\Shabib\insights\Fastwebs\
├── index.html                   # HTML entry point (font preconnects & root div)
├── vite.config.ts               # Vite bundler config with '@' alias to './src'
├── tsconfig.json                # Project TypeScript configuration
├── package.json                 # Dependency manifests & lifecycle scripts
├── vercel.json                  # SPA edge routing rewrite rules
├── .gitignore                   # Git exclusion boundaries including secrets
├── .gitattributes               # Cross-platform LF line ending normalization
├── AGENT_HANDOVER.md            # Legacy phase handover documentation
│
├── src/
│   ├── main.tsx                 # App bootstrap; imports src/templates/ to self-register
│   ├── App.tsx                  # Top-level React Router 7 route definitions
│   ├── LandingPage.tsx          # Public SaaS marketing landing page
│   ├── index.css                # Global Tailwind v4 styles, fonts & palette scopes
│   │
│   ├── pages/                   # Platform UI pages
│   │   ├── DashboardPage.tsx    # Freelancer dashboard (website list, duplicate, edit)
│   │   ├── EditorPage.tsx       # Dual-mode website customization studio
│   │   ├── TemplateViewerPage.tsx # Template catalog live preview shell
│   │   ├── WebsiteEntryPages.tsx# /websites/new and /editor router redirects
│   │   ├── WebsitePreviewPage.tsx # Fullscreen preview of stored websites
│   │   ├── PublicPreviewPage.tsx  # Concept preview (/preview/:templateId)
│   │   ├── DraftPreviewPage.tsx # URL hash snapshot viewer (/draft#...)
│   │   ├── PublishDemoPage.tsx  # Staged client publishing workflow demo
│   │   ├── SignInPage.tsx       # Placeholder auth entry for future accounts
│   │   ├── ShareConceptDialog.tsx # Share modal for concept templates
│   │   ├── ShareDraftDialog.tsx # Share modal for edited client drafts
│   │   └── SharePreviewBody.tsx # Shared link generation & QR preview UI
│   │
│   ├── site/                    # Headless Website Engine
│   │   ├── types.ts             # Core interfaces: SiteDocument, SiteSection, SitePage
│   │   ├── defaults.ts          # Default document builders and template ID validation
│   │   ├── document.ts          # Immutable operations: add, delete, reorder, variants
│   │   ├── registry.ts          # Section type definitions, variants, and field schemas
│   │   ├── render.tsx           # Universal desktop/tablet site renderer
│   │   ├── render.mobile.tsx    # Mobile-optimized viewport overrides
│   │   ├── layoutSections.tsx   # Multi-page layout section definitions
│   │   ├── headerLinks.ts       # Navigation link resolution & page routing
│   │   ├── brandtheme.ts        # Contrast math (WCAG 2.1 AA), palette overrides
│   │   ├── visitorTheme.ts      # Visitor light/dark mode preference overrides
│   │   ├── snapshot.ts          # LZ-based URL hash serialization for zero-backend sharing
│   │   ├── template.ts          # SiteTemplate contracts & registration mechanics
│   │   ├── editor/              # Editor state & sidebar controllers
│   │   │   ├── PitchPanel.tsx   # Pitch Mode business identity editor
│   │   │   ├── BuildPanel.tsx   # Build Mode section manager & visual stylist
│   │   │   ├── PagePanel.tsx    # Multi-page addition, deletion, and ordering
│   │   │   ├── BrandControls.tsx# Theme palette & color picker controls
│   │   │   ├── ButtonControls.tsx # Reusable button configuration panel
│   │   │   ├── websiteStorage.ts# LocalStorage persistence & validation
│   │   │   └── history.ts       # Undo/redo stack management
│   │   └── preview/             # Framing protocols & preview communication
│   │       ├── protocol.ts      # PostMessage iframe messaging protocol
│   │       ├── SiteFramePage.tsx# Standalone 1280px desktop iframe host
│   │       └── SitePreviewFrame.tsx # Scaled editor canvas iframe container
│   │
│   ├── templates/               # Curated Industry Templates
│   │   ├── index.ts             # Self-registering manifest of all templates
│   │   ├── smithdental/         # Healthcare: Dental clinic template
│   │   ├── restaurant/          # Hospitality: Marigold & Oak restaurant
│   │   ├── legal/               # Professional: Hale & Mercer law firm
│   │   └── forma/               # Architecture: Forma interior architecture
│   │
│   └── ui/                      # Subframe Platform Components (Editor/Dashboard only)
│       ├── theme.css            # Platform theme variables
│       └── components/          # Exported Subframe atoms, buttons, cards, dialogs
│
└── tests/                       # Automated Testing Suite
    ├── run-engine-tests.mjs     # Standalone Node test runner and TS compiler
    └── engine/                  # Contract and unit tests
        ├── engine.test.cjs      # Core registry & schema contracts
        ├── build.test.cjs       # Build Mode section manipulation tests
        ├── buttons.test.cjs     # Action button configuration tests
        ├── legal.test.cjs       # Legal template specific contracts
        ├── forma.test.cjs       # Forma template specific contracts
        ├── restaurant.test.cjs  # Restaurant template specific contracts
        ├── layout-pages.test.cjs# Multi-page routing & layout tests
        ├── pages.test.cjs       # Page addition & lifecycle contracts
        ├── persistence.test.cjs # Storage, autosave, and recovery tests
        ├── personalize.test.cjs # Business token interpolation tests
        ├── snapshot.test.cjs    # URL hash snapshot compression tests
        ├── visitorTheme.test.cjs# Visitor theme preference isolation tests
        └── websiteLibrary.test.cjs # Dashboard website management tests
```

---

## 5. The Website Document & Schema System

Every client website in Fastwebs is defined by a single, serializable, schema-validated TypeScript object: `SiteDocument` (`src/site/types.ts`).

```typescript
export interface SiteDocument {
  id: string;                     // Unique website UUID (e.g., 'site_a1b2c3...')
  templateId: TemplateId;         // 'smithdental' | 'restaurant' | 'legal' | 'forma'
  name: string;                   // Display name of website project
  brand: Brand;                   // Business identity: name, phone, email, address
  sections: SiteSection[];        // Primary homepage section sequence
  pages?: SitePage[];             // Multi-page sub-page definitions
  activePageId?: string;          // Current view in multi-page sites
  brandTheme?: WebsiteBrandTheme; // Global palette preset & custom overrides
  visitorTheme?: VisitorTheme;   // Default visitor tone ('light' | 'dark')
  headingFont?: HeadingFontChoice;// Typography face override
  startingPoint?: StartingPoint;  // Change tracking metadata against template base
}
```

### 5.1 Section Topology
Every section inside `document.sections` implements:
```typescript
export interface SiteSection {
  id: string;                     // Unique section instance ID ('sec_...')
  type: SectionType;              // 'header' | 'hero' | 'services' | 'about' | etc.
  variant: string;                // Specific structural layout choice
  props: Record<string, string>;  // Key-value text, image, and link content
  style?: SectionStyle;           // Tone ('default' | 'soft' | 'muted') & spacing
}
```

### 5.2 Dynamic Token Interpolation
Generic text fields inside section props can contain dynamic business tokens:
* `{{name}}` ➔ Client business name
* `{{phone}}` ➔ Primary contact phone number
* `{{email}}` ➔ Primary business email address

Tokens are automatically evaluated at render time via `resolveTokens(text, brand)` (`src/site/document.ts`).

---

## 6. Website Engine Core

### 6.1 Section Registry (`src/site/registry.ts`)
The engine is strictly data-driven. The registry declares:
* Allowed section types: `header`, `hero`, `stats`, `services`, `about`, `team`, `testimonials`, `cta`, `location`, `footer`, `menu`, `gallery`, `contact`, `text`.
* Available variants per type (e.g., `hero` variants: `split-image`, `full-bleed`, `centered-minimal`).
* Field descriptors defining editable labels, inputs, image pickers, and icons.
* Rigid constraints: `header` and `footer` are fixed boundary sections that cannot be deleted or reordered outside document bounds.

### 6.2 Universal Renderer (`src/site/render.tsx`)
* Maps sections to semantic HTML5 structures.
* Injects template-specific CSS classes and styling tokens (`--brand-primary`, `--brand-accent`, `--brand-page`, `--brand-text`).
* Enforces responsive behavior: desktop (1280px container), tablet adaptation, and specialized mobile layouts via `src/site/render.mobile.tsx`.

### 6.3 Theme & Contrast Math (`src/site/brandtheme.ts`)
Fastwebs provides a mathematical color guarantee:
* Evaluates all text and background pairings using WCAG 2.1 AA luminance algorithms (`(L1 + 0.05) / (L2 + 0.05)`).
* Normal text requires $\ge 4.5:1$; large headers require $\ge 3.0:1$.
* Re-maps semantic tokens across `.theme-light` and `.theme-dark` tone scopes.

---

## 7. Editor Architecture

The editor (`src/pages/EditorPage.tsx`) provides freelancers with two distinct, complementary workflows operating on the exact same underlying `SiteDocument`:

```
┌────────────────────────────────────────────────────────────────────────┐
│                        FASTWEBS EDITOR STUDIO                          │
├──────────────────────────────────┬─────────────────────────────────────┤
│         PITCH MODE               │           BUILD MODE                │
│    (Rapid Personalization)       │      (Structural Control)           │
├──────────────────────────────────┼─────────────────────────────────────┤
│ • Client Business Name           │ • Add / Remove Section Instances    │
│ • Contact Phone & Email          │ • Reorder Sections (Drag / Shift)   │
│ • Address & Hours                │ • Switch Section Variants           │
│ • Hero Headline & Subtitle       │ • Deep Field-by-Field Copy Editing  │
│ • Primary Call-to-Action Link    │ • Tone Scopes (Default/Soft/Muted)  │
│ • Signature Services             │ • Theme Presets & Custom Overrides  │
│ • Quick Photo Replacements       │ • Sub-Page Management (PagePanel)   │
├──────────────────────────────────┴─────────────────────────────────────┤
│ • Full Undo / Redo History Stack (src/site/editor/history.ts)          │
│ • Debounced LocalStorage Autosave (src/site/editor/websiteStorage.ts)  │
│ • Live Iframe Preview Frame (Desktop / Tablet / Mobile Viewports)      │
└────────────────────────────────────────────────────────────────────────┘
```

### 7.1 Multi-Page Architecture (`src/site/editor/PagePanel.tsx`)
* Allows creating secondary sub-pages (e.g., About Us, Practice Areas, Menu Details, Contact).
* Header navigation links automatically resolve to corresponding page IDs via `src/site/headerLinks.ts`.
* Pages reuse header and footer chrome while hosting independent section arrays.

### 7.2 Editor Compatibility Requirement for New Templates
A template cannot be considered complete until it is verified across both modes:
* **Pitch Mode Compatibility:** All primary business identity bindings (`name`, `phone`, `email`, hero pitch, primary action) must wire cleanly to the Pitch panel controls.
* **Build Mode Compatibility:** Sections must support reordering, duplicate/delete operations, variant switching, and appearance tone scopes without visual degradation or broken state trees.

---

## 8. Sharing, Preview & Persistence System

### 8.1 Zero-Backend Snapshot Sharing (`src/site/snapshot.ts`)
Fastwebs enables freelancers to share functional client drafts **without requiring backend database accounts**:
1. The full `SiteDocument` is serialized to JSON.
2. The payload is compressed using custom LZ compression.
3. The compressed payload is appended to a share URL hash: `/draft#<compressed_data>`.
4. When opened by a client, the application decodes, parses, and validates the document client-side.
5. Built-in zip-bomb protection, byte-length limits, and schema sanitizers ensure safe execution.

### 8.2 Iframe Preview Isolation (`src/site/preview/`)
To guarantee that platform CSS does not pollute client templates:
* The preview is rendered inside an isolated `<iframe>` (`SiteFramePage.tsx`).
* The iframe simulates a calibrated 1280px desktop viewport scaled via CSS transforms to fit the freelancer's monitor.
* Parent and child communicate asynchronously over standard `window.postMessage` protocols (`protocol.ts`) for real-time live typing updates and viewport height synchronization.

### 8.3 Persistence Engine (`src/site/editor/websiteStorage.ts`)
* Websites are saved under isolated localStorage keys: `fastwebs.website.v1.<websiteId>`.
* Changes trigger debounced writes with an autosave status indicator (Unsaved / Saving / Saved).
* Accidental browser closure flushes pending queues via `window.addEventListener('beforeunload')`.
* Malformed storage entries are safely salvaged or quarantined without crashing the app.

### 8.4 Future Branded Preview & Published URL Convention
When hosted snapshots and wildcard subdomain publishing are introduced, all live client links will follow the approved production subdomain structure:

* **Client preview:** `https://{business-slug}.fastwebs.in/preview`
* **Published website:** `https://{business-slug}.fastwebs.in`

#### Business Slug Rule
* `{business-slug}` **must always derive from the customized website's business name** (`doc.brand.name`), never from the source template ID or blueprint name (normalized via `brandSlug` in `src/site/share.ts`).

#### Architectural Separation
Until hosting and subdomain routing are connected, sharing continues to use the temporary client-side snapshot mechanism (`/draft#<compressed_data>`). Three responsibilities remain strictly independent so hosted snapshots and branded subdomains can be introduced without touching templates or editor controls:
1. **Snapshot generation (`src/site/snapshot.ts`):** Serializes, compresses, and validates frozen website payloads independently of hostnames or routes.
2. **URL generation (`src/site/share.ts`):** Owns slug derivation and shareable URL assembly (`previewUrl`, `draftUrl`, and future `fastwebs.in` subdomain targets).
3. **Website rendering (`src/site/SiteView.tsx`, `src/site/render.tsx`, `src/site/v3/V3WebsiteRenderer.tsx`):** Renders purely from a validated document (`SiteDocument` / `WebsiteDocumentV3`) without coupling to URL format or storage origin.

---

## 9. Registered Industry Templates

Fastwebs currently features 4 implemented and registered industry templates in `src/templates/index.ts`.  
*(Note: Registration and passing unit tests confirm schema and structural compliance, but full production readiness requires continuous browser testing, responsive layout auditing, and editor interaction reviews).*

```
┌─────────────────┬──────────────┬──────────────────┬─────────────────────────────┐
│ Template ID     │ Industry     │ Identity Name    │ Visual Language             │
├─────────────────┼──────────────┼──────────────────┼─────────────────────────────┤
│ smithdental     │ Healthcare   │ Smith Dental     │ Clean, clinical, teal/navy  │
│ restaurant      │ Hospitality  │ Marigold & Oak   │ Warm, editorial, terracotta │
│ legal           │ Professional │ Hale & Mercer    │ Authoritative, navy/bronze  │
│ forma           │ Architecture │ Forma Studio     │ Minimalist, sand/charcoal   │
└─────────────────┴──────────────┴──────────────────┴─────────────────────────────┘
```

### 9.1 Smith Dental (`smithdental`) — Healthcare
* **Target:** Dental clinics, medical practices, health specialists.
* **Aesthetics:** Trustworthy, sterile, high-clarity typography; soothing blues and teals.
* **Key Sections:** Emergency care alert banner, provider credentials, service cards with insurance badges, patient review grid, clinic hours & interactive booking form.

### 9.2 Marigold & Oak (`restaurant`) — Hospitality
* **Target:** Fine dining restaurants, bistros, artisan cafes.
* **Aesthetics:** Evocative editorial photography, serif headlines, dark ambient or warm cream tones.
* **Key Sections:** Full-bleed photo hero, multi-category menu cards (Appetizers, Mains, Desserts with prices), signature dish showcases, reservation booking CTA, map/hours info.

### 9.3 Hale & Mercer (`legal`) — Professional Legal
* **Target:** Law firms, corporate counsel, independent attorneys.
* **Aesthetics:** Conservative, authoritative, high-contrast serif typography (`Playfair Display`), bronze accents.
* **Key Sections:** Practice area overviews, attorney partner biographies, case methodology, consultation request intake, legal disclaimer compliance.

### 9.4 Forma (`forma`) — Architecture & Interior Design
* **Target:** Architectural studios, interior designers, landscape architects.
* **Aesthetics:** Editorial, minimalist, spacious typography (`Jost`), architectural imagery, refined neutral tones.
* **Key Sections:** Project portfolio mosaic, design philosophy narrative, studio leadership, multi-page project detail routing, client project consultation CTA.

---

## 10. Design & Template Implementation Workflow

Fastwebs utilizes a disciplined visual-to-code pipeline combining visual design tools with strict code contracts:

```
┌────────────────────────────────────────────────────────────────────────┐
│                        TEMPLATE CREATION PIPELINE                      │
├────────────────────────────────────────────────────────────────────────┤
│ 1. VISUAL DESIGN (Google Stitch)                                       │
│    • Design complete desktop (1280px) and mobile views                 │
│    • Establish authentic typography, curated palettes, and spacing     │
│    • Review against "Sleek & Professional" aesthetic benchmark          │
├────────────────────────────────────────────────────────────────────────┤
│ 2. BLUEPRINT DEFINITION                                                │
│    • Author src/templates/<id>/content.ts (default copy & photos)       │
│    • Author src/templates/<id>/variants.ts (optional custom variants)  │
│    • Export SiteTemplate manifest in src/templates/<id>/index.ts       │
├────────────────────────────────────────────────────────────────────────┤
│ 3. ENGINE REGISTRATION                                                 │
│    • Register template in src/templates/index.ts                       │
│    • Declare palette scope classes in src/index.css                    │
├────────────────────────────────────────────────────────────────────────┤
│ 4. AUTOMATED VALIDATION                                                │
│    • Add contract test: tests/engine/<id>.test.cjs                     │
│    • Run test suite: node tests/run-engine-tests.mjs                   │
│    • Verify: npm run build                                             │
├────────────────────────────────────────────────────────────────────────┤
│ 5. VISUAL & INTERACTIVE INSPECTION                                     │
│    • Inspect in browser: /templates/<id>                               │
│    • Validate Pitch Mode personalizations & Build Mode reordering      │
│    • Verify responsive layouts across desktop, tablet, and mobile      │
└────────────────────────────────────────────────────────────────────────┘
```

### 10.1 Design-Fidelity Principles for Stitch Implementations
When converting an approved Google Stitch design into Fastwebs:
* **Preserve Visual Fidelity:** Stitch designs must retain their intended layout, visual hierarchy, typography, imagery, and responsive behavior during implementation. Never compromise an approved visual identity merely to simplify engineering.
* **Avoid Unnatural Forcing:** Do not force distinctive or specialized industry designs into unsuitable generic Engine sections.
* **Extend Reusable Engine Capabilities:** When a novel design requirement represents a reusable layout pattern across sectors, extend the shared Engine's section registry cleanly.
* **Evaluate Template-Specific Solutions When Appropriate:** If a design requirement is intensely specific to an industry domain, implement dedicated template layouts while strictly preserving compatibility with Fastwebs' document and renderer architecture.

### 10.2 Visual Benchmark: "Sleek & Professional"
* High-contrast, legible typography with deliberate hierarchy.
* Generous, intentional negative space (avoiding cramped layouts).
* Authentic, sector-appropriate imagery (no generic clip-art).
* Smooth, subtle micro-interactions; **zero intrusive 3D or heavy particle canvases** that distract from content.

---

## 11. Architectural Rules & Engineering Principles

1. **The Shared Engine is Sovereign:**  
   Never fork or duplicate the engine. Templates supply *data, content, palettes, and section configurations*. The engine handles *rendering, editing, persistence, and state*.
2. **No Per-Template Hardcoding in Shared Code:**  
   `src/site/` must never contain hardcoded switches on `templateId` (e.g., `if (doc.templateId === 'smithdental')`). All behavior must be derived from registry declarations and document properties. (Enforced by automated tests).
3. **Strict Platform vs. Client Isolation:**  
   Subframe CSS and components (`src/ui/`) belong exclusively to the editor and dashboard chrome. Client templates rely entirely on engine tokens and standard Tailwind classes.
4. **WCAG 2.1 AA Contrast Strictness:**  
   Any user-selected theme or preset must pass minimum contrast ratios for readable text. The engine rejects failing color combinations.
5. **Preserve Immutability in Document Operations:**  
   Functions in `src/site/document.ts` (`addSection`, `removeSection`, `reorderSections`) must return fresh object copies and never mutate the existing state directly.
6. **No Breaking Storage Migrations:**  
   Stored client drafts must remain readable across versions. Changes to `SiteDocument` must include fallback parsers in `src/site/salvage.ts`.

---

## 12. Current Status & Strategic Roadmap

### 12.1 Currently Implemented (Active & Deployed)
- [x] Core headless Website Engine (`src/site/`).
- [x] 4 implemented and registered industry templates (`smithdental`, `restaurant`, `legal`, `forma`).
- [x] Pitch Mode rapid personalizer.
- [x] Build Mode visual section composer.
- [x] Multi-page document support (`PagePanel.tsx`).
- [x] Button system with configurable action targets.
- [x] Theme system with WCAG contrast validation and light/dark modes.
- [x] Zero-backend URL hash draft snapshot sharing (`/draft#...`).
- [x] Isolated iframe preview host (`/site-frame/:id`).
- [x] Freelancer dashboard with site duplication, rename, and local library.
- [x] Production deployment live on Vercel with SPA edge rewrites configured (`vercel.json`).

### 12.2 In Progress / Staged
- [ ] Refined tablet breakpoint previews inside the editor toolbar.
- [ ] Pitch Mode and Build Mode interactive audit for recently added templates.

### 12.3 Strategic Roadmap (Future Work)
1. **Additional Industry Templates:** Expand to Fitness/Gym, Real Estate, Construction/Trades, and Creative Portfolio.
2. **Client Publishing & Hosting Infrastructure:** Custom domain mapping and static site generation export.
3. **Authentication & Cloud Synchronization:** Optional Supabase/PostgreSQL persistence for cross-device freelancer accounts.
4. **Form Submission Routing:** Connecting contact forms to webhook / email notification dispatchers.

---

## 13. Development, Validation & Testing Conventions

### 13.1 Development Lifecycle Commands

```bash
# Start local Vite development server
npm run dev

# Execute full TypeScript typecheck and Vite production build
npm run build

# Run fast AST linting across the codebase
npm run lint

# Run the automated engine test suite via custom runner
node tests/run-engine-tests.mjs

# Preview the production build locally
npm run preview
```

### 13.2 Testing Conventions
* Automated engine tests reside in `tests/engine/` using CommonJS syntax (`.cjs`).
* Tests are executed via `node tests/run-engine-tests.mjs`, which compiles TypeScript modules in memory before running `node:test`.
* In prior milestone verification, **291 of 291 automated tests passed**. Any new code modifications must be independently re-verified using `node tests/run-engine-tests.mjs`.
* Every new template must include an automated contract test verifying:
  - Correct registration in the engine manifest.
  - All token placeholders (`{{name}}`, `{{phone}}`, `{{email}}`) resolve.
  - All section types and variants are registered.
  - Both light and dark theme variations pass color contrast requirements.

### 13.3 Git Safety & Version Control Practices
* Never commit environment files (`.env`, `.env.*` are excluded in `.gitignore`).
* Keep `.env.example` committed as a documentation reference.
* Maintain clean normalized LF line endings via `.gitattributes`.
* Verify `npm run build` and `node tests/run-engine-tests.mjs` pass before pushing commits to remote branches.
