// Regression & integration test suite for Finind (Furniture / Home & Living)
// and its reusable core V3 variants:
// - core.header/editorial-strip
// - core.hero/poster-editorial
// - core.hero/poster-page-header
// - core.cta/manifesto-marquee
// - core.services/category-showcase
// - core.gallery/product-catalogue
// - core.gallery/room-hotspots
// - core.features/swatch-dossier
// - core.footer/poster-wordmark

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
const { FININD_BLUEPRINT, createFinindWebsiteDocument, FININD_PRODUCTS } = req("site/v3/finindBlueprint.js");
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
  const tsxOut = fs.mkdtempSync(path.join(tmpBase, "v3-finind-"));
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

test("Finind blueprint validates strictly and uses cream-crimson + editorial-poster", () => {
  const doc = createFinindWebsiteDocument();
  const res = v3.parseWebsiteDocumentV3(doc);
  assert.equal(res.ok, true, JSON.stringify(res.errors, null, 2));
  assert.equal(doc.design.paletteId, "cream-crimson");
  assert.equal(doc.design.fontPairingId, "editorial-poster");
  assert.equal(doc.pages.length, 6);
  assert.equal(FININD_PRODUCTS.length, 14);
  assert.ok(v3.resolveV3GoogleFontsHref(doc.design).includes("Anton"));
  assert.ok(v3.resolveV3GoogleFontsHref(doc.design).includes("Bebas+Neue"));
  assert.ok(v3.resolveV3GoogleFontsHref(doc.design).includes("Bodoni+Moda"));
  assert.ok(v3.resolveV3GoogleFontsHref(doc.design).includes("Playfair+Display"));
  assert.ok(v3.resolveV3GoogleFontsHref(doc.design).includes("Plus+Jakarta+Sans"));
});

test("Finind is registered in public catalog under furniture niche", () => {
  const entry = PUBLIC_TEMPLATE_CATALOG.find((t) => t.id === "finind");
  assert.ok(entry, "finind catalog entry missing");
  assert.equal(entry.available, true);
  assert.equal(entry.nicheId, "furniture");
  assert.equal(TEMPLATE_PUBLIC_NICHE_IDS.finind, "furniture");
});

test("All Finind local assets referenced in blueprint exist on disk", () => {
  const raw = JSON.stringify(FININD_BLUEPRINT);
  const matches = new Set(raw.match(/\/v3-assets\/finind\/[^"]+/g) || []);
  assert.ok(matches.size >= 18, `Expected >= 18 Finind assets, found ${matches.size}`);
  for (const rel of matches) {
    const full = path.join(ROOT, "public", rel);
    assert.ok(fs.existsSync(full), `Missing asset on disk: ${full}`);
  }
});

test("All 6 Finind pages render cleanly via SSR without fake checkout claims", () => {
  const { V3WebsiteRenderer, defaultV3RendererRegistry } = loadV3React();
  const doc = createFinindWebsiteDocument();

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
    assert.ok(!/order confirmed|payment processed|checkout complete/i.test(html), `Fake checkout text on ${page.id}`);
    assert.ok(!/data-v3-error/i.test(html), `Renderer error on ${page.id}`);
  }
});

test("Finind supports Pitch Mode bindings, Build Mode text edits, motion-off, and dark mode", () => {
  const { V3WebsiteRenderer, defaultV3RendererRegistry } = loadV3React();
  const doc = createFinindWebsiteDocument();

  assert.ok(doc.pitchBindings.heroTop);
  assert.ok(doc.pitchBindings.catalogueHeading);
  assert.ok(doc.pitchBindings.contactHeading);

  const updated = v3.updateV3PitchBinding(doc, "heroTop", "SCULPTED");
  assert.equal(updated.ok, true);
  const darkDoc = v3.updateDesign(updated.doc, { theme: "dark" });
  const darkMotionOff = v3.setWebsiteMotion(darkDoc, false);
  assert.equal(v3.parseWebsiteDocumentV3(darkMotionOff).ok, true);
  const html = ReactDOMServer.renderToStaticMarkup(
    React.createElement(V3WebsiteRenderer, {
      doc: darkMotionOff,
      pageId: "page-home",
      componentRegistry: v3.defaultV3ComponentRegistry,
      rendererRegistry: defaultV3RendererRegistry,
      interactive: false,
    }),
  );
  assert.ok(html.includes("SCULPTED"));
  assert.ok(html.includes("data-v3-motion-off"));
  assert.ok(html.includes("#141414"));
});

test("Finind sample contacts, specifications, inventory and room prices are honest and coherent", () => {
  const doc = createFinindWebsiteDocument();
  assert.equal(doc.brand.email, "info@finind.example");
  assert.equal(doc.brand.phone, "+1 (310) 555-0142");
  assert.doesNotMatch(JSON.stringify(doc), /fininddesign\.com|FSC-C012345|Ships in \d|Waitlist · 2 weeks/);
  for (const product of FININD_PRODUCTS) {
    assert.equal(product.availability, "Enquire for availability");
  }
  const room = doc.pages[0].sections.find((section) => section.id === "sec-finind-home-rooms");
  const roomSection = room ?? doc.pages[0].sections.find((section) => section.variant === "room-hotspots");
  assert.ok(roomSection);
  for (const scene of roomSection.data.items) {
    for (const line of scene.hotspots.split("\n")) {
      const [title, spec, price] = line.split("|");
      if (!price) {
        assert.equal(spec, "Illustrative room accessory");
        continue;
      }
      const product = FININD_PRODUCTS.find((item) => item.title === title);
      assert.ok(product, `Unknown example product ${title}`);
      assert.equal(spec, product.specs);
      assert.equal(price, product.price);
    }
  }
});
