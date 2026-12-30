// Focused regression & integration test suite for Prostranstvo (Commercial Real Estate)
// and its reusable core V3 component/variants:
// - core.logos/monochrome-row
// - core.hero/contained-banner
// - core.about/narrative-stats
// - core.services/showcase-carousel
// - core.process/media-steps
// - core.testimonials/featured-card
// - core.contact/enquiry-card
// - core.footer/compact-directory
// - core.header/minimal opt-in taglineLayout & mobileToggleStyle

const assert = require("node:assert/strict");
const { execFileSync } = require("node:child_process");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const React = require("react");
const ReactDOMServer = require("react-dom/server");
const ROOT = path.resolve(__dirname, "../..");
const OUT = process.env.TEST_OUT;
const req = (p) => require(path.join(OUT, p));

const v3 = req("site/v3/index.js");
const { PROSTRANSTVO_BLUEPRINT, createProstranstvoWebsiteDocument } = req("site/v3/prostranstvoBlueprint.js");
const { PUBLIC_TEMPLATE_CATALOG, TEMPLATE_PUBLIC_NICHE_IDS } = req("templates/catalogMeta.js");

let reactV3Cache = null;
let tempCompileDir = null;

function collectFiles(dir, extFilter) {
  const out = [];
  for (const name of fs.readdirSync(dir)) {
    const full = path.join(dir, name);
    if (fs.statSync(full).isDirectory()) out.push(...collectFiles(full, extFilter));
    else if (extFilter(name)) out.push(full);
  }
  return out;
}

function loadV3React() {
  if (reactV3Cache) return reactV3Cache;
  const tmpBase = path.join(ROOT, "node_modules/.tmp");
  fs.mkdirSync(tmpBase, { recursive: true });
  const tsxOut = fs.mkdtempSync(path.join(tmpBase, "v3-prostranstvo-"));
  tempCompileDir = tsxOut;

  const v3TsFiles = collectFiles(
    path.join(ROOT, "src/site/v3"),
    (n) => n.endsWith(".ts") || n.endsWith(".tsx"),
  ).filter((full) => !full.includes(`${path.sep}preview${path.sep}`));
  const sharedSiteFiles = collectFiles(
    path.join(ROOT, "src/site"),
    (n) => n.endsWith(".ts") && !n.includes("SiteRenderer") && !n.includes("render"),
  );
  const uniqueFiles = Array.from(new Set([...v3TsFiles, ...sharedSiteFiles]));
  execFileSync(
    "npx",
    [
      "tsc",
      "--ignoreConfig",
      "--outDir", tsxOut,
      "--rootDir", "src",
      "--module", "commonjs",
      "--target", "es2022",
      "--moduleResolution", "bundler",
      "--jsx", "react-jsx",
      "--esModuleInterop",
      "--skipLibCheck",
      "--lib", "es2022,dom",
      "--types", "node",
      ...uniqueFiles.map((f) => path.relative(ROOT, f).split(path.sep).join("/")),
    ],
    { cwd: ROOT, shell: true, encoding: "utf8" },
  );

  reactV3Cache = {
    ...require(path.join(tsxOut, "site/v3/V3WebsiteRenderer.js")),
    ...require(path.join(tsxOut, "site/v3/starterRenderers.js")),
  };
  return reactV3Cache;
}

test.after(() => {
  if (tempCompileDir && fs.existsSync(tempCompileDir)) {
    fs.rmSync(tempCompileDir, { recursive: true, force: true });
  }
});

test("Prostranstvo blueprint validates strictly and uses steel-alabaster + modern-professional", () => {
  const doc = createProstranstvoWebsiteDocument();
  const parsed = v3.parseWebsiteDocumentV3(doc);
  assert.equal(parsed.ok, true, parsed.ok ? "" : parsed.reason);
  assert.equal(doc.provenance.blueprintId, "prostranstvo");
  assert.equal(doc.design.paletteId, "steel-alabaster");
  assert.equal(doc.design.fontPairingId, "modern-professional");
  assert.equal(doc.design.theme, "light");
  assert.equal(doc.pages.length, 2);
  assert.equal(doc.pages[0].slug, "/");
  assert.equal(doc.pages[1].slug, "/privacy");
  // Existing default palette ordering must stay untouched
  assert.equal(v3.V3_PALETTES[0].id, "travertine-ink");
  assert.ok(v3.V3_PALETTES.some((p) => p.id === "steel-alabaster"));
});

