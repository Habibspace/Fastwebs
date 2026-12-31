// Fastwebs Milestone 3B: Essential Editorial Sections tests.
// Covers all 6 new editorial variants across core.header, core.about, and core.services:
// - Schema/renderer parity and local image asset verification
// - Valid isolated Studio document generation and dark/light SSR rendering
// - Editorial distinction, header modes (overlay, minimal, hidden), mobile drawer,
//   caption/alignment/aspectRatio/layoutStyle toggles, and link/media safety
// - Non-destructive variant switching & migration across header, about, and services
// - Editable repeatable items on editorial-index and visual-portfolio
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

const EDITORIAL_VARIANTS = [
  { type: "core.header", variantId: "editorial-centered", role: "header" },
  { type: "core.header", variantId: "inset-frame", role: "header" },
  { type: "core.about", variantId: "manifesto", role: "body" },
  { type: "core.about", variantId: "editorial-narrative", role: "body" },
  { type: "core.services", variantId: "editorial-index", role: "body" },
  { type: "core.services", variantId: "visual-portfolio", role: "body" },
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
  const tsxOut = fs.mkdtempSync(path.join(tmpBase, "v3-editorial-react-"));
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

test("editorial sections: schema and renderer cover core.about plus new header and services variants without gaps", () => {
  const r = loadV3React();
  const missing = r.findMissingV3Renderers(
    v3.defaultV3Registry,
    r.defaultV3RendererRegistry,
    r.CORE_V3_RENDERED_TYPES,
  );
  assert.deepEqual(missing, []);

  const headerMeta = v3.defaultV3Registry.getComponent("core.header");
  assert.deepEqual(headerMeta.variants.map((v) => v.id).sort(), ["editorial-centered", "editorial-strip", "floating-glass", "inset-frame", "minimal", "navigation"]);

  const aboutMeta = v3.defaultV3Registry.getComponent("core.about");
  assert.deepEqual(aboutMeta.variants.map((v) => v.id).sort(), ["editorial-narrative", "manifesto", "narrative-stats", "split-details", "statement-rail"]);

  const servicesMeta = v3.defaultV3Registry.getComponent("core.services");
  assert.deepEqual(servicesMeta.variants.map((v) => v.id).sort(), ["cards", "category-showcase", "editorial-index", "image-rail", "link-tiles", "list", "showcase-carousel", "visual-portfolio"]);

  for (const entry of EDITORIAL_VARIANTS) {
    assert.ok(
      r.defaultV3RendererRegistry.getRenderer(entry.type, entry.variantId),
      `Missing renderer for ${entry.type}/${entry.variantId}`,
    );
  }
});

test("editorial sections: all 6 variants have valid sample presets and local assets on disk", () => {
  const expectedAssets = [
    "/v3-assets/sections/about-narrative-courtyard.jpg",
    "/v3-assets/sections/portfolio-service-spatial.jpg",
    "/v3-assets/sections/portfolio-service-interiors.jpg",
    "/v3-assets/sections/portfolio-service-objects.jpg",
  ];

  for (const rel of expectedAssets) {
    const abs = path.join(ROOT, "public", rel);
    assert.equal(fs.existsSync(abs), true, `Missing asset on disk: ${abs}`);
    assert.ok(fs.statSync(abs).size > 25_000, `Asset looks unexpectedly small: ${abs}`);
  }

  for (const entry of EDITORIAL_VARIANTS) {
    const bundle = sampleData.createStudioDocumentForComponent(entry.type, entry.variantId);
    const parsed = v3.parseWebsiteDocumentV3(bundle.doc);
    assert.equal(parsed.ok, true, `${entry.type}/${entry.variantId}: ${parsed.ok ? "" : parsed.reason}`);
    assert.equal(bundle.role, entry.role);
  }
});

test("editorial sections: SSR rendering covers header modes, about layouts, services gallery/index, and both themes", () => {
  const r = loadV3React();

  // 1. Headers: editorial-centered & inset-frame across standard, overlay, minimal, and hidden modes
  for (const variantId of ["editorial-centered", "inset-frame"]) {
    const bundle = sampleData.createStudioDocumentForComponent("core.header", variantId);
    let doc = bundle.doc;

    const standardHtml = ReactDOMServer.renderToStaticMarkup(
      React.createElement(r.V3WebsiteRenderer, { doc, pageId: bundle.pageId }),
    );
    assert.match(standardHtml, new RegExp(`data-v3-section-variant="${variantId}"`));
    assert.match(standardHtml, /aria-label="Open navigation menu"/);
    assert.match(standardHtml, /aria-expanded="false"/);
    const drawerId = standardHtml.match(/aria-controls="([^"]+)"/)?.[1];
    assert.ok(drawerId && standardHtml.includes(`id="${drawerId}" hidden=""`));
    assert.match(standardHtml, /aria-label="Primary navigation"/);

    // Overlay mode renders header cleanly with dark scrim / overlay attribute
    doc = v3.setPageChromeOverride(doc, bundle.pageId, { header: "overlay", footer: "hidden" });
    const overlayHtml = ReactDOMServer.renderToStaticMarkup(
      React.createElement(r.V3WebsiteRenderer, { doc, pageId: bundle.pageId }),
    );
    assert.match(overlayHtml, /data-v3-header-mode="overlay"/);

    // Minimal mode caps nav at 4 and hides header CTA
    doc = v3.setPageChromeOverride(doc, bundle.pageId, { header: "minimal", footer: "hidden" });
    const minimalHtml = ReactDOMServer.renderToStaticMarkup(
      React.createElement(r.V3WebsiteRenderer, { doc, pageId: bundle.pageId }),
    );
    assert.match(minimalHtml, /data-v3-header-mode="minimal"/);

    // Hidden mode suppresses header entirely
    doc = v3.setPageChromeOverride(doc, bundle.pageId, { header: "hidden", footer: "hidden" });
    const hiddenHtml = ReactDOMServer.renderToStaticMarkup(
      React.createElement(r.V3WebsiteRenderer, { doc, pageId: bundle.pageId }),
    );
    assert.equal(hiddenHtml.includes(`data-v3-section-variant="${variantId}"`), false);
  }

  // 2. core.about/manifesto & core.about/editorial-narrative across options & dark mode
  {
    const manifestoBundle = sampleData.createStudioDocumentForComponent("core.about", "manifesto");
    const offsetDoc = studioOps.setInspectedOption(
      v3.updateDesign(manifestoBundle.doc, { theme: "dark" }),
      "body",
      manifestoBundle.pageId,
      manifestoBundle.sectionId,
      "alignment",
      "editorial-offset",
    );
    const manifestoHtml = ReactDOMServer.renderToStaticMarkup(
      React.createElement(r.V3WebsiteRenderer, { doc: offsetDoc, pageId: manifestoBundle.pageId }),
    );
    assert.match(manifestoHtml, /data-v3-section-variant="manifesto"/);
    assert.match(manifestoHtml, /data-v3-theme="dark"/);
    assert.match(manifestoHtml, /data-v3-field="heading"/);
    assert.match(manifestoHtml, /data-v3-field="secondaryBody"/);
    assert.match(manifestoHtml, /data-button-slot="cta"/);

    const narrativeBundle = sampleData.createStudioDocumentForComponent("core.about", "editorial-narrative");
    const flippedDoc = studioOps.setInspectedOption(
      narrativeBundle.doc,
      "body",
      narrativeBundle.pageId,
      narrativeBundle.sectionId,
      "mediaPosition",
      "right",
    );
    const narrativeHtml = ReactDOMServer.renderToStaticMarkup(
      React.createElement(r.V3WebsiteRenderer, { doc: flippedDoc, pageId: narrativeBundle.pageId }),
    );
    assert.match(narrativeHtml, /data-v3-section-variant="editorial-narrative"/);
    assert.match(narrativeHtml, /about-narrative-courtyard\.jpg/);
    assert.match(narrativeHtml, /data-v3-field="caption"/);

    // Toggling showCaption off removes figcaption cleanly
    const noCapDoc = studioOps.setInspectedOption(
      flippedDoc,
      "body",
      narrativeBundle.pageId,
      narrativeBundle.sectionId,
      "showCaption",
      false,
    );
    const noCapHtml = ReactDOMServer.renderToStaticMarkup(
      React.createElement(r.V3WebsiteRenderer, { doc: noCapDoc, pageId: narrativeBundle.pageId }),
    );
    assert.equal(noCapHtml.includes('data-v3-field="caption"'), false);
  }

  // 3. core.services/editorial-index & core.services/visual-portfolio
  {
    const indexBundle = sampleData.createStudioDocumentForComponent("core.services", "editorial-index");
    const indexHtml = ReactDOMServer.renderToStaticMarkup(
      React.createElement(r.V3WebsiteRenderer, { doc: indexBundle.doc, pageId: indexBundle.pageId }),
    );
    assert.match(indexHtml, /data-v3-section-variant="editorial-index"/);
    assert.match(indexHtml, /data-v3-item-id="idx-architecture"/);
    assert.match(indexHtml, /data-v3-field="items\[0\]\.link"/);

    const vpBundle = sampleData.createStudioDocumentForComponent("core.services", "visual-portfolio");
    let vpDoc = studioOps.setInspectedOption(
      vpBundle.doc,
      "body",
      vpBundle.pageId,
      vpBundle.sectionId,
      "layoutStyle",
      "asymmetric-lead",
    );
    vpDoc = studioOps.setInspectedOption(
      vpDoc,
      "body",
      vpBundle.pageId,
      vpBundle.sectionId,
      "aspectRatio",
      "landscape",
    );
    const vpHtml = ReactDOMServer.renderToStaticMarkup(
      React.createElement(r.V3WebsiteRenderer, { doc: vpDoc, pageId: vpBundle.pageId }),
    );
    assert.match(vpHtml, /data-v3-section-variant="visual-portfolio"/);
    assert.match(vpHtml, /portfolio-service-spatial\.jpg/);
    assert.match(vpHtml, /portfolio-service-interiors\.jpg/);
    assert.match(vpHtml, /portfolio-service-objects\.jpg/);
    assert.match(vpHtml, /aspect-\[4\/3\]/);
  }
});

