// Fastwebs Milestone 3C: Complete Website Essentials tests.
// Covers schema-to-renderer parity across all 10 new compositions, asset existence,
// light/dark/option SSR rendering, repeatable item editing, non-destructive variant
// switching (gallery, testimonials, CTA, contact, footer), demo-only enquiry safeguards,
// and long-brand wordmark scaling.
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
let tempDir = null;

test.after(() => {
  if (tempDir && fs.existsSync(tempDir)) {
    fs.rmSync(tempDir, { recursive: true, force: true });
  }
});

function loadV3React() {
  if (reactCache) return reactCache;
  const tmpBase = path.join(ROOT, "node_modules/.tmp");
  fs.mkdirSync(tmpBase, { recursive: true });
  const tsxOut = fs.mkdtempSync(path.join(tmpBase, "v3-essentials-"));
  tempDir = tsxOut;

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

  reactCache = {
    ...require(path.join(tsxOut, "site/v3/index.js")),
    ...require(path.join(tsxOut, "site/v3/renderRegistry.js")),
    ...require(path.join(tsxOut, "site/v3/starterRenderers.js")),
    ...require(path.join(tsxOut, "site/v3/V3WebsiteRenderer.js")),
  };
  return reactCache;
}

const ESSENTIALS_VARIANTS = [
  { type: "core.gallery", variant: "curated-mosaic" },
  { type: "core.gallery", variant: "project-journal" },
  { type: "core.testimonials", variant: "signature-quote" },
  { type: "core.testimonials", variant: "editorial-voices" },
  { type: "core.cta", variant: "grand-statement" },
  { type: "core.cta", variant: "cinematic-invitation" },
  { type: "core.contact", variant: "studio-directory" },
  { type: "core.contact", variant: "editorial-enquiry" },
  { type: "core.footer", variant: "monument-wordmark" },
  { type: "core.footer", variant: "editorial-signature" },
];

test("essentials assets: all Milestone 3C generated photographs exist on disk with valid byte size", () => {
  const expectedFiles = [
    "public/v3-assets/sections/gallery-villa-pool.jpg",
    "public/v3-assets/sections/gallery-timber-library.jpg",
    "public/v3-assets/sections/gallery-staircase-light.jpg",
    "public/v3-assets/sections/cta-twilight-sanctuary.jpg",
    "public/v3-assets/sections/testimonial-founder-portrait.jpg",
  ];
  for (const rel of expectedFiles) {
    const abs = path.join(ROOT, rel);
    assert.equal(fs.existsSync(abs), true, `Missing asset: ${rel}`);
    assert.ok(fs.statSync(abs).size > 25_000, `Asset looks unexpectedly small: ${rel}`);
  }
});

test("essentials parity: all 10 Milestone 3C compositions have schemas, sample fixtures, and renderers", () => {
  const r = loadV3React();
  const missing = r.findMissingV3Renderers(
    r.defaultV3Registry,
    r.defaultV3RendererRegistry,
    r.CORE_V3_RENDERED_TYPES,
  );
  assert.deepEqual(missing, []);

  for (const spec of ESSENTIALS_VARIANTS) {
    const bundle = sampleData.createStudioDocumentForComponent(spec.type, spec.variant);
    const parsed = v3.parseWebsiteDocumentV3(bundle.doc);
    assert.equal(parsed.ok, true, `${spec.type}/${spec.variant}: ${parsed.ok ? "" : parsed.reason}`);

    for (const theme of ["light", "dark"]) {
      const themed = v3.updateDesign(bundle.doc, { theme });
      const html = ReactDOMServer.renderToStaticMarkup(
        React.createElement(r.V3WebsiteRenderer, { doc: themed, pageId: bundle.pageId }),
      );
      assert.match(html, new RegExp(`data-v3-section-type="${spec.type.replace(".", "\\.")}"`));
      assert.match(html, new RegExp(`data-v3-section-variant="${spec.variant}"`));
      assert.equal(html.includes('data-v3-fallback="true"'), false);
    }
  }
});

