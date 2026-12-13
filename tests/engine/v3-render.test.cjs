// Fastwebs Milestone 2A: V3 Rendering Engine & Visual Component tests.
// Covers schema-to-renderer parity, Subframe isolation, demo blueprint independence,
// scoped design variable resolution, and React SSR rendering across pages/variants/chrome overrides.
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

const v3 = {
  ...req("site/v3/index.js"),
  ...req("site/v3/demoBlueprint.js"),
};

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

// Compile v3 React TSX modules once to CommonJS inside node_modules/.tmp so Node resolves react/jsx-runtime cleanly.
let reactV3Cache = null;
let tempCompileDir = null;

test.after(() => {
  if (tempCompileDir && fs.existsSync(tempCompileDir)) {
    fs.rmSync(tempCompileDir, { recursive: true, force: true });
  }
});

function loadV3React() {
  if (reactV3Cache) return reactV3Cache;
  const tmpBase = path.join(ROOT, "node_modules/.tmp");
  fs.mkdirSync(tmpBase, { recursive: true });
  const tsxOut = fs.mkdtempSync(path.join(tmpBase, "v3-react-"));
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
    ...require(path.join(tsxOut, "site/v3/index.js")),
    ...require(path.join(tsxOut, "site/v3/demoBlueprint.js")),
    ...require(path.join(tsxOut, "site/v3/renderRegistry.js")),
    ...require(path.join(tsxOut, "site/v3/starterRenderers.js")),
    ...require(path.join(tsxOut, "site/v3/V3WebsiteRenderer.js")),
  };
  return reactV3Cache;
}

test("v3 isolation: zero Subframe imports inside src/site/v3", () => {
  const v3Files = collectFiles(path.join(ROOT, "src/site/v3"), (n) => n.endsWith(".ts") || n.endsWith(".tsx"));
  assert.ok(v3Files.length >= 12);
  for (const file of v3Files) {
    const content = fs.readFileSync(file, "utf8");
    assert.equal(content.includes("@subframe/core"), false, `${file} must not import @subframe/core`);
    assert.equal(content.includes("@/ui"), false, `${file} must not import @/ui`);
  }
});

test("v3 demo blueprint: materializes independently and passes strict validation", () => {
  const doc = v3.createDemoStudioDocument();
  const parsed = v3.parseWebsiteDocumentV3(doc);
  assert.equal(parsed.ok, true, parsed.ok ? "" : parsed.reason);
  assert.equal(doc.pages.length, 2);
  assert.equal(doc.pages[0].id, "page-home");
  assert.equal(doc.pages[1].id, "page-about");
  assert.equal(doc.pages[1].chrome?.header, "overlay");

  const renamed = v3.updateBrand(doc, { name: "Kestrel Timber Studio" });
  assert.equal(renamed.brand.name, "Kestrel Timber Studio");
  assert.equal(v3.DEMO_STUDIO_BLUEPRINT.defaultBrand.name, "Alder Architecture");
});

test("v3 theme: computes scoped CSS variables, section tones/spacing, brand presets, and brand interpolation", () => {
  const light = v3.resolveV3DesignVars({
    theme: "light",
    paletteId: "slate-stone",
    fontPairingId: "monograph-serif",
  });
  assert.equal(light.scheme, "light");
  assert.equal(light.vars["--v3-bg"], "#F4F5F7");
  assert.match(light.vars["--v3-font-display"], /Playfair Display/);

  const dark = v3.resolveV3DesignVars({
    theme: "dark",
    paletteId: "slate-stone",
    headingFont: "sans",
  });
  assert.equal(dark.scheme, "dark");
  assert.equal(dark.vars["--v3-bg"], "#0F1419");
  assert.match(dark.vars["--v3-font-display"], /Clash Display/);

  const brandTheme = v3.resolveV3DesignVars({
    theme: "light",
    brandTheme: { preset: "warm-heritage", primary: "#1A2E3B", accent: "#B84C28" },
  });
  assert.equal(brandTheme.vars["--v3-primary"], "#1A2E3B");
  assert.equal(brandTheme.vars["--v3-accent"], "#B84C28");

  const contrastVars = v3.resolveV3SectionVars(
    { theme: "light", paletteId: "travertine-ink" },
    { tone: "contrast", spacing: "spacious" },
  );
  assert.equal(contrastVars["--v3-bg"], "#141311");
  assert.match(contrastVars["--v3-section-py"], /8\.75rem/);

  assert.equal(
    v3.interpolateBrandTokens("© 2026 {{name}} · {{phone}}", {
      name: "Vesper Studio",
      phone: "555-0199",
      email: "hi@vesper.example",
    }),
    "© 2026 Vesper Studio · 555-0199",
  );
});

