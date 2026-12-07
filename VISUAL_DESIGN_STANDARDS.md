# Fastwebs Visual Design Standards & Asset Conventions

Internal standards for Fastwebs v3 section components, industry blueprints, and Section Studio verification.

---

## 1. Layout, Grid & Whitespace

- **Scoped Design Tokens**: Every v3 component renders exclusively from `--v3-*` CSS custom properties (`--v3-bg`, `--v3-surface`, `--v3-surface-muted`, `--v3-border`, `--v3-border-strong`, `--v3-text`, `--v3-text-muted`, `--v3-primary`, `--v3-on-primary`, `--v3-accent`, `--v3-on-accent`, `--v3-font-display`, `--v3-font-body`, `--v3-content-max`, `--v3-section-py`). Never hardcode Tailwind slate/zinc/neutral defaults inside client-facing sections.
- **Content Measure & Gutters**: Top-level containers align to `max-w-[var(--v3-content-max)]` (`80rem`) with responsive horizontal padding `px-5 sm:px-8 lg:px-12`.
- **Vertical Rhythm**: Section padding defaults to `var(--v3-section-py)` and responds cleanly to `SectionStyle.spacing` (`default`, `roomy`, `spacious`) without colliding with sticky/overlay headers or mobile action bars.
- **Surface Cadence**: Use subtle `1px` architectural hairlines (`border-[var(--v3-border)]`) and alternating `SectionStyle.tone` (`default`, `soft`, `muted`, `contrast`) rather than heavy drop shadows or rounded card boxes.

## 2. Typography Hierarchy & On-Demand Font Loading

- **Display vs Body Separation**: Headings apply `fontFamily: "var(--v3-font-display)"` with `text-wrap: balance`, tight negative tracking (`-0.015em` to `-0.025em`), and fluid `clamp()` scaling; body copy inherits `var(--v3-font-body)` with `1.65–1.7` line-height and `38ch–64ch` reading width.
- **Tabular Numerals**: Section indices, metrics, schedules, and studio counters use `tabular-nums`.
- **Strict On-Demand Loading**: `V3WebsiteRenderer` resolves only the active design's `displayFontId` and `bodyFontId` via `resolveV3GoogleFontsHref(doc.design)` and injects/updates a single `<link data-v3-active-fonts="true">` stylesheet. Never load the entire font catalogue globally.

### Centralized Font & License Audit (`src/site/v3/typography.ts`)

| Pairing / Family | Fonts | License | Status | Notes |
| --- | --- | --- | --- | --- |
| **Quiet Luxury** (`quiet-luxury`) | Instrument Serif + Instrument Sans | SIL OFL 1.1 | Active (Google Fonts) | Loaded on demand |
| **Modern Editorial** (`modern-editorial`) | Newsreader + Manrope | SIL OFL 1.1 | Active (Google Fonts) | Loaded on demand |
| **Timeless Elegance** (`timeless-elegance`) | Cormorant Garamond + DM Sans | SIL OFL 1.1 | Active (Google Fonts) | Loaded on demand |
| **Warm Artisan** (`warm-artisan`) | Fraunces + DM Sans | SIL OFL 1.1 | Active (Google Fonts) | Loaded on demand |
| **Modern Professional** (`modern-professional`) | Manrope + Manrope | SIL OFL 1.1 | Active (Google Fonts) | Loaded on demand |
| **Fashion Editorial** (`fashion-editorial`) | Bodoni Moda + DM Sans | SIL OFL 1.1 | Active (Google Fonts) | Loaded on demand |
| **Monograph Serif** (`monograph-serif`) | Playfair Display + Jost | SIL OFL 1.1 | Active (Starter / Preloaded) | Preserved 2A default |
| **Swiss Grotesk** (`swiss-grotesk`) | Space Grotesk + DM Sans | SIL OFL 1.1 | Active (Google Fonts) | Loaded on demand (Milestone 3A Monument) |
| **Avant Editorial** (`avant-editorial`) | Syne + Instrument Sans | SIL OFL 1.1 | Active (Google Fonts) | Loaded on demand (Milestone 3A Avant) |
| **Editorial Sans** (`editorial-sans`) | Clash Display + General Sans | ITF FFL (existing local) | Active (Legacy compatibility) | Pre-existing `/public/fonts` assets |
| **Atelier Geometric** (`atelier-sans`) | Clash Display + Jost | ITF FFL + SIL OFL 1.1 | Active (Legacy compatibility) | Preserved 2A pairing |
| Deferred Fontshare Candidates | Satoshi, Cabinet Grotesk, Switzer, Gambetta | ITF Free Font License | Deferred | Prohibited from redistributing/repackaging raw font files across template packages |

## 3. Imagery, Media & Asset Conventions