test("gallery compositions: adapt cleanly across 1, 2, 3, and 5+ items and support non-destructive variant switching", () => {
  const r = loadV3React();
  const baseBundle = sampleData.createStudioDocumentForComponent("core.gallery", "curated-mosaic");
  let doc = baseBundle.doc;

  const galleryField = v3.defaultV3Registry
    .getVariant("core.gallery", "curated-mosaic")
    .fields.find((f) => f.key === "items");

  // Add a 5th gallery plate and verify SSR rendering
  doc = studioOps.addInspectedListItem(
    doc,
    "body",
    baseBundle.pageId,
    baseBundle.sectionId,
    "items",
    {
      ...studioOps.buildDefaultListItem(galleryField, doc.pages[0].sections[0].data.items),
      title: "Basalt Entry Pavilion",
      caption: "Honed basalt threshold framing the north courtyard garden.",
    },
  );
  assert.equal(doc.pages[0].sections[0].data.items.length, 5);
  assert.equal(v3.parseWebsiteDocumentV3(doc).ok, true);

  // Also test 1-item and 2-item counts render cleanly
  for (const keepCount of [1, 2, 3]) {
    const trimmed = v3.updateSectionData(doc, baseBundle.pageId, baseBundle.sectionId, {
      items: doc.pages[0].sections[0].data.items.slice(0, keepCount),
    });
    const html = ReactDOMServer.renderToStaticMarkup(
      React.createElement(r.V3WebsiteRenderer, { doc: trimmed, pageId: baseBundle.pageId }),
    );
    assert.match(html, /Olea Courtyard Pavilion/);
  }

  // Switch curated-mosaic -> project-journal non-destructively
  const journalStarter = sampleData.getStudioStarterData(
    "core.gallery",
    v3.defaultV3Registry.getVariant("core.gallery", "project-journal"),
  );
  const switched = studioOps.changeInspectedVariant(
    doc,
    "body",
    baseBundle.pageId,
    baseBundle.sectionId,
    "project-journal",
    journalStarter,
  );
  assert.equal(v3.parseWebsiteDocumentV3(switched).ok, true);
  assert.equal(switched.pages[0].sections[0].variant, "project-journal");
  assert.equal(switched.pages[0].sections[0].data.items.length, 5);
  assert.equal(switched.pages[0].sections[0].data.items[4].title, "Basalt Entry Pavilion");
});

test("testimonials compositions: preserve quotes across signature-quote <-> editorial-voices and omit star clutter", () => {
  const r = loadV3React();
  const sigBundle = sampleData.createStudioDocumentForComponent("core.testimonials", "signature-quote");
  let doc = studioOps.updateInspectedData(
    sigBundle.doc,
    "body",
    sigBundle.pageId,
    sigBundle.sectionId,
    "quote",
    "Every threshold balances quiet shadow with coastal afternoon sun.",
  );

  // Switch signature-quote -> editorial-voices
  const voicesStarter = sampleData.getStudioStarterData(
    "core.testimonials",
    v3.defaultV3Registry.getVariant("core.testimonials", "editorial-voices"),
  );
  doc = studioOps.changeInspectedVariant(
    doc,
    "body",
    sigBundle.pageId,
    sigBundle.sectionId,
    "editorial-voices",
    voicesStarter,
  );
  assert.equal(v3.parseWebsiteDocumentV3(doc).ok, true);
  assert.equal(doc.pages[0].sections[0].variant, "editorial-voices");
  assert.equal(
    doc.pages[0].sections[0].data.items[0].quote,
    "Every threshold balances quiet shadow with coastal afternoon sun.",
  );

  // Switch back editorial-voices -> signature-quote
  const sigStarter = sampleData.getStudioStarterData(
    "core.testimonials",
    v3.defaultV3Registry.getVariant("core.testimonials", "signature-quote"),
  );
  const back = studioOps.changeInspectedVariant(
    doc,
    "body",
    sigBundle.pageId,
    sigBundle.sectionId,
    "signature-quote",
    sigStarter,
  );
  assert.equal(v3.parseWebsiteDocumentV3(back).ok, true);
  assert.equal(back.pages[0].sections[0].data.quote, "Every threshold balances quiet shadow with coastal afternoon sun.");

  const html = ReactDOMServer.renderToStaticMarkup(
    React.createElement(r.V3WebsiteRenderer, { doc, pageId: sigBundle.pageId }),
  );
  assert.equal(html.includes("★"), false);
});