test("Prostranstvo is registered under the real-estate niche in PUBLIC_TEMPLATE_CATALOG", () => {
  assert.equal(TEMPLATE_PUBLIC_NICHE_IDS.prostranstvo, "real-estate");
  const entry = PUBLIC_TEMPLATE_CATALOG.find((t) => t.id === "prostranstvo");
  assert.ok(entry, "Expected prostranstvo in PUBLIC_TEMPLATE_CATALOG");
  assert.equal(entry.nicheId, "real-estate");
  assert.equal(entry.engineVersion, 3);
  assert.equal(entry.available, true);
});

test("All local Prostranstvo assets referenced by the blueprint exist on disk", () => {
  const doc = createProstranstvoWebsiteDocument();
  const serialized = JSON.stringify(doc);
  const matches = [...new Set(serialized.match(/\/v3-assets\/prostranstvo\/[a-z0-9._-]+/gi) || [])];
  assert.ok(matches.length >= 12, `Expected at least 12 local assets, found ${matches.length}`);
  for (const rel of matches) {
    const abs = path.join(process.cwd(), "public", rel);
    assert.ok(fs.existsSync(abs), `Missing asset file: ${abs}`);
    assert.ok(fs.statSync(abs).size > 100, `Asset file unexpectedly empty: ${abs}`);
  }
});

test("All new reusable variants and core.logos are registered, addable, and render without fallbacks", () => {
  const r = loadV3React();
  const { createStudioDocumentForComponent } = req("site/v3/studio/sampleData.js");
  assert.ok(r.CORE_V3_RENDERED_TYPES.includes("core.logos"));

  const pairs = [
    ["core.logos", "monochrome-row"],
    ["core.hero", "contained-banner"],
    ["core.about", "narrative-stats"],
    ["core.services", "showcase-carousel"],
    ["core.process", "media-steps"],
    ["core.testimonials", "featured-card"],
    ["core.contact", "enquiry-card"],
    ["core.footer", "compact-directory"],
  ];

  const addable = v3.discoverBuildAddableSections(v3.defaultV3Registry, r.defaultV3RendererRegistry);
  for (const [type, variant] of pairs) {
    assert.ok(r.defaultV3RendererRegistry.hasRenderer(type, variant), `Missing renderer for ${type}/${variant}`);
    if (type !== "core.footer") {
      const group = addable.find((g) => g.type === type);
      assert.ok(group?.variants.some((v) => v.variantId === variant), `${type}/${variant} missing from addable list`);
    }
    const { doc, pageId } = createStudioDocumentForComponent(type, variant);
    const parsed = v3.parseWebsiteDocumentV3(doc);
    assert.equal(parsed.ok, true, `${type}/${variant} sample doc failed validation: ${parsed.reason}`);
    const html = ReactDOMServer.renderToStaticMarkup(React.createElement(r.V3WebsiteRenderer, { doc: parsed.doc, pageId }));
    assert.doesNotMatch(html, /data-v3-fallback="true"/, `${type}/${variant} rendered fallback`);
    assert.doesNotMatch(html, /data-v3-decoration="showEyebrowRule"/, `${type}/${variant} rendered decorative eyebrow rule`);
  }
});

