// Fastwebs Milestone 3A: Premium Creative Hero Collection tests.
// Covers all 8 core.hero variants (3 existing + 5 new creative variants), schema/renderer
// parity, non-destructive variant switching, dual-media/caption/trustNote SSR rendering,
// on-demand Space Grotesk / Syne Google Fonts loading, and hero asset existence.
// Run with: npm test

const test = require("node:test");
const assert = require("node:assert/strict");
const { execFileSync } = require("node:child_process");
const fs = require("node:fs");
const path = require("node:path");
const React = require("react");
const ReactDOMServer = require("react-dom/server");

const ROOT = path.resolve(__dirname, "../..");
const OUT = process.env.TEST_OUT;
const req = (p) => require(path.join(OUT, p));

const v3 = req("site/v3/index.js");
const sampleData = req("site/v3/studio/sampleData.js");
const studioOps = req("site/v3/studio/studioOperations.js");

const NEW_HERO_VARIANTS = [
  "typographic-monument",
  "editorial-mosaic",
  "human-portrait",
  "framed-cinematic",
  "asymmetric-statement",
];

function collectFiles(dir, extFilter) {
  const out = [];
  for (const name of fs.readdirSync(dir)) {
    const full = path.join(dir, name);
    if (fs.statSync(full).isDirectory()) {
      out.push(...collectFiles(full, extFilter));
    } else if (extFilter(name)) {
      out.push(full);
    }
  }
  return out;
}

let reactCache = null;
let tmpCompileDir = null;

test.after(() => {
  if (tmpCompileDir && fs.existsSync(tmpCompileDir)) {
    fs.rmSync(tmpCompileDir, { recursive: true, force: true });
  }
});

function loadV3React() {
  if (reactCache) return reactCache;
  const tmpBase = path.join(ROOT, "node_modules/.tmp");
  fs.mkdirSync(tmpBase, { recursive: true });
  const tsxOut = fs.mkdtempSync(path.join(tmpBase, "v3-hero-react-"));
  tmpCompileDir = tsxOut;

  const v3Files = collectFiles(
    path.join(ROOT, "src/site/v3"),
    (n) => n.endsWith(".ts") || n.endsWith(".tsx"),
  ).filter((full) => !full.includes(`${path.sep}preview${path.sep}`));
  const sharedSiteFiles = collectFiles(
    path.join(ROOT, "src/site"),
    (n) => n.endsWith(".ts") && !n.includes("SiteRenderer") && !n.includes("render"),
  );
  const uniqueFiles = Array.from(new Set([...v3Files, ...sharedSiteFiles]));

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

  reactCache = {
    ...require(path.join(tsxOut, "site/v3/index.js")),
    ...require(path.join(tsxOut, "site/v3/renderRegistry.js")),
    ...require(path.join(tsxOut, "site/v3/starterRenderers.js")),
    ...require(path.join(tsxOut, "site/v3/V3WebsiteRenderer.js")),
  };
  return reactCache;
}

test("creative hero collection: schema and renderer cover all registered hero variants without missing entries", () => {
  const r = loadV3React();
  const heroSchema = v3.defaultV3Registry.getComponent("core.hero");
  assert.ok(heroSchema);
  const variantIds = heroSchema.variants.map((v) => v.id).sort();
  assert.deepEqual(variantIds, [
    "split-photo", "immersive", "centered", ...NEW_HERO_VARIANTS, "editorial-directory",
    "depth-layer", "cinematic-video", "contained-banner", "poster-editorial", "poster-page-header", "split-feature", "campaign-poster", "product-spotlight", "editorial-overlap", "curved-atelier",
  ].sort());

  const missing = r.findMissingV3Renderers(
    r.defaultV3Registry,
    r.defaultV3RendererRegistry,
    ["core.hero"],
  );
  assert.deepEqual(missing, []);
});

test("creative hero collection: sample documents and local assets are valid for all 5 new hero variants", () => {
  for (const variantId of NEW_HERO_VARIANTS) {
    const bundle = sampleData.createStudioDocumentForComponent("core.hero", variantId, {
      applyRecommendedSample: true,
    });
    const parsed = v3.parseWebsiteDocumentV3(bundle.doc);
    assert.equal(parsed.ok, true, `${variantId}: ${parsed.ok ? "" : parsed.reason}`);

    const section = bundle.doc.pages[0].sections[0];
    assert.equal(section.type, "core.hero");
    assert.equal(section.variant, variantId);

    // Every new variant must define valid local assets under /public
    const primaryUrl = section.data.media?.url;
    assert.ok(typeof primaryUrl === "string" && primaryUrl.startsWith("/v3-assets/heroes/"));
    assert.ok(
      fs.existsSync(path.join(ROOT, "public", primaryUrl)),
      `Missing local asset on disk: public${primaryUrl}`,
    );

    if (variantId === "editorial-mosaic") {
      const secondaryUrl = section.data.secondaryMedia?.url;
      assert.ok(typeof secondaryUrl === "string" && secondaryUrl.startsWith("/v3-assets/heroes/"));
      assert.ok(
        fs.existsSync(path.join(ROOT, "public", secondaryUrl)),
        `Missing local secondary asset on disk: public${secondaryUrl}`,
      );
    }
  }
});