- **Structured Media & Focal Points**: Every photograph renders via `V3Media`, honoring `focalPoint` (`object-position`), `alt` text, and explicit aspect ratios (`aspect-[4/3]`, `aspect-[5/6]`, `aspect-[16/11]`, `aspect-[3/4]`, `aspect-[21/10]`) to avoid layout shift.
- **Legibility Over Photography**: Immersive full-bleed canvases (`core.hero/immersive`) require directional contrast scrims (`from-black/82 via-black/48 to-black/32` or `bg-black/55` centered) and `onInverse: true` button slots.
- **Safe Media Destinations**: Unsafe URL schemes (`javascript:`, `data:`, `vbscript:`) are rejected at validation and stripped cleanly at render time (`resolveV3MediaUrl`).
- **Asset Storage & Provenance**:
  - Demo blueprint assets (`Alder Architecture`): `public/v3-demo/atelier-split.jpg`, `public/v3-demo/atelier-immersive.jpg`.
  - Milestone 3A Hero Collection assets (`public/v3-assets/heroes/`, AI-generated original architectural/editorial photography via workspace `generate_image`, commercial-safe owned app assets with zero third-party licensing restrictions):
    - `monument-architecture.jpg` — Cantilevered raw concrete architectural pavilion (16:9, `typographic-monument`)
    - `muse-interior-tall.jpg` — Warm minimalist limewash living salon (3:4, `editorial-mosaic` primary)
    - `muse-material-detail.jpg` — Ceramic vessel & brushed brass lamp on limestone (4:3, `editorial-mosaic` secondary)
    - `persona-clinician.jpg` — Calm daylight clinic practitioner portrait (3:4, `human-portrait`)
    - `canvas-hospitality.jpg` — Coastal limestone colonnade and reflecting pool at dusk (16:9, `framed-cinematic`)
    - `avant-sculpture.jpg` — Sculptural travertine block and brushed bronze arch (3:4, `asymmetric-statement`)
  - Milestone 3B Editorial Section assets (`public/v3-assets/sections/`, AI-generated original architectural/editorial photography via workspace `generate_image`, commercial-safe owned app assets):
    - `about-narrative-courtyard.jpg` — Sunlit limestone courtyard archway & white oak bench (3:4, `core.about/editorial-narrative`)
    - `portfolio-service-spatial.jpg` — Basswood scale model, travertine & patinated bronze material samples (3:4, `core.services/visual-portfolio`)
    - `portfolio-service-interiors.jpg` — Minimalist limewash & white oak bespoke dining gallery (3:4, `core.services/visual-portfolio`)
    - `portfolio-service-objects.jpg` — Custom patinated brass sconce on honed travertine & walnut (3:4, `core.services/visual-portfolio`)
  - Milestone 3C Complete Website Essentials assets (`public/v3-assets/sections/`, AI-generated original architectural/editorial photography via workspace `generate_image`, commercial-safe owned app assets):
    - `gallery-villa-pool.jpg` — Honed travertine architectural pavilion beside still reflecting pool & olive tree (4:3, `core.gallery/curated-mosaic`, `core.gallery/project-journal`)
    - `gallery-timber-library.jpg` — White oak and limestone reading library in morning window light (3:4, `core.gallery/curated-mosaic`, `core.gallery/project-journal`)
    - `gallery-staircase-light.jpg` — Sculpted monolithic plaster and limestone staircase in crisp daylight (4:3, `core.gallery/curated-mosaic`, `core.gallery/project-journal`)
    - `cta-twilight-sanctuary.jpg` — Warmly illuminated cedar & glass sanctuary pavilion at twilight (16:9, `core.cta/cinematic-invitation`)
    - `testimonial-founder-portrait.jpg` — Understated editorial patron portrait beside warm limewash plaster wall (3:4, `core.testimonials/signature-quote`, `core.testimonials/editorial-voices`)
  - Milestone 4A **Maison** Template Blueprint assets (`public/v3-assets/maison/`, AI-generated original architectural photography via workspace `generate_image`, commercial-safe owned app assets):
    - `maison-hero-salon.jpg` — Sunlit ivory limewash townhouse living room with monolithic travertine table, oak banquette & olive armchair (3:4, Maison Home primary hero)
    - `maison-hero-detail.jpg` — Fluted white oak credenza holding travertine plinth, matte bronze vessel & olive branch stoneware (4:3, Maison Home secondary hero detail)
    - `maison-studio-pavilion.jpg` — Wide limestone & ivory plaster villa courtyard framed by cypress, olive trees & reflecting basin (16:9, Maison Studio framed hero)
  - Future external photography (e.g., Unsplash License or Pexels License assets) must be verified commercial-safe, stored locally under `public/v3-assets/<blueprint>/` or a vetted asset manifest, and documented with source URL, photographer credit, and license type before shipping a blueprint.

## 4. Responsive Breakpoints & Accessibility

- **Verified Viewport Targets**: Every component must render cleanly with zero horizontal overflow at:
  - **Desktop**: `1440px`
  - **Tablet**: `768px`
  - **Mobile**: `390px`
- **Navigation & Top Bar**: Single-row 3-zone header on desktop (`whitespace-nowrap shrink-0` brand, nav links, and CTA); accessible toggle + drawer on tablet/mobile (`< 1024px`).
- **Interactive Controls**: Semantic `<button>` and `<a>` elements only, `>= 40–44px` minimum touch targets, `focus-visible:outline-2`, and WCAG AA text contrast across both `light` and `dark` palette schemes plus `contrast` section tone.

## 5. Anti-Slop Rules

- No pill-badge clutter on every card or section eyebrow.
- No fake telemetry, synthetic metrics bars, or decorative terminal prefixes (`//`).
- No unrequested AI assistant chrome or blank-canvas free-form CSS inputs.
- No `@subframe/core` or `@/ui` imports inside `src/site/v3/`.