test("Prostranstvo SSR renders all 9 sections, zero decorative eyebrow rules, honest form notice, and clean dark mode", () => {
  const r = loadV3React();
  const doc = createProstranstvoWebsiteDocument();
  const html = ReactDOMServer.renderToStaticMarkup(React.createElement(r.V3WebsiteRenderer, { doc, pageId: "page-home" }));

  // Verify every section variant renders cleanly without fallback
  for (const variant of [
    "minimal",
    "contained-banner",
    "narrative-stats",
    "monochrome-row",
    "showcase-carousel",
    "media-steps",
    "featured-card",
    "enquiry-card",
    "compact-directory",
  ]) {
    assert.ok(html.includes(`data-v3-section-variant="${variant}"`), `Missing rendered variant ${variant}`);
  }
  assert.doesNotMatch(html, /data-v3-fallback="true"/);
  // Mandatory design rule: zero decorative eyebrow rules
  assert.doesNotMatch(html, /data-v3-decoration="showEyebrowRule"/);
  // Brand logo + stacked tagline
  assert.match(html, /brand-mark\.svg/);
  assert.match(html, /Commercial Real Estate/);
  // Honest preview-only contact form & illustrative testimonial carousel
  assert.match(html, /not transmitted or stored/i);
  assert.match(html, /Illustrative Sample/i);
  assert.match(html, /aria-label="Previous testimonial"/);
  assert.match(html, /aria-label="Next testimonial"/);
  assert.match(html, /Show testimonial 4 of 4/);
  assert.match(html, /client-david\.webp/);
  assert.match(html, /client-claire\.webp/);
  assert.match(html, /client-marcus\.webp/);
  // Carousel buttons must NOT appear when catalogue has only 3 items
  assert.doesNotMatch(html, /aria-label="Next items"/);
  // When a 4th catalogue item is added, carousel controls DO render
  const expanded = v3.addListItem(doc, "page-home", "sec-prostranstvo-catalogue", "items", {
    id: "cat-retail",
    title: "Retail",
    meta: "600+ spaces",
    image: { url: "/v3-assets/prostranstvo/catalog-offices.webp", alt: "Retail facade" },
  });
  const expandedHtml = ReactDOMServer.renderToStaticMarkup(
    React.createElement(r.V3WebsiteRenderer, { doc: expanded, pageId: "page-home" }),
  );
  assert.match(expandedHtml, /aria-label="Next items"/);
  assert.match(expandedHtml, /aria-label="Previous items"/);

  // Dark theme and Motion Off toggle cleanly
  const darkHtml = ReactDOMServer.renderToStaticMarkup(
    React.createElement(r.V3WebsiteRenderer, { doc: v3.updateDesign(doc, { theme: "dark" }), pageId: "page-home" }),
  );
  assert.match(darkHtml, /data-v3-theme="dark"/);
  const motionOff = { ...doc, motion: "off" };
  assert.equal(v3.parseWebsiteDocumentV3(motionOff).ok, true);
  // Phase 3 opts media-steps into stagger without changing this blueprint default.
  assert.equal(v3.supportsSectionStaggerV3("core.process", "media-steps"), true);
  assert.doesNotMatch(darkHtml, /data-v3-stagger-item=/);
});

test("Prostranstvo Pitch Mode bindings resolve and mutate cleanly", () => {
  const doc = createProstranstvoWebsiteDocument();
  const states = v3.inspectV3PitchBindings(doc);
  assert.ok(states.length >= 15);
  for (const s of states) {
    assert.equal(s.status, "bound", `Pitch binding ${s.key} invalid: ${s.reason}`);
  }
  const updated = v3.updateV3PitchBinding(doc, "heroHeading", "Commercial property experts");
  assert.equal(updated.ok, true);
  assert.equal(
    updated.doc.pages[0].sections[0].data.heading,
    "Commercial property experts",
  );
  const statUpdated = v3.updateV3PitchBinding(updated.doc, "statYearsValue", "15+");
  assert.equal(statUpdated.ok, true);
  assert.equal(statUpdated.doc.pages[0].sections[1].data.items[0].value, "15+");
});

test("Build Mode operations work across new sections (add, duplicate, reorder, remove, variant switch)", () => {
  const doc = createProstranstvoWebsiteDocument();
  const pageId = "page-home";
  const initialCount = doc.pages[0].sections.length;

  // Duplicate logos section
  const duped = v3.duplicateSection(doc, pageId, "sec-prostranstvo-logos");
  assert.equal(duped.pages[0].sections.length, initialCount + 1);
  // Reorder duplicated section up
  const dupId = duped.pages[0].sections.find((s) => !doc.pages[0].sections.some((o) => o.id === s.id)).id;
  const moved = v3.moveSection(duped, pageId, dupId, -1);
  assert.equal(v3.parseWebsiteDocumentV3(moved).ok, true);
  // Remove duplicated section
  const removed = v3.removeSection(moved, pageId, dupId);
  assert.equal(removed.pages[0].sections.length, initialCount);

  // Switch hero variant to immersive and back to contained-banner
  const switched = v3.changeVariant(doc, pageId, "sec-prostranstvo-hero", "immersive");
  assert.equal(switched.pages[0].sections[0].variant, "immersive");
  const back = v3.changeVariant(switched, pageId, "sec-prostranstvo-hero", "contained-banner");
  assert.equal(back.pages[0].sections[0].variant, "contained-banner");
  assert.equal(back.pages[0].sections[0].data.heading, doc.pages[0].sections[0].data.heading);

  // Verify PROSTRANSTVO_BLUEPRINT export matches materialized id
  assert.equal(PROSTRANSTVO_BLUEPRINT.id, "prostranstvo");
});