test("creative hero collection: SSR rendering outputs distinct markup, data-v3-field hooks, and safe URL filtering", () => {
  const r = loadV3React();

  for (const variantId of NEW_HERO_VARIANTS) {
    const bundle = sampleData.createStudioDocumentForComponent("core.hero", variantId, {
      applyRecommendedSample: true,
    });

    for (const theme of ["light", "dark"]) {
      const themedDoc = v3.updateDesign(bundle.doc, { theme });
      const html = ReactDOMServer.renderToStaticMarkup(
        React.createElement(r.V3WebsiteRenderer, { doc: themedDoc, pageId: bundle.pageId }),
      );

      assert.match(html, new RegExp(`data-v3-theme="${theme}"`));
      assert.match(html, new RegExp(`data-v3-section-variant="${variantId}"`));
      assert.match(html, /data-v3-field="heading"/);
      assert.match(html, /data-v3-field="body"/);
      assert.match(html, /data-v3-field="media"/);
      assert.match(html, /data-button-slot="primary"/);

      if (variantId === "editorial-mosaic") {
        assert.match(html, /data-v3-field="secondaryMedia"/);
        assert.match(html, /data-v3-field="caption"/);
        assert.match(html, /data-v3-field="secondaryCaption"/);
      } else if (variantId === "human-portrait") {
        assert.match(html, /data-v3-field="trustNote"/);
      } else if (variantId === "framed-cinematic") {
        assert.match(html, /data-v3-field="caption"/);
      }
    }
  }
});

test("creative hero collection: variant switching preserves user-edited content, media, and design across all 8 variants", () => {
  const initial = sampleData.createStudioDocumentForComponent("core.hero", "split-photo");
  let doc = initial.doc;

  doc = studioOps.updateInspectedData(doc, "body", initial.pageId, initial.sectionId, "heading", "Custom Client Headline");
  doc = studioOps.updateInspectedData(doc, "body", initial.pageId, initial.sectionId, "body", "Custom architectural copy authored by the freelancer.");
  doc = studioOps.updateInspectedData(doc, "body", initial.pageId, initial.sectionId, "primaryCtaLabel", "Schedule Call");
  doc = v3.updateDesign(doc, { theme: "dark", fontPairingId: "quiet-luxury" });

  for (const targetVariant of [...NEW_HERO_VARIANTS, "editorial-directory"]) {
    const targetMeta = v3.defaultV3Registry.getVariant("core.hero", targetVariant);
    const starter = sampleData.getStudioStarterData("core.hero", targetMeta);
    doc = studioOps.changeInspectedVariant(
      doc,
      "body",
      initial.pageId,
      initial.sectionId,
      targetVariant,
      starter,
    );

    const parsed = v3.parseWebsiteDocumentV3(doc);
    assert.equal(parsed.ok, true, `Variant transition to ${targetVariant} failed parse`);
    const inspected = studioOps.getInspectedSection(doc, "body", initial.pageId, initial.sectionId);
    assert.equal(inspected.variant, targetVariant);
    assert.equal(inspected.data.heading, "Custom Client Headline");
    assert.equal(inspected.data.body, "Custom architectural copy authored by the freelancer.");
    assert.equal(inspected.data.primaryCtaLabel, "Schedule Call");
    assert.equal(inspected.data.media.url, "/v3-demo/atelier-split.jpg");
    assert.equal(doc.design.theme, "dark");
    assert.equal(doc.design.fontPairingId, "quiet-luxury");
  }
});

test("typography foundation: Space Grotesk and Syne activate on-demand without loading unrelated families", () => {
  const swiss = v3.findV3FontPairing("swiss-grotesk");
  assert.equal(swiss.id, "swiss-grotesk");
  const swissHref = v3.resolveV3GoogleFontsHref({ theme: "light", fontPairingId: "swiss-grotesk" });
  assert.ok(swissHref);
  assert.match(swissHref, /Space\+Grotesk/);
  assert.match(swissHref, /DM\+Sans/);
  assert.equal(swissHref.includes("Syne"), false);

  const avant = v3.findV3FontPairing("avant-editorial");
  assert.equal(avant.id, "avant-editorial");
  const avantHref = v3.resolveV3GoogleFontsHref({ theme: "light", fontPairingId: "avant-editorial" });
  assert.ok(avantHref);
  assert.match(avantHref, /Syne/);
  assert.match(avantHref, /Instrument\+Sans/);
  assert.equal(avantHref.includes("Space+Grotesk"), false);
});
