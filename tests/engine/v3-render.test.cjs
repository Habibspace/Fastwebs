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

test("v3 render registry: covers all registered core renderer variants", () => {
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
    "core.header/floating-glass",
    "core.header/editorial-centered",
    "core.header/inset-frame",
    "core.header/editorial-strip",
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

test("mobile action bar updates preserve configuration, validate inputs, and support undo/redo", () => {
  const original = v3.createDemoStudioDocument();
  const { createV3History, commitV3History, undoV3History, redoV3History } = req("site/v3/editorHistory.js");
  const empty = v3.setMobileActionBar(original, null);
  const target = { type: "page", value: empty.pages[1].id };
  const config = { enabled: true, phoneAction: true, primaryLabel: "Plan a visit", primaryTarget: target };

  assert.equal(empty.chrome.mobileActionBar, undefined);
  assert.equal(v3.setMobileActionBar(empty, { ...config, primaryLabel: "x".repeat(121) }), empty);
  assert.equal(v3.setMobileActionBar(empty, { ...config, primaryTarget: { type: "page", value: null } }), empty);
  assert.ok(v3.setMobileActionBar(empty, { ...config, primaryLabel: "x".repeat(120) }).chrome.mobileActionBar);

  const active = commitV3History(createV3History(empty), (doc) => v3.setMobileActionBar(doc, config));
  assert.deepEqual(active.present.chrome.mobileActionBar, config);
  const hidden = commitV3History(active, (doc) => v3.setMobileActionBar(doc, {
    ...doc.chrome.mobileActionBar, enabled: false,
  }));
  assert.deepEqual(hidden.present.chrome.mobileActionBar, { ...config, enabled: false });
  assert.deepEqual(undoV3History(hidden).present.chrome.mobileActionBar, config);
  assert.deepEqual(redoV3History(undoV3History(hidden)).present.chrome.mobileActionBar, {
    ...config, enabled: false,
  });
  const shown = commitV3History(hidden, (doc) => v3.setMobileActionBar(doc, {
    ...doc.chrome.mobileActionBar, enabled: true,
  }));
  assert.deepEqual(shown.present.chrome.mobileActionBar, config);
  assert.deepEqual(shown.present.chrome.header, original.chrome.header);
});

test("mobile action renders a neutral Call label, an independent destination, and no empty bar", () => {
  const { V3WebsiteRenderer } = loadV3React();
  const renders = (doc) => ReactDOMServer.renderToStaticMarkup(React.createElement(V3WebsiteRenderer, { doc }));
  const cases = [
    req("templates/legal/v3Blueprint.js").createLegalWebsiteDocument,
    req("templates/smithdental/v3Blueprint.js").createSmithDentalWebsiteDocument,
    req("templates/restaurant/v3Blueprint.js").createRestaurantWebsiteDocument,
  ];
  for (const createDoc of cases) {
    const doc = createDoc();
    const base = doc.chrome.mobileActionBar;
    const action = (updated) => renders(updated).match(/data-v3-role="mobile-action-bar"[^>]*>([\s\S]*?)<\/div>/)?.[1];
    assert.match(action(doc), /href="tel:[^"]+"[^>]*>Call<\/a>/);
    assert.doesNotMatch(action(doc), /Call Studio/);
    const edited = v3.setMobileActionBar(doc, { ...base, phoneAction: false, primaryLabel: "Visit us",
      primaryTarget: { type: "url", value: "https://example.org/visit" } });
    assert.match(action(edited), /href="https:\/\/example\.org\/visit"[^>]*>Visit us<\/a>/);
    assert.doesNotMatch(action(edited), /href="tel:/);
    assert.equal(action(v3.setMobileActionBar(edited, { ...edited.chrome.mobileActionBar, enabled: false })), undefined);
    assert.equal(action(v3.setMobileActionBar(doc, null)), undefined);
    assert.equal(action(v3.setMobileActionBar(doc, { enabled: true })), undefined);
  }
});

test("four-column footer renders Follow only when there are valid visible social links", () => {
  const { V3WebsiteRenderer } = loadV3React();
  const doc = req("templates/legal/v3Blueprint.js").createLegalWebsiteDocument();
  const footer = doc.chrome.footer;
  const markup = (showSocials, instagram, columns = 4) => {
    const next = {
      ...doc,
      brand: { ...doc.brand, instagram, linkedin: "", facebook: "" },
      chrome: { ...doc.chrome, footer: { ...footer, options: { ...footer.options, columns, showSocials } } },
    };
    return ReactDOMServer.renderToStaticMarkup(React.createElement(V3WebsiteRenderer, { doc: next }))
      .match(/<footer[\s\S]*?<\/footer>/)?.[0];
  };
  const visible = markup(true, "haleandmercer");
  assert.match(visible, />Follow<\/h3>/);
  assert.match(visible, /href="https:\/\/www\.instagram\.com\/haleandmercer/);
  assert.match(visible, /lg:col-span-2/);
  for (const [enabled, handle] of [[false, "haleandmercer"], [true, ""], [true, "not a handle"]]) {
    const hidden = markup(enabled, handle);
    assert.equal(hidden, markup(enabled, handle, 3));
    assert.doesNotMatch(hidden, />Follow<\/h3>/);
    assert.doesNotMatch(hidden, /lg:col-span-2/);
    assert.match(hidden, /quickLinks\[/);
  }
});


for (const [type, variant, expectedHeading] of [
  ["core.features", "split-benefits", "Thoughtful service. Exceptional care."],
  ["core.process", "numbered-journey", "A simpler way forward."],
]) {
  test(`L1.1: ${type} integrates with Build, Studio, and SSR`, () => {
    const r = loadV3React();
    const { createStudioDocumentForComponent } = req("site/v3/studio/sampleData.js");
    const history = req("site/v3/editorHistory.js");
    const meta = v3.defaultV3Registry.getComponent(type);
    const schema = v3.defaultV3Registry.getVariant(type, variant);
    assert.equal(meta.tier, "core");
    assert.equal(meta.role, "body");
    assert.ok(r.CORE_V3_RENDERED_TYPES.includes(type));
    assert.ok(r.defaultV3RendererRegistry.hasRenderer(type, variant));
    const addable = v3.discoverBuildAddableSections(v3.defaultV3Registry, r.defaultV3RendererRegistry);
    assert.ok(addable.find((entry) => entry.type === type)?.variants.some((entry) => entry.variantId === variant));
    const list = schema.fields.find((field) => field.key === "items");
    assert.deepEqual([list.minItems, list.maxItems], [1, 6]);

    const { doc, pageId, sectionId } = createStudioDocumentForComponent(type, variant);
    const sections = (d) => d.pages.find((page) => page.id === pageId).sections;
    const section = (d) => sections(d).find((entry) => entry.id === sectionId);
    const render = (d) => ReactDOMServer.renderToStaticMarkup(React.createElement(r.V3WebsiteRenderer, { doc: d, pageId }));
    const option = (d, key, value) => v3.setSectionOption(d, pageId, sectionId, key, value);

    assert.equal(v3.parseWebsiteDocumentV3(doc).ok, true);
    assert.equal(section(doc).data.heading, expectedHeading);
    const html = render(doc);
    assert.ok(html.includes(`data-v3-section-variant="${variant}"`));
    for (const key of ["eyebrow", "heading", "description", "items[0].title", "items[0].description"]) {
      assert.ok(html.includes(`data-v3-field="${key}"`), `Missing field marker for ${key}`);
    }
    assert.match(html, /padding-block:var\(--v3-section-py\)/);
    assert.doesNotMatch(html, /data-v3-fallback="true"/);
    assert.doesNotMatch(render(option(doc, "showEyebrow", false)), /data-v3-field="eyebrow"/);
    assert.doesNotMatch(render(option(doc, "showIntro", false)), /data-v3-field="description"/);
    assert.match(render(v3.updateDesign(doc, { theme: "dark" })), /data-v3-theme="dark"/);
    assert.match(render(v3.setSectionStyle(doc, pageId, sectionId, { tone: "contrast" })), /data-v3-section-tone="contrast"/);

    const first = section(doc).data.items[0];
    const initial = history.createV3History(doc);
    const edited = history.commitV3History(initial, (d) =>
      v3.updateListItem(d, pageId, sectionId, "items", first.id, { title: "Updated entry" })
    );
    assert.match(render(edited.present), /Updated entry/);
    const undone = history.undoV3History(edited);
    assert.equal(section(undone.present).data.items[0].title, first.title);
    assert.equal(section(history.redoV3History(undone).present).data.items[0].title, "Updated entry");

    const original = section(doc).data.items;
    let next = v3.addListItem(doc, pageId, sectionId, "items", { id: "new-item", title: "New entry" });
    assert.equal(section(next).data.items.length, original.length + 1);
    next = v3.moveListItem(next, pageId, sectionId, "items", "new-item", -1);
    assert.equal(section(next).data.items[original.length - 1].id, "new-item");
    next = v3.removeListItem(next, pageId, sectionId, "items", "new-item");
    assert.deepEqual(section(next).data.items, original);
    assert.equal(v3.parseWebsiteDocumentV3(next).ok, true);

    const added = v3.addSection(doc, pageId, type, variant, {
      starterData: v3.buildStarterDataForVariant(type, variant),
    });
    const newSection = sections(added).at(-1);
    assert.notEqual(newSection.id, sectionId);
    assert.equal(newSection.data.heading, expectedHeading);
    assert.equal(v3.parseWebsiteDocumentV3(added).ok, true);
    assert.equal(sections(v3.removeSection(added, pageId, newSection.id)).length, sections(doc).length);

    if (type === "core.features") {
      assert.match(html, /data-v3-field="media"/);
      assert.match(html, /loading="lazy"/);
      assert.doesNotMatch(html, /group\/v3-media/);
      assert.doesNotMatch(html, /data-v3-benefit-number=/);
      assert.match(render(option(doc, "imagePosition", "right")), /lg:order-2/);
      assert.match(render(option(doc, "showNumbers", true)), /data-v3-benefit-number="1"/);

      const replaced = v3.updateSectionData(doc, pageId, sectionId, "media", {
        url: "/v3-assets/sections/gallery-villa-pool.jpg",
        alt: "Villa pool",
        focalPoint: { x: 0.25, y: 0.75 },
      });
      assert.match(render(replaced), /alt="Villa pool"/);
      assert.match(render(replaced), /object-position:25% 75%/);
    } else {
      assert.match(html, /data-v3-step-number="1"/);
      assert.match(html, /lg:grid-cols-4/);
      assert.match(html, /<ol[^>]+border-t/);
      assert.doesNotMatch(render(option(doc, "showRule", false)), /<ol[^>]+border-t/);
      assert.doesNotMatch(render(option(doc, "showNumbers", false)), /data-v3-step-number=/);
      assert.match(render(option(doc, "columns", 3)), /lg:grid-cols-3/);

      const reordered = v3.moveListItem(doc, pageId, sectionId, "items", first.id, 1);
      assert.match(render(reordered), new RegExp(`data-v3-item-id="${first.id}"[^>]*><span[^>]*data-v3-step-number="2"`));
      const one = original.slice(1).reduce(
        (d, item) => v3.removeListItem(d, pageId, sectionId, "items", item.id),
        doc,
      );
      assert.equal(section(one).data.items.length, 1);
      assert.doesNotMatch(render(one), /(?:sm|lg):grid-cols-[234]/);
      assert.equal(v3.removeListItem(one, pageId, sectionId, "items", first.id), one);
    }
  });
}

function loadL12Section(type, variant, listKey, bounds) {
  const r = loadV3React();
  const { createStudioDocumentForComponent } = req("site/v3/studio/sampleData.js");
  const { doc, pageId, sectionId } = createStudioDocumentForComponent(type, variant);
  const schema = v3.defaultV3Registry.getVariant(type, variant);
  const component = v3.defaultV3Registry.getComponent(type);
  assert.deepEqual([component.tier, component.role], ["core", "body"]);
  assert.ok(r.CORE_V3_RENDERED_TYPES.includes(type));
  assert.ok(r.defaultV3RendererRegistry.hasRenderer(type, variant));
  assert.ok(v3.discoverBuildAddableSections(v3.defaultV3Registry, r.defaultV3RendererRegistry)
    .find((entry) => entry.type === type)?.variants.some((entry) => entry.variantId === variant));
  const list = schema.fields.find((field) => field.key === listKey);
  assert.deepEqual([list.minItems, list.maxItems], bounds);
  const render = (d) => ReactDOMServer.renderToStaticMarkup(React.createElement(r.V3WebsiteRenderer, { doc: d, pageId }));
  const items = (d) => d.pages.find((page) => page.id === pageId)
    .sections.find((entry) => entry.id === sectionId).data[listKey];
  const option = (d, key, value) => v3.setSectionOption(d, pageId, sectionId, key, value);
  assert.equal(v3.parseWebsiteDocumentV3(doc).ok, true);
  const html = render(doc);
  assert.match(html, /padding-block:var\(--v3-section-py\)/);
  assert.doesNotMatch(html, /data-v3-fallback="true"/);
  assert.doesNotMatch(render(option(doc, "showEyebrow", false)), /data-v3-field="eyebrow"/);
  assert.doesNotMatch(render(option(doc, "showIntro", false)), /data-v3-field="description"/);
  assert.match(render(v3.updateDesign(doc, { theme: "dark" })), /data-v3-theme="dark"/);
  assert.match(render(v3.setSectionStyle(doc, pageId, sectionId, { tone: "contrast" })), /data-v3-section-tone="contrast"/);
  return { doc, pageId, sectionId, schema, render, html, option, items };
}

test("L1.2: curated packages use editable repeatable content and bounded, tone-aware highlights", () => {
  const { doc, pageId, sectionId, schema, render, html, option, items } =
    loadL12Section("core.pricing", "curated-packages", "items", [1, 4]);
  const markedFields = [
    "eyebrow", "heading", "description", "items[0].title", "items[0].price",
    "items[0].description", "items[0].features", "items[0].ctaLabel", "items[1].badge",
  ];
  for (const key of markedFields) assert.ok(html.includes('data-v3-field="' + key + '"'), key);
  assert.equal(schema.fields.find((field) => field.key === "items").itemFields.find((field) => field.key === "ctaLink").kind, "link");
  assert.match(html, /data-v3-item-id="package-signature" data-v3-pricing-featured="true"[^>]*bg-\[var\(--v3-primary\)\][^>]*text-\[var\(--v3-on-primary\)\]/);
  assert.match(html, /md:grid-cols-2 lg:grid-cols-3/);
  assert.match(html, /href="\/practice"[^>]*data-v3-field="items\[0\]\.ctaLabel"/);
  for (const highlight of ["none", "fourth"]) {
    assert.doesNotMatch(render(option(doc, "highlightPackage", highlight)), /data-v3-pricing-featured/);
  }
  assert.match(render(option(doc, "highlightPackage", "first")), /data-v3-item-id="package-essential" data-v3-pricing-featured="true"/);
  assert.doesNotMatch(render(option(doc, "showFeatures", false)), /data-v3-field="items\[\d+\]\.features"/);
  assert.doesNotMatch(render(option(doc, "showBadges", false)), /data-v3-field="items\[\d+\]\.badge"/);

  const firstId = items(doc)[0].id;
  const edited = v3.updateListItem(doc, pageId, sectionId, "items", firstId, {
    price: "From £250",
    priceSuffix: "/ session",
    features: "  Tailored plan  \r\n\r\n   \n   Follow-up  ",
    ctaLabel: "Ask about this package",
    ctaLink: { type: "email", value: "studio@example.com" },
  });
  const editedHtml = render(edited);
  assert.match(editedHtml, /data-v3-field="items\[0\]\.price"[^>]*>From £250<\/span>/);
  assert.match(editedHtml, /data-v3-field="items\[0\]\.priceSuffix"[^>]*>\/ session<\/span>/);
  assert.match(editedHtml, /href="mailto:studio@example\.com"[^>]*data-v3-field="items\[0\]\.ctaLabel"[^>]*><span[^>]*>Ask about this package/);
  const featureBlock = editedHtml.match(/data-v3-field="items\[0\]\.features"[^>]*>([\s\S]*?)<\/ul>/)?.[1];
  assert.equal(featureBlock?.match(/<li /g)?.length, 2);
  assert.match(featureBlock, />Tailored plan<\/span>/);
  assert.match(featureBlock, />Follow-up<\/span>/);
  const moved = v3.moveListItem(edited, pageId, sectionId, "items", firstId, 1);
  assert.match(render(moved), /data-v3-item-id="package-essential" data-v3-pricing-featured="true"/);
  assert.match(render(moved), /href="mailto:studio@example\.com"[^>]*data-v3-field="items\[1\]\.ctaLabel"/);
  const four = v3.addListItem(moved, pageId, sectionId, "items", { id: "package-new", title: "New", price: "Custom quote" });
  assert.match(render(option(four, "columns", 4)), /lg:grid-cols-4/);
  assert.equal(v3.addListItem(four, pageId, sectionId, "items", { title: "Extra", price: "$1" }), four);
  const one = items(four).slice(1).reduce(
    (d, item) => v3.removeListItem(d, pageId, sectionId, "items", item.id), four,
  );
  assert.equal(items(one).length, 1);
  assert.doesNotMatch(render(one), /md:grid-cols-2|data-v3-pricing-featured/);
  assert.equal(v3.removeListItem(one, pageId, sectionId, "items", items(one)[0].id), one);
  assert.equal(v3.parseWebsiteDocumentV3(one).ok, true);
});

test("L1.2: editorial case study uses shared media, action, and detail controls", () => {
  const { doc, pageId, sectionId, schema, render, html, option, items } =
    loadL12Section("core.project", "editorial-case-study", "details", [0, 6]);
  for (const key of ["eyebrow", "heading", "description", "media", "details[0].label", "details[0].value", "ctaLabel"]) {
    assert.ok(html.includes('data-v3-field="' + key + '"'), key);
  }
  assert.match(html, /aspect-video[^>]*group\/v3-media[^>]*data-v3-field="media"/);
  assert.match(html, /motion-safe:transition-transform .*motion-safe:group-hover\/v3-media:scale-\[1\.02\]/);
  assert.match(html, /alt="Modern villa beside a courtyard swimming pool" loading="lazy"/);
  assert.match(render(option(doc, "imageRatio", "landscape")), /aspect-\[4\/3\][^>]*data-v3-field="media"/);
  assert.doesNotMatch(html, /data-v3-field="caption"/);
  assert.match(render(option(doc, "showCaption", true)), /<figcaption data-v3-field="caption"/);
  assert.match(html, /href="\/practice"[^>]*motion-safe:active:scale-\[0\.98\][^>]*data-v3-field="ctaLabel" data-button-slot="cta"/);
  const { V3WebsiteRenderer } = loadV3React();
  const editorHtml = ReactDOMServer.renderToStaticMarkup(
    React.createElement(V3WebsiteRenderer, { doc, pageId, interactive: false }),
  );
  assert.doesNotMatch(editorHtml, /motion-safe:active:scale-\[0\.98\]/);
  assert.ok(schema.buttons.some((button) => button.id === "cta" && button.labelKey === "ctaLabel"));
  const styled = v3.setButtonConfig(doc, pageId, sectionId, "cta", {
    style: "solid", shape: "pill", link: { type: "email", value: "projects@example.com" },
  });
  assert.match(render(styled), /href="mailto:projects@example\.com"[^>]*rounded-full[^>]*data-button-slot="cta"/);
  assert.equal(v3.parseWebsiteDocumentV3(styled).ok, true);
  assert.doesNotMatch(render(v3.updateSectionData(doc, pageId, sectionId, "ctaLabel", "")), /data-button-slot="cta"/);

  const media = v3.updateSectionData(doc, pageId, sectionId, "media", {
    url: "/v3-assets/sections/about-narrative-courtyard.jpg",
    alt: "Courtyard detail",
    focalPoint: { x: 0.3, y: 0.7 },
  });
  assert.match(render(media), /alt="Courtyard detail"[^>]*object-position:30% 70%/);
  assert.match(html, /lg:grid-cols-\[minmax\(0,65fr\)_minmax\(0,35fr\)\]/);
  const hidden = render(option(doc, "showDetails", false));
  assert.doesNotMatch(hidden, /65fr|<dl|data-v3-field="details\[/);

  const added = v3.addListItem(doc, pageId, sectionId, "details", { id: "project-area", label: "Area", value: "200 m²" });
  const moved = v3.moveListItem(added, pageId, sectionId, "details", "project-area", -1);
  assert.equal(items(moved)[2].id, "project-area");
  const edited = v3.updateListItem(moved, pageId, sectionId, "details", "project-area", { value: "225 m²" });
  assert.match(render(edited), /data-v3-field="details\[2\]\.value"[^>]*>225 m²<\/dd>/);
  const empty = items(edited).reduce(
    (d, item) => v3.removeListItem(d, pageId, sectionId, "details", item.id), edited,
  );
  assert.equal(items(empty).length, 0);
  assert.doesNotMatch(render(empty), /65fr|<dl|data-v3-field="details\[/);
  assert.equal(v3.parseWebsiteDocumentV3(empty).ok, true);
});

test("L1.3: core.team/editorial-portraits integrates with schemas, switching, options, links, and SSR", () => {
  const r = loadV3React();
  const { createStudioDocumentForComponent } = req("site/v3/studio/sampleData.js");
  const history = req("site/v3/editorHistory.js");
  const meta = v3.defaultV3Registry.getComponent("core.team");
  const schema = v3.defaultV3Registry.getVariant("core.team", "editorial-portraits");
  assert.deepEqual([meta.tier, meta.role], ["core", "body"]);
  assert.ok(r.CORE_V3_RENDERED_TYPES.includes("core.team"));
  assert.ok(r.defaultV3RendererRegistry.hasRenderer("core.team", "editorial-portraits"));
  assert.ok(r.defaultV3RendererRegistry.hasRenderer("core.team", "cards"));
  assert.ok(
    v3.discoverBuildAddableSections(v3.defaultV3Registry, r.defaultV3RendererRegistry)
      .find((entry) => entry.type === "core.team")?.variants.some((entry) => entry.variantId === "editorial-portraits"),
  );
  const list = schema.fields.find((field) => field.key === "items");
  assert.deepEqual([list.minItems, list.maxItems], [1, 12]);

  const { doc, pageId, sectionId } = createStudioDocumentForComponent("core.team", "editorial-portraits");
  const section = (d) => d.pages.find((page) => page.id === pageId).sections.find((entry) => entry.id === sectionId);
  const render = (d) => ReactDOMServer.renderToStaticMarkup(React.createElement(r.V3WebsiteRenderer, { doc: d, pageId }));
  const option = (d, key, value) => v3.setSectionOption(d, pageId, sectionId, key, value);

  assert.equal(v3.parseWebsiteDocumentV3(doc).ok, true);
  assert.equal(section(doc).data.eyebrow, "THE PEOPLE BEHIND OUR WORK");
  assert.equal(section(doc).data.heading, "Expertise with a human touch.");
  assert.equal(section(doc).data.intro, "Different perspectives. Shared values. A commitment to exceptional work.");
  assert.deepEqual(
    section(doc).data.items.map((item) => [item.name, item.role]),
    [
      ["Olivia Bennett", "Founder & Director"],
      ["Daniel Morgan", "Senior Specialist"],
      ["Sophia Ellis", "Client Experience"],
    ],
  );
  for (const item of section(doc).data.items) {
    const assetPath = path.join(ROOT, "public", item.image.url.replace(/^\//, ""));
    assert.equal(fs.existsSync(assetPath), true, `Missing local asset ${assetPath}`);
  }

  const html = render(doc);
  assert.match(html, /data-v3-section-variant="editorial-portraits"/);
  assert.match(html, /motion-safe:transition-transform .*motion-safe:group-hover\/v3-media:scale-\[1\.02\]/);
  assert.match(html, /padding-block:var\(--v3-section-py\)/);
  assert.doesNotMatch(html, /data-v3-fallback="true"/);
  for (const key of ["eyebrow", "heading", "intro", "items[0].image", "items[0].name", "items[0].role", "items[0].link", "items[0].linkLabel"]) {
    assert.ok(html.includes(`data-v3-field="${key}"`), `Missing field marker for ${key}`);
  }
  assert.match(html, /aspect-\[3\/4\]/);
  assert.match(html, /md:grid-cols-2 lg:grid-cols-3/);
  assert.doesNotMatch(html, /data-v3-field="items\[0\]\.bio"/);
  assert.doesNotMatch(html, /data-v3-field="items\[0\]\.indexLabel"/);

  assert.doesNotMatch(render(option(doc, "showEyebrow", false)), /data-v3-field="eyebrow"/);
  assert.doesNotMatch(render(option(doc, "showIntro", false)), /data-v3-field="intro"/);
  assert.doesNotMatch(render(option(doc, "showPhotos", false)), /<img|data-v3-field="items\[\d+\]\.image"/);
  assert.match(render(option(doc, "showBio", true)), /data-v3-field="items\[0\]\.bio"/);
  assert.match(render(option(doc, "showItemNumbers", true)), /data-v3-field="items\[0\]\.indexLabel"[^>]*>01<\/span>/);
  assert.doesNotMatch(render(option(doc, "showLinks", false)), /data-v3-field="items\[\d+\]\.link"/);
  assert.match(render(option(doc, "aspectRatio", "portrait")), /aspect-\[4\/5\]/);
  assert.match(render(option(doc, "aspectRatio", "square")), /aspect-square/);
  assert.match(render(option(doc, "aspectRatio", "landscape")), /aspect-\[4\/3\]/);
  assert.match(render(option(doc, "columns", 2)), /md:grid-cols-2(?!\s+lg:grid-cols-3)/);
  assert.doesNotMatch(render(option(doc, "columns", 4)), /lg:grid-cols-4/);
  const fourMembers = v3.addListItem(doc, pageId, sectionId, "items", {
    id: "team-four",
    name: "Marcus Shaw",
    role: "Consultant",
  });
  assert.match(
    render(v3.setSectionOption(fourMembers, pageId, sectionId, "columns", 4)),
    /sm:grid-cols-2 lg:grid-cols-4/,
  );

  assert.match(render(v3.updateDesign(doc, { theme: "dark" })), /data-v3-theme="dark"/);
  assert.match(render(v3.setSectionStyle(doc, pageId, sectionId, { tone: "contrast" })), /data-v3-section-tone="contrast"/);

  // Safe links: schema rejects unsafe URLs and renderer omits anchors for unsafe/unresolved links
  assert.equal(
    v3.updateListItem(doc, pageId, sectionId, "items", section(doc).data.items[0].id, {
      link: { type: "url", value: "javascript:alert(1)" },
    }),
    doc,
  );
  const rawUnsafe = structuredClone(doc);
  rawUnsafe.pages[0].sections[0].data.items[0].link = { type: "url", value: "javascript:alert(1)" };
  assert.doesNotMatch(render(rawUnsafe), /data-v3-field="items\[0\]\.link"/);

  // List operations, minItems=1 guard, bounded single-member column grid, and undo/redo
  const first = section(doc).data.items[0];
  const edited = history.commitV3History(history.createV3History(doc), (d) =>
    v3.updateListItem(d, pageId, sectionId, "items", first.id, { name: "Olivia B." }),
  );
  assert.match(render(edited.present), /Olivia B\./);
  assert.equal(section(history.undoV3History(edited).present).data.items[0].name, "Olivia Bennett");

  let mutated = v3.addListItem(doc, pageId, sectionId, "items", {
    id: "team-new",
    name: "Noah Vance",
    role: "Associate",
  });
  assert.equal(section(mutated).data.items.length, 4);
  mutated = v3.moveListItem(mutated, pageId, sectionId, "items", "team-new", -1);
  assert.equal(section(mutated).data.items[2].id, "team-new");
  const single = section(doc).data.items.slice(1).reduce(
    (d, item) => v3.removeListItem(d, pageId, sectionId, "items", item.id),
    doc,
  );
  assert.equal(section(single).data.items.length, 1);
  assert.doesNotMatch(render(single), /(?:sm|md|lg):grid-cols-[234]/);
  assert.equal(v3.removeListItem(single, pageId, sectionId, "items", first.id), single);

  // Variant switching: cards <-> editorial-portraits preserves compatible data
  const cardsBundle = createStudioDocumentForComponent("core.team", "cards");
  const switchedToEditorial = v3.changeVariant(
    cardsBundle.doc,
    cardsBundle.pageId,
    cardsBundle.sectionId,
    "editorial-portraits",
    { starterData: v3.buildStarterDataForVariant("core.team", "editorial-portraits") },
  );
  const switchedSec = switchedToEditorial.pages[0].sections[0];
  assert.equal(switchedSec.variant, "editorial-portraits");
  assert.equal(switchedSec.data.heading, "Meet the principals");
  assert.equal(switchedSec.data.items[0].name, "Clara Bennett");
  assert.equal(v3.parseWebsiteDocumentV3(switchedToEditorial).ok, true);

  const switchedBack = v3.changeVariant(doc, pageId, sectionId, "cards", {
    starterData: v3.buildStarterDataForVariant("core.team", "cards"),
  });
  assert.equal(switchedBack.pages[0].sections[0].variant, "cards");
  assert.equal(switchedBack.pages[0].sections[0].data.heading, "Expertise with a human touch.");
  assert.equal(switchedBack.pages[0].sections[0].data.items[0].name, "Olivia Bennett");
  assert.match(
    ReactDOMServer.renderToStaticMarkup(React.createElement(r.V3WebsiteRenderer, { doc: switchedBack, pageId })),
    /data-v3-section-variant="cards"/,
  );
});

test("L1.3: core.testimonials/review-grid integrates with schemas, ratings, migration, and SSR", () => {
  const r = loadV3React();
  const { createStudioDocumentForComponent } = req("site/v3/studio/sampleData.js");
  const meta = v3.defaultV3Registry.getComponent("core.testimonials");
  const schema = v3.defaultV3Registry.getVariant("core.testimonials", "review-grid");
  assert.deepEqual([meta.tier, meta.role], ["core", "body"]);
  assert.ok(r.CORE_V3_RENDERED_TYPES.includes("core.testimonials"));
  assert.ok(r.defaultV3RendererRegistry.hasRenderer("core.testimonials", "review-grid"));
  assert.ok(r.defaultV3RendererRegistry.hasRenderer("core.testimonials", "signature-quote"));
  assert.ok(r.defaultV3RendererRegistry.hasRenderer("core.testimonials", "editorial-voices"));
  assert.ok(
    v3.discoverBuildAddableSections(v3.defaultV3Registry, r.defaultV3RendererRegistry)
      .find((entry) => entry.type === "core.testimonials")?.variants.some((entry) => entry.variantId === "review-grid"),
  );
  const list = schema.fields.find((field) => field.key === "items");
  assert.deepEqual([list.minItems, list.maxItems], [1, 12]);

  const { doc, pageId, sectionId } = createStudioDocumentForComponent("core.testimonials", "review-grid");
  const section = (d) => d.pages.find((page) => page.id === pageId).sections.find((entry) => entry.id === sectionId);
  const render = (d) => ReactDOMServer.renderToStaticMarkup(React.createElement(r.V3WebsiteRenderer, { doc: d, pageId }));
  const option = (d, key, value) => v3.setSectionOption(d, pageId, sectionId, key, value);

  assert.equal(v3.parseWebsiteDocumentV3(doc).ok, true);
  assert.equal(section(doc).data.eyebrow, "CLIENT EXPERIENCES");
  assert.equal(section(doc).data.heading, "Good work. Lasting relationships.");
  assert.deepEqual(
    section(doc).data.items.map((item) => [item.author, item.role, item.rating]),
    [
      ["Charlotte M.", "Private client", "5"],
      ["James R.", "Business owner", "5"],
      ["Amelia T.", "Private client", "4"],
      ["William S.", "Returning client", "5"],
    ],
  );

  const html = render(doc);
  assert.match(html, /data-v3-section-variant="review-grid"/);
  assert.match(html, /padding-block:var\(--v3-section-py\)/);
  assert.doesNotMatch(html, /data-v3-fallback="true"/);
  for (const key of ["eyebrow", "heading", "items[0].rating", "items[0].quote", "items[0].author", "items[0].role"]) {
    assert.ok(html.includes(`data-v3-field="${key}"`), `Missing field marker for ${key}`);
  }
  assert.match(html, /role="img" aria-label="5 out of 5 stars"/);
  assert.match(html, /role="img" aria-label="4 out of 5 stars"/);
  assert.match(html, /<svg[^>]*aria-hidden="true"/);
  assert.match(html, /md:grid-cols-2/);
  assert.doesNotMatch(html, /data-v3-field="items\[\d+\]\.portrait"/);
  assert.doesNotMatch(html, /data-v3-field="items\[\d+\]\.indexLabel"/);

  // Intro option & visibility toggles
  const withIntro = v3.updateSectionData(doc, pageId, sectionId, "intro", "Words from clients who worked with our practice.");
  assert.match(render(withIntro), /data-v3-field="intro"/);
  assert.doesNotMatch(render(option(withIntro, "showIntro", false)), /data-v3-field="intro"/);
  assert.doesNotMatch(render(option(doc, "showEyebrow", false)), /data-v3-field="eyebrow"/);
  assert.doesNotMatch(render(option(doc, "showRatings", false)), /data-v3-rating=/);
  assert.doesNotMatch(render(option(doc, "showRole", false)), /data-v3-field="items\[\d+\]\.role"/);
  assert.match(render(option(doc, "showItemNumbers", true)), /data-v3-field="items\[0\]\.indexLabel"[^>]*>01<\/span>/);
  assert.match(render(option(doc, "columns", 3)), /md:grid-cols-2 lg:grid-cols-3/);

  const withPortrait = v3.updateListItem(doc, pageId, sectionId, "items", "review-1", {
    portrait: {
      url: "/v3-assets/sections/testimonial-founder-portrait.jpg",
      alt: "Portrait of Charlotte M.",
      focalPoint: { x: 0.5, y: 0.25 },
    },
  });
  assert.doesNotMatch(render(withPortrait), /data-v3-field="items\[0\]\.portrait"/);
  assert.match(render(option(withPortrait, "showPortrait", true)), /data-v3-field="items\[0\]\.portrait"><img[^>]*alt="Portrait of Charlotte M\." loading="lazy"/);

  // Invalid ratings must never render stars
  for (const badRating of ["0", "6", "4.5", "excellent", ""]) {
    const invalidDoc = v3.updateListItem(doc, pageId, sectionId, "items", "review-1", { rating: badRating });
    const firstCard = render(invalidDoc).match(/data-v3-item-id="review-1"[\s\S]*?<\/article>/)?.[0] ?? "";
    assert.doesNotMatch(firstCard, /data-v3-rating=|<svg/, `Invalid rating "${badRating}" rendered stars`);
  }

  // Single review bounds grid to 1 column and enforces minItems=1
  const one = section(doc).data.items.slice(1).reduce(
    (d, item) => v3.removeListItem(d, pageId, sectionId, "items", item.id),
    doc,
  );
  assert.equal(section(one).data.items.length, 1);
  assert.doesNotMatch(render(one), /(?:md|lg):grid-cols-[23]/);
  assert.equal(v3.removeListItem(one, pageId, sectionId, "items", "review-1"), one);

  // Dark theme & contrast tone
  assert.match(render(v3.updateDesign(doc, { theme: "dark" })), /data-v3-theme="dark"/);
  assert.match(render(v3.setSectionStyle(doc, pageId, sectionId, { tone: "contrast" })), /data-v3-section-tone="contrast"/);

  // Variant migration: signature-quote -> review-grid preserves content without inventing a rating
  const quoteBundle = createStudioDocumentForComponent("core.testimonials", "signature-quote");
  const migratedFromQuote = v3.changeVariant(
    quoteBundle.doc,
    quoteBundle.pageId,
    quoteBundle.sectionId,
    "review-grid",
    { starterData: v3.buildStarterDataForVariant("core.testimonials", "review-grid") },
  );
  const migratedSec = migratedFromQuote.pages[0].sections[0];
  assert.equal(migratedSec.variant, "review-grid");
  assert.equal(migratedSec.data.heading, "Good work. Lasting relationships.");
  assert.equal(migratedSec.data.items.length, 1);
  assert.equal(migratedSec.data.items[0].quote, quoteBundle.doc.pages[0].sections[0].data.quote);
  assert.equal(migratedSec.data.items[0].author, quoteBundle.doc.pages[0].sections[0].data.author);
  assert.equal(migratedSec.data.items[0].rating, undefined);
  assert.equal(v3.parseWebsiteDocumentV3(migratedFromQuote).ok, true);
  assert.doesNotMatch(
    ReactDOMServer.renderToStaticMarkup(
      React.createElement(r.V3WebsiteRenderer, { doc: migratedFromQuote, pageId: quoteBundle.pageId }),
    ),
    /data-v3-rating=/,
  );

  // editorial-voices -> review-grid preserves existing list and heading
  const voicesBundle = createStudioDocumentForComponent("core.testimonials", "editorial-voices");
  const migratedFromVoices = v3.changeVariant(
    voicesBundle.doc,
    voicesBundle.pageId,
    voicesBundle.sectionId,
    "review-grid",
    { starterData: v3.buildStarterDataForVariant("core.testimonials", "review-grid") },
  );
  assert.equal(migratedFromVoices.pages[0].sections[0].data.heading, voicesBundle.doc.pages[0].sections[0].data.heading);
  assert.equal(migratedFromVoices.pages[0].sections[0].data.items.length, voicesBundle.doc.pages[0].sections[0].data.items.length);
  assert.equal(v3.parseWebsiteDocumentV3(migratedFromVoices).ok, true);
});



test("L1.4 editorial FAQ keeps existing answers and exposes accessible disclosures", () => {
  const { doc, pageId, sectionId, html, render, option, items } =
    loadL12Section("core.faq", "editorial-accordion", "items", [1, 20]);
  assert.match(html, /data-v3-field="intro"/);
  assert.match(html, /aria-expanded="true" aria-controls="sec-studio-faq-start-panel"/);
  assert.match(html, /aria-expanded="false" aria-controls="sec-studio-faq-quote-panel"/);
  assert.match(html, /id="sec-studio-faq-quote-panel" hidden="" data-v3-field="items\[1\]\.answer"/);
  assert.doesNotMatch(html, /data-v3-field="items\[0\]\.indexLabel"/);
  assert.match(render(option(doc, "showItemNumbers", true)), /data-v3-field="items\[0\]\.indexLabel"/);
  const first = items(doc)[0];
  const edited = v3.updateListItem(doc, pageId, sectionId, "items", first.id, { answer: "A revised answer." });
  assert.match(render(edited), /A revised answer\./);
  const legacy = req("site/v3/studio/sampleData.js").createStudioDocumentForComponent("core.faq", "accordion");
  const upgraded = v3.changeVariant(legacy.doc, legacy.pageId, legacy.sectionId, "editorial-accordion", {
    starterData: v3.buildStarterDataForVariant("core.faq", "editorial-accordion"),
  });
  assert.deepEqual(upgraded.pages[0].sections[0].data.items, legacy.doc.pages[0].sections[0].data.items);
  assert.equal(v3.parseWebsiteDocumentV3(upgraded).ok, true);
});

test("L1.4 editorial contact reuses shared rows, safe links, media and button controls", () => {
  const { doc, pageId, sectionId, html, render, option, items } =
    loadL12Section("core.contact", "editorial-contact", "contactRows", [0, 16]);
  assert.match(html, /data-v3-field="body"/);
  assert.match(html, /href="mailto:studio@alderarchitecture\.example"/);
  assert.match(html, /href="tel:\+15035550148"/);
  assert.match(html, /data-v3-field="brand\.email"/);
  assert.match(html, /data-v3-field="brand\.hours"/);
  assert.doesNotMatch(html, /<form|data-v3-field="media"/);
  const update = (d, key, val) => v3.updateSectionData(d, pageId, sectionId, key, val);
  const photographed = update(doc, "media", {
    url: "/v3-assets/sections/portfolio-service-spatial.jpg", alt: "Studio model",
  });
  assert.match(render(photographed), /alt="Studio model" loading="lazy"/);
  assert.doesNotMatch(render(option(photographed, "showPhoto", false)), /alt="Studio model"/);
  const withButton = v3.setButtonConfig(update(doc, "ctaLabel", "Make an enquiry"), pageId, sectionId, "cta", {
    link: { type: "email", value: "studio@example.com" },
  });
  assert.match(render(withButton), /href="mailto:studio@example\.com"[^>]*data-button-slot="cta"/);
  assert.match(render(withButton), /<a [^>]*motion-safe:active:scale-\[0\.98\][^>]*data-button-slot="cta"/);
  const withRow = v3.addListItem(doc, pageId, sectionId, "contactRows", {
    id: "row-visit", source: "custom", label: "Visits", value: "By appointment",
  });
  assert.match(render(withRow), /By appointment/);
  const empty = items(withRow).reduce(
    (d, row) => v3.removeListItem(d, pageId, sectionId, "contactRows", row.id), withRow,
  );
  assert.deepEqual(items(empty), []);
  assert.doesNotMatch(render(empty), /<dl|href="tel:/);
  assert.equal(v3.parseWebsiteDocumentV3(empty).ok, true);
  const switched = v3.changeVariant(withRow, pageId, sectionId, "studio-directory", {
    starterData: v3.buildStarterDataForVariant("core.contact", "studio-directory"),
  });
  assert.deepEqual(items(switched), items(withRow));
  assert.equal(v3.parseWebsiteDocumentV3(switched).ok, true);
});

test("menu category headings target stable group anchors, not individual category fields", () => {
  const { V3WebsiteRenderer } = loadV3React();
  const { createStudioDocumentForComponent } = req("site/v3/studio/sampleData.js");
  const { doc, pageId, sectionId } = createStudioDocumentForComponent("industry.menu", "categories");
  const next = v3.updateSectionData(doc, pageId, sectionId, "items", [
    { id: "soup", category: "Starters", name: "Soup" },
    { id: "cake", category: "Desserts", name: "Cake" },
    { id: "salad", category: "Starters", name: "Salad" },
  ]);
  const html = ReactDOMServer.renderToStaticMarkup(React.createElement(V3WebsiteRenderer, { doc: next, pageId }));
  assert.match(html, /data-v3-field="menuCategory\.soup"[^>]*>Starters<\/h3>/);
  assert.match(html, /data-v3-field="menuCategory\.cake"[^>]*>Desserts<\/h3>/);
  assert.doesNotMatch(html, /menuCategory\.salad|items\[0\]\.category/);
  assert.match(html, /data-v3-field="items\[2\]\.name"[^>]*>Salad/);
});

test("motion: only opted-in visitor body sections get visible, inactive entrance targets", () => {
  const { V3WebsiteRenderer } = loadV3React();
  const { createStudioDocumentForComponent } = req("site/v3/studio/sampleData.js");
  const { doc, pageId, sectionId } = createStudioDocumentForComponent("core.faq", "accordion");
  const render = (d, props = {}) => ReactDOMServer.renderToStaticMarkup(
    React.createElement(V3WebsiteRenderer, { doc: d, pageId, ...props }),
  );
  assert.equal(render(doc), render(doc, { visitorEntrances: true }));
  const withMotion = v3.setSectionMotion(doc, pageId, sectionId, "fade-up");
  const visitor = render(withMotion, { visitorEntrances: true });
  assert.match(visitor, /data-v3-entrance="fade-up" data-v3-entrance-id="sec-studio"/);
  assert.match(visitor, /data-v3-field="items\[0\]\.question"/);
  assert.doesNotMatch(visitor, /data-v3-entrance-running/);
  assert.equal(render(withMotion), render(doc));
  assert.doesNotMatch(render(withMotion, { visitorEntrances: true, interactive: false }), /data-v3-entrance=/);
  assert.doesNotMatch(render(withMotion, { visitorEntrances: true, selectable: true, onSelectSection() {} }), /data-v3-entrance=/);
});

test("motion: Stagger renders four marked siblings and starts inactive for visitors", () => {
  const { V3WebsiteRenderer } = loadV3React();
  const { createStudioDocumentForComponent } = req("site/v3/studio/sampleData.js");
  const { doc, pageId, sectionId } = createStudioDocumentForComponent("core.process", "numbered-journey");
  const process = doc.pages.find((p) => p.id === pageId).sections.find((x) => x.id === sectionId);
  process.data.items.push({ id: "fifth-step", title: "Fifth step" }, { id: "sixth-step", title: "Sixth step" });
  const render = (d, props = {}) => ReactDOMServer.renderToStaticMarkup(
    React.createElement(V3WebsiteRenderer, { doc: d, pageId, ...props }),
  );
  const stagger = v3.setSectionMotion(doc, pageId, sectionId, "stagger");
  const html = render(stagger, { visitorEntrances: true });
  assert.match(html, /data-v3-entrance="stagger"/);
  assert.equal((html.match(/<li[^>]+data-v3-stagger-item=""/g) ?? []).length, 4);
  assert.match(html, /<li data-v3-item-id="fifth-step" class=/);
  assert.match(html, /<li data-v3-item-id="sixth-step" class=/);
  assert.doesNotMatch(html, /data-v3-entrance-running/);
  assert.doesNotMatch(render(doc, { visitorEntrances: true }), /data-v3-entrance=|data-v3-stagger-item/);
  assert.doesNotMatch(render(stagger, { visitorEntrances: true, selectable: true }), /data-v3-entrance=/);
  assert.doesNotMatch(render(stagger), /data-v3-entrance=/);
});

for (const [type, variant, preset] of [
  ["core.faq", "accordion", "fade-up"],
  ["core.process", "numbered-journey", "stagger"],
]) {
  test(`motion control: Build Style dispatches an undoable ${preset} update`, () => {
    loadV3React();
    const { SchemaSectionStyleEditor } = require(path.join(tempCompileDir, "site/v3/studio/SchemaSectionControls.js"));
    const { createStudioDocumentForComponent } = req("site/v3/studio/sampleData.js");
    const { loadWebsite, saveWebsite } = req("site/editor/websiteStorage.js");
    const { doc, pageId, sectionId } = createStudioDocumentForComponent(type, variant);
    const section = (d) => d.pages.find((p) => p.id === pageId).sections.find((s) => s.id === sectionId);
    let history = v3.createV3History(doc);
    const selectFrom = (settings = {}) => {
      const tree = SchemaSectionStyleEditor({
        pageId, section: section(history.present), role: "body", showEntrance: true,
        commit(update, key) {
          assert.equal(key, null);
          history = v3.commitV3History(history, update, key);
        },
        ...settings,
      });
      const label = React.Children.toArray(tree.props.children).find((child) => child.type === "label");
      return label?.props.children[1];
    };

    assert.equal(selectFrom({ showEntrance: false }), undefined);
    assert.equal(selectFrom({ role: "header", section: doc.chrome.header }), undefined);
    assert.equal(selectFrom({ role: "footer", section: doc.chrome.footer }), undefined);
    assert.equal(selectFrom().props.value, "none");
    const options = [["none", "None"], ["fade-in", "Fade in"], ["fade-up", "Fade up"]];
    if (preset === "stagger") options.push(["stagger", "Stagger"]);
    assert.deepEqual(React.Children.toArray(selectFrom().props.children).map((option) =>
      [option.props.value, option.props.children],
    ), options);
    const select = selectFrom();
    assert.equal(select.type, "select");
    select.props.onChange({ currentTarget: { value: preset } });
    assert.equal(history.past.length, 1);
    assert.equal(selectFrom().props.value, preset);
    assert.equal(section(history.present).style, section(doc).style);
    history = v3.undoV3History(history);
    assert.equal(selectFrom().props.value, "none");
    history = v3.redoV3History(history);
    assert.equal(selectFrom().props.value, preset);

    const memory = new Map();
    const store = {
      getItem: (key) => memory.get(key) ?? null,
      setItem: (key, value) => memory.set(key, value),
      removeItem: (key) => memory.delete(key),
    };
    const saved = saveWebsite(store, doc.websiteId, history.present);
    assert.equal(saved.ok, true);
    const reopened = loadWebsite(store, doc.websiteId);
    assert.equal(reopened.kind, "ok");
    assert.equal(section(reopened.doc).motion, preset);

    selectFrom().props.onChange({ currentTarget: { value: "none" } });
    assert.equal(selectFrom().props.value, "none");
    assert.equal(Object.hasOwn(section(history.present), "motion"), false);
    assert.equal(section(doc).motion, undefined);
  });
}

test("motion: website Off suppresses entrances and optional press movement, not links or focus styling", () => {
  const { V3WebsiteRenderer } = loadV3React();
  const { createStudioDocumentForComponent } = req("site/v3/studio/sampleData.js");
  const { doc, pageId, sectionId } = createStudioDocumentForComponent("core.project", "editorial-case-study");
  const render = (d, props = {}) => ReactDOMServer.renderToStaticMarkup(
    React.createElement(V3WebsiteRenderer, { doc: d, pageId, visitorEntrances: true, ...props }),
  );
  const on = v3.setSectionMotion(doc, pageId, sectionId, "fade-up");
  assert.match(render(on), /data-v3-entrance="fade-up"/);
  assert.match(render(on), /motion-safe:active:scale-\[0\.98\]/);
  const off = v3.setWebsiteMotion(on, false);
  const html = render(off);
  assert.match(html, /data-v3-motion-off=""/);
  assert.doesNotMatch(html, /data-v3-entrance=|motion-safe:active:scale/);
  assert.match(html, /<a href="\/practice"[^>]*focus-visible:outline-2[^>]*data-button-slot="cta"/);
  assert.match(html, /data-v3-motion-media=""/);
  assert.equal(render(v3.setWebsiteMotion(off, true)), render(on));
  assert.doesNotMatch(render(on, { selectable: true }), /data-v3-entrance=/);
});

test("motion: editorial directory arrow hover is optional while its link and focus stay intact", () => {
  const { V3WebsiteRenderer } = loadV3React();
  const { createStudioDocumentForComponent } = req("site/v3/studio/sampleData.js");
  const { doc, pageId } = createStudioDocumentForComponent("core.hero", "editorial-directory");
  const render = (d) => ReactDOMServer.renderToStaticMarkup(
    React.createElement(V3WebsiteRenderer, { doc: d, pageId, interactive: true }),
  );
  const link = (html) => html.match(/<a [^>]*data-v3-field="items\[0\]\.link"[^>]*>.*?<\/a>/)?.[0] ?? "";
  const on = link(render(doc));
  const off = link(render(v3.setWebsiteMotion(doc, false)));
  for (const html of [on, off]) {
    assert.match(html, /href="[^"]+"/);
    assert.match(html, /focus-visible:outline-2/);
    assert.match(html, /aria-hidden="true"/);
  }
  assert.match(on, /motion-safe:transition-transform motion-safe:duration-200/);
  assert.match(on, /motion-safe:group-hover:translate-x-0\.5 motion-safe:group-hover:-translate-y-0\.5/);
  assert.doesNotMatch(off, /transition-transform|group-hover:.*translate/);
});

test("motion control: curated sections expose Template default separately from None", () => {
  loadV3React();
  const { SchemaSectionStyleEditor } = require(path.join(tempCompileDir, "site/v3/studio/SchemaSectionControls.js"));
  const { createStudioDocumentForComponent } = req("site/v3/studio/sampleData.js");
  const { doc, pageId, sectionId } = createStudioDocumentForComponent("core.about", "editorial-narrative");
  const get = (d) => d.pages.find((p) => p.id === pageId).sections.find((s) => s.id === sectionId);
  get(doc).elementMotion = { media: "reveal-left" };
  let current = doc;
  const select = () => {
    const tree = SchemaSectionStyleEditor({
      pageId, section: get(current), role: "body", showEntrance: true,
      commit(update) { current = update(current); },
    });
    return React.Children.toArray(tree.props.children).find((child) => child.type === "label").props.children[1];
  };
  assert.equal(select().props.value, "template");
  select().props.onChange({ currentTarget: { value: "none" } });
  assert.equal(get(current).motion, "none");
  assert.equal(select().props.value, "none");
  select().props.onChange({ currentTarget: { value: "template" } });
  assert.deepEqual(current, doc);
});

test("motion: Maison emits only the curated visitor slots unless an override wins", () => {
  const { V3WebsiteRenderer } = loadV3React();
  const { createMaisonWebsiteDocument } = req("site/v3/maisonBlueprint.js");
  const doc = createMaisonWebsiteDocument();
  const pageId = doc.pages.find((p) => p.id === "page-studio").id;
  const sectionId = "sec-maison-studio-story";
  const render = (d, props = {}) => ReactDOMServer.renderToStaticMarkup(
    React.createElement(V3WebsiteRenderer, { doc: d, pageId, visitorEntrances: true, ...props }),
  );
  const cur = render(doc);
  assert.match(cur, /<figure data-v3-element-entrance="reveal-left" data-v3-entrance-id="sec-maison-studio-story:media"/);
  assert.match(cur, /<h2 data-v3-element-entrance="fade-up" data-v3-entrance-id="sec-maison-studio-story:heading"/);
  assert.equal((cur.match(/data-v3-element-entrance=/g) ?? []).length, 2);
  assert.doesNotMatch(cur, /data-v3-entrance-running|data-v3-entrance=/);
  for (const html of [
    render(doc, { visitorEntrances: false }),
    render(doc, { interactive: false }),
    render(doc, { selectable: true }),
    render(v3.setWebsiteMotion(doc, false)),
    render(v3.setSectionMotion(doc, pageId, sectionId, "none")),
    render(doc, { pageId: doc.homePageId }),
  ]) {
    assert.doesNotMatch(html, /data-v3-element-entrance=|data-v3-entrance=/);
  }
  const manual = render(v3.setSectionMotion(doc, pageId, sectionId, "fade-in"));
  assert.match(manual, /data-v3-entrance="fade-in" data-v3-entrance-id="sec-maison-studio-story"/);
  assert.doesNotMatch(manual, /data-v3-element-entrance=/);
});

test("cinematic hero: original V3 template, persistence, visitor gating, and safe video sources",async()=>{
  const {V3WebsiteRenderer}=loadV3React();
  const {NOCTIS_BLUEPRINT}=req("site/v3/noctisBlueprint.js");
  const {cinematicVideoSource,scrollFilmProgress}=req("site/v3/cinematicVideo.js");
  assert.equal(cinematicVideoSource("/v3-assets/noctis/city-opens.mp4"),"/v3-assets/noctis/city-opens.mp4");
  assert.equal(cinematicVideoSource("https://media.example/reel.webm?signature=archive"),"https://media.example/reel.webm?signature=archive");
  for(const input of ["//evil.example/remove.mp4","http://insecure.example/a.mp4","javascript:alert(1)","https://foo:bar@media.example/a.mp4","https://media.example/embed", "https://media.example/a.mp4#fragment"])
    assert.equal(cinematicVideoSource(input),undefined,input);
  assert.deepEqual([scrollFilmProgress(100,1600,800),scrollFilmProgress(-400,1600,800),scrollFilmProgress(-900,1600,800),scrollFilmProgress(-50,800,800)],[0,.5,1,0]);
  const doc=v3.materializeBlueprint(NOCTIS_BLUEPRINT,{websiteId:"site_noctis_test",createdAt:"2026-12-25T00:00:00.000Z"});
  assert.equal(v3.parseWebsiteDocumentV3(doc).ok,true);
  assert.ok(v3.inspectV3PitchBindings(doc).some(x=>x.key==="heroBody"));
  const render=(d,props={})=>ReactDOMServer.renderToStaticMarkup(React.createElement(V3WebsiteRenderer,{doc:d,...props}));
  const editor=render(doc,{visitorEntrances:true,interactive:false});
  const visitor=render(doc,{visitorEntrances:true,interactive:true});
  const framed=render(doc,{visitorEntrances:true,interactive:true,autoHeight:true});
  assert.match(editor,/THE CITY OPENS/);
  assert.match(editor,/Every door in the city is already open\./);
  assert.doesNotMatch(editor,/<video/);
  assert.doesNotMatch(framed,/<video/);
  assert.match(visitor,/<video/);
  assert.match(visitor,/data-v3-film-composition="centered"/);
  assert.doesNotMatch(visitor,/Explore selected work|Architecture for the hours a city becomes itself/);
  assert.doesNotMatch(visitor,/city-opens\.mp4/,"the initial HTML never requests video");
  assert.doesNotMatch(render(v3.setWebsiteMotion(doc,false),{visitorEntrances:true,interactive:true}),/<video/);
  let updated=v3.updateSectionData(doc,"page-home","noctis-hero","videoUrl","https://media.example/reel.webm");
  updated=v3.setSectionOption(updated,"page-home","noctis-hero","scrubVideo",false);
  const copy=v3.duplicateSection(updated,"page-home","noctis-hero");
  const stored=v3.parseWebsiteDocumentV3(JSON.parse(JSON.stringify(copy)));
  assert.equal(stored.ok,true);
  const heroes=stored.doc.pages[0].sections.filter(x=>x.variant==="cinematic-video");
  assert.equal(heroes.length,2);
  for(const hero of heroes){assert.equal(hero.data.videoUrl,"https://media.example/reel.webm");assert.equal(hero.options.scrubVideo,false);}
  assert.doesNotMatch(render(stored.doc,{visitorEntrances:true,interactive:true}),/<video/);
});


test("Typography V2 renderer scopes explicit creative choices and preserves old markup defaults", () => {
  const r=loadV3React();
  const doc=r.createDemoStudioDocument();
  const render=doc=>ReactDOMServer.renderToStaticMarkup(React.createElement(r.V3WebsiteRenderer,{doc,pageId:doc.homePageId}));
  const legacy=render(doc);
  assert.doesNotMatch(legacy,/data-v3-type-(fit|display|heading|scale)=/);
  const customized=r.updateDesign(doc,{fontPairingId:"botanical-editorial",typography:{displayFontId:"ortica",headingFontId:"gloock",bodyFontId:"ronzino",scale:"expressive",displayWeight:700}});
  const html=render(customized);
  assert.match(html,/data-v3-type-fit=""/);
  assert.match(html,/data-v3-type-display=""/);
  assert.match(html,/data-v3-type-heading=""/);
  assert.match(html,/data-v3-type-scale="expressive"/);
  assert.match(html,/--v3-display-weight:700/);
  assert.match(html,/--v3-font-heading:&quot;Gloock&quot;/);
  const long=r.updateBrand(doc,{name:"Deliberately Long Architecture Studio International 2026"});
  assert.match(render(long),/data-v3-type-fit=""/);
});

test("C1.1 renderer emits curated styles only on opted-in pilot variants and keeps legacy geometry", () => {
  const r=loadV3React();
  const { AUREL_BLUEPRINT }=req("site/v3/aurelBlueprint.js");
  const doc=r.materializeBlueprint(AUREL_BLUEPRINT,{websiteId:"site_composition_render"});
  const render=d=>ReactDOMServer.renderToStaticMarkup(React.createElement(r.V3WebsiteRenderer,{doc:d,pageId:d.homePageId}));
  const baseline=render(doc);
  assert.match(baseline,/data-v3-sculpted="editorial-narrative"/);
  assert.match(baseline,/data-v3-sculpted="filter-rail"/);
  assert.doesNotMatch(baseline,/data-v3-composition-styles|data-v3-image-mask=/);
  let next=doc;
  const page=doc.pages.find(p=>p.id===doc.homePageId);
  const about=page.sections.find(s=>s.variant==="editorial-narrative"),project=page.sections.find(s=>s.variant==="filter-rail");
  assert.ok(about&&project);
  for(const [s,mask,surface] of [[about,"arch","architectural-curve"],[project,"editorial-frame","editorial-inset"]]){
    for(const [k,val] of Object.entries({imageMask:mask,surfaceTreatment:surface,layeringIntensity:"expressive"}))next=r.setSectionOption(next,page.id,s.id,k,val);
  }
  const html=render(next);
  assert.equal((html.match(/<style data-v3-composition-styles=""/g)||[]).length,1);
  assert.match(html,/data-v3-composition-surface="architectural-curve"/);
  assert.match(html,/data-v3-composition-surface="editorial-inset"/);
  assert.match(html,/data-v3-image-mask="arch"/);
  assert.match(html,/data-v3-image-mask="editorial-frame"/);
  assert.doesNotMatch(html,/data-v3-sculpted="(?:editorial-narrative|filter-rail)"/);
  assert.match(html,/data-v3-field="items\[0\]\.image"/);
  assert.match(html,/object-position:/);
  assert.match(html,/data-v3-field="media"/);
  assert.match(html,/aria-label="Project categories"/);
  for(const s of [about,project])for(const [k,val] of Object.entries({imageMask:"original",surfaceTreatment:"original",layeringIntensity:"none"}))next=r.setSectionOption(next,page.id,s.id,k,val);
  assert.equal(render(next),baseline);
});

test("C1.3 additional curated gallery and journal arrangements use the shared renderer and restore exact defaults",()=>{
 const r=loadV3React(),{MAISON_BLUEPRINT}=req("site/v3/maisonBlueprint.js");
 const doc=r.materializeBlueprint(MAISON_BLUEPRINT,{websiteId:"site_c13_render"});
 for(const [variant,layout] of [["editorial-narrative","photo-spread"],["curated-mosaic","staggered-grid"],["project-journal","image-led"]]){
  const page=doc.pages.find(p=>p.sections.some(s=>s.variant===variant));
  const section=page.sections.find(s=>s.variant===variant);
  const render=d=>ReactDOMServer.renderToStaticMarkup(React.createElement(r.V3WebsiteRenderer,{doc:d,pageId:page.id}));
  const original=render(doc);assert.doesNotMatch(original,/data-v3-composition-styles/);
  let next=doc;
  for(const [k,v] of Object.entries({editorialLayout:layout,imageMask:"arch",surfaceTreatment:"editorial-inset",layeringIntensity:"expressive"}))next=r.setSectionOption(next,page.id,section.id,k,v);
  const html=render(next);assert.match(html,new RegExp('data-v3-composition-layout="'+layout+'"'));assert.match(html,/data-v3-image-mask="arch"/);
  assert.equal((html.match(/<style data-v3-composition-styles=""/g)||[]).length,1);
  for(const [k,v] of Object.entries({editorialLayout:"original",imageMask:"original",surfaceTreatment:"original",layeringIntensity:"none"}))next=r.setSectionOption(next,page.id,section.id,k,v);
  assert.equal(render(next),original);
 }
});

test("Phase 3 visitor-only decorative effects and functional lightbox share existing V3 schema and default renderer",()=>{
 const r=loadV3React(),{createStudioDocumentForComponent}=req("site/v3/studio/sampleData.js");
 const {doc,pageId,sectionId}=createStudioDocumentForComponent("core.gallery","curated-mosaic");
 const render=(d,props={})=>ReactDOMServer.renderToStaticMarkup(React.createElement(r.V3WebsiteRenderer,{doc:d,pageId,visitorEntrances:true,interactive:true,...props}));
 const base=render(doc);
 assert.doesNotMatch(base,/data-v3-scroll-photo=|data-v3-photo-hover=|class="v3-photo-open"/);
 let next=doc;
 for(const [k,val] of Object.entries({lightbox:true,photoHover:"reveal",galleryTransition:"slide",scrollPhoto:"drift"}))next=r.setSectionOption(next,pageId,sectionId,k,val);
 next=r.setSectionMotion(next,pageId,sectionId,"stagger");
 const html=render(next);
 assert.match(html,/aria-haspopup="dialog"/);assert.match(html,/data-v3-scroll-photo="drift"/);assert.match(html,/data-v3-photo-hover="reveal"/);
 assert.match(html,/data-v3-stagger-item=""/);assert.doesNotMatch(html,/<dialog/);
 const disabled=render({...next,motion:"off"});assert.match(disabled,/aria-haspopup="dialog"/);assert.doesNotMatch(disabled,/data-v3-scroll-photo=|data-v3-photo-hover=|data-v3-entrance="stagger"/);
 const editor=render(next,{interactive:false,selectable:true,visitorEntrances:false});
 assert.doesNotMatch(editor,/aria-haspopup="dialog"|data-v3-scroll-photo=|data-v3-photo-hover=/);
});

test("Phase 5 all registered sections render, commercial field addresses and native comparison are real",()=>{
  const r=loadV3React(),{createStudioDocumentForComponent}=req("site/v3/studio/sampleData.js");
  assert.deepEqual(r.findMissingV3Renderers(r.defaultV3Registry,r.defaultV3RendererRegistry),[]);
  for(const [type,variant,fields] of [
    ["industry.practice-hours","split",["heading","hours[0].day","hours[0].window","media","address"]],
    ["signature.atelier-showcase","editorial",["heading","projects[0].title","projects[0].location","projects[0].image"]],
    ["core.logos","credential-directory",["heading","items[0].name","items[0].detail"]],
    ["core.contact","service-areas",["heading","items[0].name","items[0].detail"]],
    ["core.features","amenity-directory",["heading","items[0].title","items[0].description","media"]],
    ["core.gallery","image-comparison",["heading","before","after","beforeLabel","afterLabel","caption"]],
  ]){
    const {doc,pageId,sectionId}=createStudioDocumentForComponent(type,variant);
    const html=ReactDOMServer.renderToStaticMarkup(React.createElement(r.V3WebsiteRenderer,{doc,pageId,interactive:true}));
    assert.match(html,new RegExp('data-v3-section-variant="'+variant+'"'));
    assert.doesNotMatch(html,/data-v3-fallback="true"/);
    for(const field of fields)assert(html.includes('data-v3-field="'+field+'"'),type+":"+field);
    if(variant==="image-comparison"){
      assert.match(html,/type="range"/);
      const plates=v3.setSectionOption(doc,pageId,sectionId,"comparisonLayout","plates");
      const staticHtml=ReactDOMServer.renderToStaticMarkup(React.createElement(r.V3WebsiteRenderer,{doc:plates,pageId,interactive:true}));
      assert.doesNotMatch(staticHtml,/type="range"/);
    }
  }
});

test("Phase 6 logos keep scroll containment at tablet and invert marks only on genuinely dark surfaces",()=>{
  const r=loadV3React(),{createStudioDocumentForComponent}=req("site/v3/studio/sampleData.js");
  const {doc,pageId,sectionId}=createStudioDocumentForComponent("core.logos","monochrome-row");
  const render=d=>ReactDOMServer.renderToStaticMarkup(React.createElement(r.V3WebsiteRenderer,{doc:d,pageId}));
  const light=render(v3.updateDesign(doc,{theme:"light"}));
  assert.match(light,/overflow-x-auto/);assert.doesNotMatch(light,/md:overflow-visible/);assert.match(light,/lg:flex-wrap/);assert.match(light,/md:grid-cols-6/);assert.match(light,/md:col-start-2/);assert.match(light,/md:col-start-4/);
  const dark=v3.updateDesign(doc,{theme:"dark"});
  assert.match(render(dark),/brightness-0 invert/);
  assert.doesNotMatch(render(v3.setSectionStyle(dark,pageId,sectionId,{tone:"contrast"})),/brightness-0 invert/);
  assert.match(render(v3.setSectionStyle(v3.updateDesign(doc,{theme:"light"}),pageId,sectionId,{tone:"contrast"})),/brightness-0 invert/);
});

// Stabilization: shared media descriptions follow edited brand data, while decorative
// and intentionally empty alt text retain their accessibility semantics.
test("post-library A5: rendered media interpolates brand alt text without changing its saved value", () => {
  const r = loadV3React();
  const { SMITH_DENTAL_BLUEPRINT } = req("templates/smithdental/v3Blueprint.js");
  const doc = r.materializeBlueprint(SMITH_DENTAL_BLUEPRINT, { websiteId: "site_stabilization_alt" });
  const updated = r.updateBrand(doc, { name: "Westbridge Family Dental & Implant Centre" });
  const html = ReactDOMServer.renderToStaticMarkup(React.createElement(r.V3WebsiteRenderer, { doc: updated }));
  assert.match(html, /alt="Inside the Westbridge Family Dental &amp; Implant Centre clinic"/);
  assert.doesNotMatch(html, /alt="[^"]*\{\{name\}\}/);
  assert.equal(doc.pages.find(p => p.id === doc.homePageId).sections.find(s => s.type === "core.hero").data.media.alt, "Inside the {{name}} clinic");
  const { V3Media } = require(path.join(tempCompileDir, "site/v3/components/V3Media.js"));
  const { V3MediaBrandContext } = require(path.join(tempCompileDir, "site/v3/components/V3MediaBrandContext.js"));
  const render = (alt, decorativeLayer) => ReactDOMServer.renderToStaticMarkup(React.createElement(V3MediaBrandContext.Provider, { value: updated.brand },
    React.createElement(V3Media, { media: { url: "/v3-assets/sections/about-narrative-courtyard.jpg", alt }, decorativeLayer })));
  assert.match(render("", false), /alt=""/);
  assert.match(render("{{name}}", true), /alt=""/);
});

test("post-library A3: poster accessible headline includes both independently editable rows", () => {
  const r = loadV3React();
  const { FININD_BLUEPRINT } = req("site/v3/finindBlueprint.js");
  const doc = r.materializeBlueprint(FININD_BLUEPRINT, { websiteId: "site_stabilization_poster" });
  const hero = doc.pages.find(p => p.id === doc.homePageId).sections.find(s => s.variant === "poster-editorial");
  hero.data.headlineTop = "CONTEMPORARY";
  hero.data.headlineBottom = "LIVING COLLECTION";
  const html = ReactDOMServer.renderToStaticMarkup(React.createElement(r.V3WebsiteRenderer, { doc }));
  assert.equal((html.match(/aria-label="CONTEMPORARY LIVING COLLECTION"/g) || []).length, 3);
  assert.equal((html.match(/data-v3-field="headlineBottom" aria-hidden="true"/g) || []).length, 3);
  assert.doesNotMatch(html, /data-v3-field="headline(?:Top|Bottom)"[^>]*whitespace-nowrap/);
});

test("post-library A2: scenic contact uses the shared mobile surface accent, while retaining its form", () => {
  const r = loadV3React();
  const { AXIOMA_BLUEPRINT } = req("site/v3/axiomaBlueprint.js");
  const doc = r.materializeBlueprint(AXIOMA_BLUEPRINT, { websiteId: "site_stabilization_scenic" });
  const page = doc.pages.find(p => p.sections.some(s => s.variant === "enquiry-card" && s.options?.cardWidth === "scenic"));
  assert.ok(page);
  for (const theme of ["light", "dark"]) {
    const html = ReactDOMServer.renderToStaticMarkup(React.createElement(r.V3WebsiteRenderer, { doc: r.updateDesign(doc, { theme }), pageId: page.id }));
    assert.match(html, /v3-ed-scenic-intro/);
    assert.match(html, /--v3-scenic-mobile-accent:/);
    assert.match(html, /v3-ed-scenic-bg/);
    assert.match(html, /type="submit"/);
  }
});

test("post-library release gate: all 86 registered variants produce actual section markup", () => {
  const r = loadV3React();
  const { createStudioDocumentForComponent } = req("site/v3/studio/sampleData.js");
  const keys = r.defaultV3RendererRegistry.getRegisteredKeys();
  assert.equal(keys.length, 86);
  assert.deepEqual(r.findMissingV3Renderers(r.defaultV3Registry, r.defaultV3RendererRegistry), []);
  for (const key of keys) {
    const [type, variant] = key.split("/");
    const { doc, pageId, sectionId } = createStudioDocumentForComponent(type, variant);
    const html = ReactDOMServer.renderToStaticMarkup(React.createElement(r.V3WebsiteRenderer, { doc, pageId }));
    assert.ok(html.includes(`data-v3-section-id="${sectionId}"`), key);
    assert.ok(html.includes(`data-v3-section-variant="${variant}"`), key);
    assert.doesNotMatch(html, /data-v3-fallback="true"/, key);
  }
});

test("Solenne renders every page and all structured offer facts through the normal renderer", () => {
  const r = loadV3React();
  const { SOLENNE_BLUEPRINT } = req("site/v3/solenneBlueprint.js");
  const doc = r.materializeBlueprint(SOLENNE_BLUEPRINT, { websiteId: "site_solenne_ssr" });
  for (const page of doc.pages) {
    const html = ReactDOMServer.renderToStaticMarkup(React.createElement(r.V3WebsiteRenderer, { doc, pageId: page.id }));
    assert.doesNotMatch(html, /data-v3-fallback="true"/);
    for (const section of page.sections) assert.ok(html.includes(`data-v3-section-id="${section.id}"`),section.id);
    if (page.id === "page-stay") {
      assert.match(html, /Cove Suite/);
      assert.match(html, /42 m²/);
      assert.match(html, /data-v3-field="items\[0\]\.capacity"/);
      assert.match(html, /data-v3-field="items\[0\]\.amenities"/);
      assert.doesNotMatch(html, /v3-offer-rate/);
    }
  }
});

test("VYRA renders all six pages with actual campaign and timetable renderers",()=>{
 const r=loadV3React();const {VYRA_BLUEPRINT}=req("site/v3/vyraBlueprint.js");
 const doc=r.materializeBlueprint(VYRA_BLUEPRINT,{websiteId:"site_vyra_ssr"});
 for(const page of doc.pages) {
  const html=ReactDOMServer.renderToStaticMarkup(React.createElement(r.V3WebsiteRenderer,{doc,pageId:page.id}));
  assert.doesNotMatch(html,/data-v3-fallback="true"/);
  for(const section of page.sections)assert.ok(html.includes(`data-v3-section-id="${section.id}"`),section.id);
  if(page.id==="page-home"){assert.match(html,/v3-campaign/);assert.match(html,/BUILT FOR/);assert.match(html,/hero-1440w.webp/);assert.equal(page.sections[0].data.media.responsive.mobile.url,"/v3-assets/vyra/hero-mobile.webp");}
  if(page.id==="page-schedule"){assert.match(html,/Monday/);assert.match(html,/06:30/);assert.match(html,/50 min/);assert.match(html,/aria-pressed="true"/);assert.match(html,/data-v3-field="items\[0\]\.instructor"/);}
  if(page.id==="page-classes"){assert.match(html,/data-schedule-layout="directory"/);assert.match(html,/Strength Foundations/);assert.match(html,/data-v3-field="items\[0\]\.image"/);}
 }
 const empty=r.materializeBlueprint(VYRA_BLUEPRINT,{websiteId:"site_vyra_empty"});empty.pages.find(p=>p.id==="page-schedule").sections.find(s=>s.id==="vy-schedule").data.items=[];
 const html=ReactDOMServer.renderToStaticMarkup(React.createElement(r.V3WebsiteRenderer,{doc:empty,pageId:"page-schedule"}));assert.match(html,/No sessions listed/);
});

test("Lumé renders every page through registered V3 variants, including annotation, asymmetric rail, and product details",()=>{
 const r=loadV3React();const {LUME_BLUEPRINT}=req("site/v3/lumeBlueprint.js");
 const doc=r.materializeBlueprint(LUME_BLUEPRINT,{websiteId:"site_lume_ssr"});
 for(const page of doc.pages){
  const html=ReactDOMServer.renderToStaticMarkup(React.createElement(r.V3WebsiteRenderer,{doc,pageId:page.id}));
  assert.doesNotMatch(html,/data-v3-fallback="true"/);
  for(const s of page.sections)assert.ok(html.includes(`data-v3-section-id="${s.id}"`),s.id);
  assert.match(html,/v3-glass-header/);
  if(page.id==="page-home"){assert.match(html,/v3-product-spotlight/);assert.match(html,/Halo Column Lamp/);assert.match(html,/aria-expanded="true"/);assert.match(html,/data-product-layout="offset"/);assert.match(html,/data-product-layout="alternating"/);assert.match(html,/v3-faq-illustrated-photo/);assert.match(html,/v3-glass-feature/);assert.match(html,/v3-footer-wide-word/);}
  if(page.kind==="detail"){assert.match(html,/data-v3-field="items\[0\]\.materials"/);assert.match(html,/Illustrative/);assert.match(html,/Enquire about this piece/);}
 }
 const edited=r.materializeBlueprint(LUME_BLUEPRINT,{websiteId:"site_lume_long"});
 const hero=edited.pages[0].sections[0];hero.data.productTitle="Halo Architectural Bronze Column Sculptural Floor and Table Light";hero.data.productNote="Dimmable warm amber glass diffuser with softly brushed champagne and bronze finishes.";
 const longHtml=ReactDOMServer.renderToStaticMarkup(React.createElement(r.V3WebsiteRenderer,{doc:edited,pageId:"page-home"}));
 assert.match(longHtml,/data-spotlight-dense-copy="true"/);

});

test("Intereo renders every page with one semantic two-tier headline, optional numeral and shared editorial bar",()=>{
 const r=loadV3React();const {INTEREO_BLUEPRINT}=req("site/v3/intereoBlueprint.js");
 const doc=r.materializeBlueprint(INTEREO_BLUEPRINT,{websiteId:"site_intereo_ssr"});
 for(const page of doc.pages){
  const html=ReactDOMServer.renderToStaticMarkup(React.createElement(r.V3WebsiteRenderer,{doc,pageId:page.id}));
  assert.doesNotMatch(html,/data-v3-fallback="true"/);
  for(const s of page.sections)assert.ok(html.includes(`data-v3-section-id="${s.id}"`),s.id);
  assert.match(html,/data-v3-glass-presentation="editorial-bar"/);
  if(page.id==="page-home"){assert.match(html,/v3-overlap-hero/);assert.match(html,/<h1[^>]*>[\s\S]*?data-v3-field="headingPrefix"[^>]*>Interior<\/span> [\s\S]*?data-v3-field="heading"[^>]*>Design<\/span><\/h1>/);assert.match(html,/aria-hidden="true"[^>]*data-v3-decoration=""[^>]*><span[^>]*data-v3-field="backgroundNumeral"[^>]*>02/);assert.match(html,/aria-label="More from the studio"/);}
  if(page.kind==="detail"){assert.match(html,/Illustrative|illustrative/);assert.match(html,/View next project/);}
 }
 const edited=r.materializeBlueprint(INTEREO_BLUEPRINT,{websiteId:"site_intereo_long"});
 edited.brand.name="Intereo Architectural Interiors & Design Studio";
 edited.pages[0].sections[0].data.heading="Architecture & Design";
 const long=ReactDOMServer.renderToStaticMarkup(React.createElement(r.V3WebsiteRenderer,{doc:edited,pageId:"page-home"}));
 assert.match(long,/data-v3-glass-long-name="true"/);assert.match(long,/data-overlap-dense="true"/);

});
