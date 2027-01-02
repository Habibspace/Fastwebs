// Integration & regression test suite for NOIRÉ Luxury Hotel (`noire-hotel`)
// and reusable capabilities:
// - core.hero/curved-atelier
// - midnight-luxury palette in V3_PALETTES
// - placeholderCard flag on catalog metadata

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
const { NOIRE_HOTEL_BLUEPRINT } = req("site/v3/noireHotelBlueprint.js");
const { RESPONSIVE_ASSETS } = req("site/v3/responsiveAssets.generated.js");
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
  const tsxOut = fs.mkdtempSync(path.join(tmpBase, "v3-noire-"));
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

test("NOIRÉ blueprint validates strictly with midnight-luxury palette and curved-atelier hero", () => {
  const doc = v3.materializeBlueprint(NOIRE_HOTEL_BLUEPRINT);
  const res = v3.parseWebsiteDocumentV3(doc);
  assert.equal(res.ok, true, JSON.stringify(res.errors, null, 2));

  const palette = v3.findV3Palette("midnight-luxury");
  assert.equal(palette.id, "midnight-luxury", "midnight-luxury palette must exist (not fall back)");
  assert.equal(palette.schemes.dark.bg, "#0D0B09");
  assert.equal(palette.schemes.light.bg, "#F6F2EA");

  assert.equal(doc.design.theme, "dark");
  assert.equal(doc.design.paletteId, "midnight-luxury");
  assert.equal(doc.design.fontPairingId, "luxury-atelier");
  assert.equal(doc.pages.length, 8);

  const hero = doc.pages[0].sections[0];
  assert.equal(hero.type, "core.hero");
  assert.equal(hero.variant, "curved-atelier");
  assert.equal(hero.data.eyebrow, "A WORLD OF QUIET LUXURY");
  assert.equal(hero.data.primaryCtaLabel, "Discover the hotel");
});

test("NOIRÉ catalog entry is published with canonical and responsive thumbnails", () => {
  const entry = PUBLIC_TEMPLATE_CATALOG.find((t) => t.id === "noire-hotel");
  assert.ok(entry, "noire-hotel catalog entry missing");
  assert.equal(entry.available, true);
  assert.equal(entry.nicheId, "hotels");
  assert.ok(!entry.placeholderCard, "approved noire-hotel must not use placeholderCard");
  assert.equal(TEMPLATE_PUBLIC_NICHE_IDS["noire-hotel"], "hotels");
  assert.ok(fs.existsSync(path.join(ROOT, "public/template-thumbnails/noire-hotel.webp")));
  assert.ok(fs.existsSync(path.join(ROOT, "public/template-thumbnails-responsive/noire-hotel-320w.webp")));
  assert.ok(fs.existsSync(path.join(ROOT, "public/template-thumbnails-responsive/noire-hotel-480w.webp")));
});

test("NOIRÉ uses only dedicated on-disk assets with complete responsive derivatives", () => {
  const raw = JSON.stringify(NOIRE_HOTEL_BLUEPRINT);
  assert.doesNotMatch(raw, /\/solenne\/|canvas-hospitality/, "Must not reuse Solenne or generic hero assets");

  const canonical = Array.from(new Set(raw.match(/\/v3-assets\/noire-hotel\/[^"]+/g) || []));
  assert.equal(canonical.length, 6, `Expected 6 dedicated NOIRÉ assets, found ${canonical.length}`);

  for (const rel of canonical) {
    const full = path.join(ROOT, "public", rel);
    assert.ok(fs.existsSync(full), `Missing canonical asset on disk: ${full}`);
    const entries = RESPONSIVE_ASSETS[rel];
    assert.ok(Array.isArray(entries) && entries.length >= 4, `Missing responsive entries for ${rel}`);
    for (const item of entries) {
      const derivPath = path.join(ROOT, "public", item.url);
      assert.ok(fs.existsSync(derivPath), `Missing responsive derivative on disk: ${derivPath}`);
    }
  }
});

test("All 8 NOIRÉ pages render cleanly via SSR without renderer errors or fake live claims", () => {
  const { V3WebsiteRenderer, defaultV3RendererRegistry } = loadV3React();
  const doc = v3.materializeBlueprint(NOIRE_HOTEL_BLUEPRINT);

  for (const page of doc.pages) {
    const html = ReactDOMServer.renderToStaticMarkup(
      React.createElement(V3WebsiteRenderer, {
        doc,
        pageId: page.id,
        componentRegistry: v3.defaultV3ComponentRegistry,
        rendererRegistry: defaultV3RendererRegistry,
        interactive: false,
      }),
    );
    assert.ok(html.length > 500, `Page ${page.id} rendered empty/too short`);
    assert.ok(!/data-v3-error/i.test(html), `Renderer error on ${page.id}`);
    assert.ok(!/booking confirmed|reservation confirmed|michelin star/i.test(html), `Fake live/award claim on ${page.id}`);
  }
});

test("NOIRÉ supports Pitch Mode edits, light/dark toggle, and motion-off", () => {
  const { V3WebsiteRenderer, defaultV3RendererRegistry } = loadV3React();
  const doc = v3.materializeBlueprint(NOIRE_HOTEL_BLUEPRINT);

  const edited = v3.updateV3PitchBinding(doc, "headline", "Quiet evenings.\nTimeless craft.");
  assert.equal(edited.ok, true);

  const lightDoc = v3.updateDesign(edited.doc, { theme: "light" });
  const motionOffDoc = v3.setWebsiteMotion(lightDoc, false);
  assert.equal(v3.parseWebsiteDocumentV3(motionOffDoc).ok, true);

  const html = ReactDOMServer.renderToStaticMarkup(
    React.createElement(V3WebsiteRenderer, {
      doc: motionOffDoc,
      pageId: "page-home",
      componentRegistry: v3.defaultV3ComponentRegistry,
      rendererRegistry: defaultV3RendererRegistry,
      interactive: false,
    }),
  );
  assert.ok(html.includes("Quiet evenings."));
  assert.ok(html.includes("data-v3-motion-off"));
  assert.ok(html.includes("curved-atelier"));
  assert.ok(html.includes("#F6F2EA"));
});