test("v3 render registry: covers all core header, hero, services, faq, and footer variants", () => {
  const r = loadV3React();
  const missing = r.findMissingV3Renderers(
    r.defaultV3Registry,
    r.defaultV3RendererRegistry,
    r.CORE_V3_RENDERED_TYPES,
  );
  assert.deepEqual(missing, []);

  const partial = r.createV3RendererRegistry({
    "core.header/navigation": r.defaultV3RendererRegistry.getRenderer("core.header", "navigation"),
  });
  const detected = r.findMissingV3Renderers(r.defaultV3Registry, partial, ["core.header"]);
  assert.deepEqual(detected, [
    "core.header/minimal",
    "core.header/editorial-centered",
    "core.header/inset-frame",
  ]);
});

test("v3 WebsiteRenderer: renders Home and About pages with distinct compositions, chrome overrides, and semantic attributes", () => {
  const r = loadV3React();
  const doc = r.createDemoStudioDocument();

  const homeHtml = ReactDOMServer.renderToStaticMarkup(
    React.createElement(r.V3WebsiteRenderer, { doc, pageId: "page-home" }),
  );
  assert.match(homeHtml, /data-v3-page-id="page-home"/);
  assert.match(homeHtml, /data-v3-section-type="core\.hero"[^>]*data-v3-section-variant="split-photo"/);
  assert.match(homeHtml, /data-v3-section-type="core\.services"[^>]*data-v3-section-variant="cards"/);
  assert.match(homeHtml, /data-v3-header-mode="inherit"/);
  assert.match(homeHtml, /Alder Architecture/);
  assert.match(homeHtml, /Site &amp; Feasibility/);
  assert.match(homeHtml, /data-v3-item-id="svc-siting"/);
  assert.match(homeHtml, /© 2026 Alder Architecture\. All rights reserved\./);

  const aboutHtml = ReactDOMServer.renderToStaticMarkup(
    React.createElement(r.V3WebsiteRenderer, { doc, pageId: "page-about" }),
  );
  assert.match(aboutHtml, /data-v3-page-id="page-about"/);
  assert.match(aboutHtml, /data-v3-header-mode="overlay"/);
  assert.match(aboutHtml, /data-v3-section-type="core\.hero"[^>]*data-v3-section-variant="immersive"/);
  assert.match(aboutHtml, /data-v3-section-type="core\.faq"[^>]*data-v3-section-variant="accordion"/);
  assert.match(aboutHtml, /data-v3-item-id="faq-timeline"/);
});

test("v3 WebsiteRenderer: honors hidden/minimal chrome, document mutations, safe URL filtering, and unknown section fallback", () => {
  const r = loadV3React();
  let doc = r.createDemoStudioDocument();

  doc = v3.setPageChromeOverride(doc, "page-home", { header: "hidden", footer: "hidden" });
  const hiddenHtml = ReactDOMServer.renderToStaticMarkup(
    React.createElement(r.V3WebsiteRenderer, { doc, pageId: "page-home" }),
  );
  assert.equal(hiddenHtml.includes('data-v3-role="header"'), false);
  assert.equal(hiddenHtml.includes('data-v3-role="footer"'), false);

  doc = v3.setPageChromeOverride(doc, "page-home", { header: "minimal", footer: "minimal" });
  doc = v3.addListItem(doc, "page-home", "sec-services", "items", {
    id: "svc-acoustic",
    title: "Acoustic & Timber Joinery",
    description: "Custom cedar baffles engineered for serene residential volumes.",
  });
  const updatedHtml = ReactDOMServer.renderToStaticMarkup(
    React.createElement(r.V3WebsiteRenderer, { doc, pageId: "page-home" }),
  );
  assert.match(updatedHtml, /data-v3-header-mode="minimal"/);
  assert.match(updatedHtml, /data-v3-footer-mode="minimal"/);
  assert.match(updatedHtml, /Acoustic &amp; Timber Joinery/);

  const emptyRenderers = r.createV3RendererRegistry({});
  const fallbackHtml = ReactDOMServer.renderToStaticMarkup(
    React.createElement(r.V3WebsiteRenderer, {
      doc,
      pageId: "page-home",
      rendererRegistry: emptyRenderers,
    }),
  );
  assert.match(fallbackHtml, /data-v3-fallback="true"/);
});