test("CTA and Contact compositions: CTA migration preserves copy/buttons and editorial-enquiry shows honest demo notice", () => {
  const r = loadV3React();
  const ctaBundle = sampleData.createStudioDocumentForComponent("core.cta", "grand-statement");
  let ctaDoc = studioOps.updateInspectedData(
    ctaBundle.doc,
    "body",
    ctaBundle.pageId,
    ctaBundle.sectionId,
    "heading",
    "Commission your mountain residence",
  );
  const cineStarter = sampleData.getStudioStarterData(
    "core.cta",
    v3.defaultV3Registry.getVariant("core.cta", "cinematic-invitation"),
  );
  ctaDoc = studioOps.changeInspectedVariant(
    ctaDoc,
    "body",
    ctaBundle.pageId,
    ctaBundle.sectionId,
    "cinematic-invitation",
    cineStarter,
  );
  assert.equal(v3.parseWebsiteDocumentV3(ctaDoc).ok, true);
  assert.equal(ctaDoc.pages[0].sections[0].data.heading, "Commission your mountain residence");
  assert.ok(ctaDoc.pages[0].sections[0].data.media.url);

  const contactBundle = sampleData.createStudioDocumentForComponent("core.contact", "editorial-enquiry");
  const contactHtml = ReactDOMServer.renderToStaticMarkup(
    React.createElement(r.V3WebsiteRenderer, { doc: contactBundle.doc, pageId: contactBundle.pageId }),
  );
  assert.match(contactHtml, /data-v3-demo-notice="true"/);
  assert.match(contactHtml, /Demonstration preview only/);
  assert.match(contactHtml, /aria-required="true"/);
  assert.equal(/thank you.*message has been sent/i.test(contactHtml), false);

  const dirBundle = sampleData.createStudioDocumentForComponent("core.contact", "studio-directory");
  const dirHtml = ReactDOMServer.renderToStaticMarkup(
    React.createElement(r.V3WebsiteRenderer, { doc: dirBundle.doc, pageId: dirBundle.pageId }),
  );
  assert.match(dirHtml, /studio@alderarchitecture\.example/);
  assert.match(dirHtml, /418 NW 11th Ave/);
});

test("footer compositions: monument-wordmark and editorial-signature respect footerMode and handle long brand names", () => {
  const r = loadV3React();
  for (const variantId of ["monument-wordmark", "editorial-signature"]) {
    const bundle = sampleData.createStudioDocumentForComponent("core.footer", variantId);
    const longBrandDoc = v3.updateBrand(bundle.doc, {
      name: "Alder, Lindqvist & Halvorsen Architectural Guild",
    });

    const normalHtml = ReactDOMServer.renderToStaticMarkup(
      React.createElement(r.V3WebsiteRenderer, { doc: longBrandDoc, pageId: bundle.pageId }),
    );
    assert.match(normalHtml, /Alder, Lindqvist &amp; Halvorsen Architectural Guild/);
    assert.match(normalHtml, /break-words/);

    const minimalDoc = v3.setPageChromeOverride(longBrandDoc, bundle.pageId, { footer: "minimal" });
    const minimalHtml = ReactDOMServer.renderToStaticMarkup(
      React.createElement(r.V3WebsiteRenderer, { doc: minimalDoc, pageId: bundle.pageId }),
    );
    assert.match(minimalHtml, /data-v3-footer-mode="minimal"/);

    const hiddenDoc = v3.setPageChromeOverride(longBrandDoc, bundle.pageId, { footer: "hidden" });
    const hiddenHtml = ReactDOMServer.renderToStaticMarkup(
      React.createElement(r.V3WebsiteRenderer, { doc: hiddenDoc, pageId: bundle.pageId }),
    );
    assert.equal(hiddenHtml.includes('data-v3-role="footer"'), false);
  }
});