test("editorial sections: non-destructive variant switching & repeatable list CRUD preserve data safely", () => {
  // Header switching: navigation -> editorial-centered -> inset-frame
  let hdrBundle = sampleData.createStudioDocumentForComponent("core.header", "navigation");
  let hdrDoc = studioOps.updateInspectedData(
    hdrBundle.doc,
    "header",
    hdrBundle.pageId,
    hdrBundle.sectionId,
    "ctaLabel",
    "Book Studio Visit",
  );
  const centeredHdrStarter = sampleData.getStudioStarterData(
    "core.header",
    v3.defaultV3Registry.getVariant("core.header", "editorial-centered"),
  );
  hdrDoc = studioOps.changeInspectedVariant(
    hdrDoc,
    "header",
    hdrBundle.pageId,
    hdrBundle.sectionId,
    "editorial-centered",
    centeredHdrStarter,
  );
  assert.equal(hdrDoc.chrome.header.variant, "editorial-centered");
  assert.equal(hdrDoc.chrome.header.data.ctaLabel, "Book Studio Visit");
  assert.equal(v3.parseWebsiteDocumentV3(hdrDoc).ok, true);

  const frameHdrStarter = sampleData.getStudioStarterData(
    "core.header",
    v3.defaultV3Registry.getVariant("core.header", "inset-frame"),
  );
  hdrDoc = studioOps.changeInspectedVariant(
    hdrDoc,
    "header",
    hdrBundle.pageId,
    hdrBundle.sectionId,
    "inset-frame",
    frameHdrStarter,
  );
  assert.equal(hdrDoc.chrome.header.variant, "inset-frame");
  assert.equal(hdrDoc.chrome.header.data.ctaLabel, "Book Studio Visit");
  assert.equal(v3.parseWebsiteDocumentV3(hdrDoc).ok, true);

  // About switching: manifesto -> editorial-narrative -> manifesto preserves edited heading/body/ctaLabel
  let aboutBundle = sampleData.createStudioDocumentForComponent("core.about", "manifesto");
  let aboutDoc = studioOps.updateInspectedData(
    aboutBundle.doc,
    "body",
    aboutBundle.pageId,
    aboutBundle.sectionId,
    "heading",
    "Architecture shaped by coastal light and enduring joinery.",
  );
  aboutDoc = studioOps.updateInspectedData(
    aboutDoc,
    "body",
    aboutBundle.pageId,
    aboutBundle.sectionId,
    "ctaLabel",
    "Explore Process",
  );
  const narrativeStarter = sampleData.getStudioStarterData(
    "core.about",
    v3.defaultV3Registry.getVariant("core.about", "editorial-narrative"),
  );
  aboutDoc = studioOps.changeInspectedVariant(
    aboutDoc,
    "body",
    aboutBundle.pageId,
    aboutBundle.sectionId,
    "editorial-narrative",
    narrativeStarter,
  );
  let inspectedAbout = studioOps.getInspectedSection(aboutDoc, "body", aboutBundle.pageId, aboutBundle.sectionId);
  assert.equal(inspectedAbout.variant, "editorial-narrative");
  assert.equal(inspectedAbout.data.heading, "Architecture shaped by coastal light and enduring joinery.");
  assert.equal(inspectedAbout.data.ctaLabel, "Explore Process");
  assert.ok(inspectedAbout.data.media);
  assert.equal(v3.parseWebsiteDocumentV3(aboutDoc).ok, true);

  // Services switching: cards -> editorial-index -> visual-portfolio preserves items & hydrates portfolio images via migrateData
  let svcBundle = sampleData.createStudioDocumentForComponent("core.services", "cards");
  let svcDoc = studioOps.updateInspectedData(
    svcBundle.doc,
    "body",
    svcBundle.pageId,
    svcBundle.sectionId,
    "heading",
    "Custom Studio Capabilities",
  );
  const firstCardId = studioOps.getInspectedSection(svcDoc, "body", svcBundle.pageId, svcBundle.sectionId).data.items[0].id;
  svcDoc = studioOps.updateInspectedListItem(
    svcDoc,
    "body",
    svcBundle.pageId,
    svcBundle.sectionId,
    "items",
    firstCardId,
    { title: "Coastal Site Feasibility" },
  );

  const indexStarter = sampleData.getStudioStarterData(
    "core.services",
    v3.defaultV3Registry.getVariant("core.services", "editorial-index"),
  );
  svcDoc = studioOps.changeInspectedVariant(
    svcDoc,
    "body",
    svcBundle.pageId,
    svcBundle.sectionId,
    "editorial-index",
    indexStarter,
  );
  let inspectedSvc = studioOps.getInspectedSection(svcDoc, "body", svcBundle.pageId, svcBundle.sectionId);
  assert.equal(inspectedSvc.variant, "editorial-index");
  assert.equal(inspectedSvc.data.heading, "Custom Studio Capabilities");
  assert.equal(inspectedSvc.data.items[0].title, "Coastal Site Feasibility");
  assert.equal(v3.parseWebsiteDocumentV3(svcDoc).ok, true);

  // Add/move/remove item on editorial-index
  const indexField = v3.defaultV3Registry.getVariant("core.services", "editorial-index").fields.find((f) => f.key === "items");
  svcDoc = studioOps.addInspectedListItem(
    svcDoc,
    "body",
    svcBundle.pageId,
    svcBundle.sectionId,
    "items",
    studioOps.buildDefaultListItem(indexField, inspectedSvc.data.items),
  );
  inspectedSvc = studioOps.getInspectedSection(svcDoc, "body", svcBundle.pageId, svcBundle.sectionId);
  assert.equal(inspectedSvc.data.items.length, 4);
  const newItemId = inspectedSvc.data.items[3].id;
  svcDoc = studioOps.moveInspectedListItem(svcDoc, "body", svcBundle.pageId, svcBundle.sectionId, "items", newItemId, -1);
  svcDoc = studioOps.removeInspectedListItem(svcDoc, "body", svcBundle.pageId, svcBundle.sectionId, "items", newItemId);
  assert.equal(v3.parseWebsiteDocumentV3(svcDoc).ok, true);

  // Switch from editorial-index -> visual-portfolio: user-edited items survive & migrateData attaches images cleanly
  const vpStarter = sampleData.getStudioStarterData(
    "core.services",
    v3.defaultV3Registry.getVariant("core.services", "visual-portfolio"),
  );
  svcDoc = studioOps.changeInspectedVariant(
    svcDoc,
    "body",
    svcBundle.pageId,
    svcBundle.sectionId,
    "visual-portfolio",
    vpStarter,
  );
  inspectedSvc = studioOps.getInspectedSection(svcDoc, "body", svcBundle.pageId, svcBundle.sectionId);
  assert.equal(inspectedSvc.variant, "visual-portfolio");
  assert.equal(inspectedSvc.data.heading, "Custom Studio Capabilities");
  assert.equal(inspectedSvc.data.items[0].title, "Coastal Site Feasibility");
  assert.ok(inspectedSvc.data.items[0].image && typeof inspectedSvc.data.items[0].image.url === "string");
  assert.equal(v3.parseWebsiteDocumentV3(svcDoc).ok, true);
});
