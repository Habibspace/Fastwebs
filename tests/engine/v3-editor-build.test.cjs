// Fastwebs Milestone 4C: Universal Schema-Driven Build Mode tests.
// Verifies automatic discovery of registered & renderable body sections, zero-config
// schema-driven starter data + editing on a dynamically registered synthetic component,
// multi-page Build Mode operations, global header/footer editing, design controls,
// shared Pitch <-> Build undo/redo history, and isolation constraints.
// Run with: npm test

const test = require("node:test");
const assert = require("node:assert/strict");
const { execFileSync } = require("node:child_process");
const fs = require("node:fs");
const path = require("node:path");

const ROOT = path.resolve(__dirname, "../..");
const OUT = process.env.TEST_OUT;
const req = (p) => require(path.join(OUT, p));

const v3 = {
  ...req("site/v3/index.js"),
  ...req("site/v3/maisonBlueprint.js"),
  ...req("site/v3/crownBladeBlueprint.js"),
  ...req("site/v3/serenityGlowBlueprint.js"),
};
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

function compileV3RenderersInTmp() {
  const tmpBase = path.join(ROOT, "node_modules/.tmp");
  fs.mkdirSync(tmpBase, { recursive: true });
  const tempDir = fs.mkdtempSync(path.join(tmpBase, "v3-build-tsx-"));
  const files = [
    ...collectFiles(path.join(ROOT, "src/site/v3"), (n) => n.endsWith(".ts") || n.endsWith(".tsx"))
      .filter((full) => !full.includes(`${path.sep}preview${path.sep}`) && !full.includes(`${path.sep}studio${path.sep}`)),
    ...collectFiles(path.join(ROOT, "src/site"), (n) => n.endsWith(".ts") && !n.includes("SiteRenderer") && !n.includes("render")),
  ];
  const uniqueFiles = Array.from(new Set(files));

  execFileSync(
    "npx",
    [
      "tsc",
      "--ignoreConfig",
      "--outDir", tempDir,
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

  return {
    tempDir,
    renderMod: require(path.join(tempDir, "site/v3/starterRenderers.js")),
    renderRegMod: require(path.join(tempDir, "site/v3/renderRegistry.js")),
  };
}

test("v3 Build Mode: discovers strictly registered & renderable body sections automatically", () => {
  let compiled;
  try {
    compiled = compileV3RenderersInTmp();
    const { defaultV3RendererRegistry } = compiled.renderMod;
    const addable = v3.discoverBuildAddableSections(v3.defaultV3Registry, defaultV3RendererRegistry);

    assert.ok(addable.length >= 11);
    // Chrome remains excluded; the two formerly schema-only variants now have real renderers.
    assert.equal(addable.some((g) => g.type === "core.header"), false);
    assert.equal(addable.some((g) => g.type === "core.footer"), false);
    assert.equal(addable.some((g) => g.type === "industry.practice-hours" && g.variants.some(v=>v.variantId==="split")), true);
    assert.equal(addable.some((g) => g.type === "signature.atelier-showcase" && g.variants.some(v=>v.variantId==="editorial")), true);
    assert.equal(addable.some((g) => g.type === "core.stats"), true);
    assert.equal(addable.some((g) => g.type === "core.team"), true);
    assert.equal(addable.some((g) => g.type === "core.legal"), true);
    assert.equal(addable.some((g) => g.type === "industry.menu"), true);

    const hero = addable.find((g) => g.type === "core.hero");
    assert.ok(hero);
    assert.ok(hero.variants.length >= 8);
    assert.equal(hero.variants.some((v) => v.variantId === "split-photo"), true);
  } finally {
    if (compiled?.tempDir && fs.existsSync(compiled.tempDir)) {
      fs.rmSync(compiled.tempDir, { recursive: true, force: true });
    }
  }
});

test("v3 Build Mode extensibility: newly registered body section+renderer auto-appears and edits cleanly", () => {
  let compiled;
  try {
    compiled = compileV3RenderersInTmp();
    const { defaultV3RendererRegistry } = compiled.renderMod;
    const { createV3RendererRegistry } = compiled.renderRegMod;

    const customType = "industry.studio-brief";
    const extendedSchemas = v3.createV3Registry([
      ...v3.STARTER_V3_COMPONENTS,
      {
        type: customType,
        label: "Studio Brief",
        tier: "industry",
        role: "body",
        variants: [
          {
            id: "compact",
            label: "Compact Brief",
            description: "Rendered custom brief layout",
            fields: [
              { key: "heading", label: "Brief Heading", kind: "text", required: true },
              { key: "summary", label: "Brief Summary", kind: "multiline", required: true },
              {
                key: "toneMode",
                label: "Reading Density",
                kind: "select",
                defaultValue: "balanced",
                choices: [
                  { value: "balanced", label: "Balanced" },
                  { value: "dense", label: "Dense" },
                ],
              },
              { key: "cover", label: "Cover Visual", kind: "media", required: true },
              { key: "moreLink", label: "More Link", kind: "link", allowedTypes: ["page", "url"] },
              {
                key: "milestones",
                label: "Milestones",
                kind: "list",
                minItems: 1,
                maxItems: 4,
                itemFields: [
                  { key: "phase", label: "Phase Title", kind: "text", required: true },
                  { key: "detail", label: "Detail", kind: "multiline", required: true },
                ],
              },
            ],
            options: [
              { key: "showNumbers", label: "Show phase numbers", kind: "boolean", defaultValue: true },
              { key: "columns", label: "Columns", kind: "number", min: 1, max: 3, step: 1, defaultValue: 2 },
            ],
            buttons: [
              {
                id: "cta",
                label: "Brief Action",
                textKey: "ctaLabel",
                defaults: { style: "outline", size: "medium", align: "left" },
                supports: ["style", "shape", "size", "link"],
              },
            ],
          },
          {
            id: "schema-only-draft",
            label: "Schema Only Draft",
            description: "Not paired with a renderer yet",
            fields: [{ key: "heading", label: "Heading", kind: "text", required: true }],
          },
        ],
      },
    ]);

    const extendedMap = {};
    for (const key of defaultV3RendererRegistry.getRegisteredKeys()) {
      const [t, v] = key.split("/");
      extendedMap[key] = defaultV3RendererRegistry.getRenderer(t, v);
    }
    extendedMap[`${customType}/compact`] = () => null;
    const extendedRenderers = createV3RendererRegistry(extendedMap);

    const addable = v3.discoverBuildAddableSections(extendedSchemas, extendedRenderers);
    const customGroup = addable.find((g) => g.type === customType);
    assert.ok(customGroup, "Newly registered rendered component must appear automatically");
    assert.deepEqual(
      customGroup.variants.map((v) => v.variantId),
      ["compact"],
      "Unrendered schema-only variant must stay excluded from Add Section",
    );

    // Add newly registered component to Maison without any preset entry in sampleData.ts
    const maison = v3.createMaisonWebsiteDocument();
    const starterData = v3.buildStarterDataForVariant(customType, "compact", extendedSchemas, maison);
    assert.ok(typeof starterData.heading === "string" && starterData.heading.length > 0);
    assert.ok(Array.isArray(starterData.milestones) && starterData.milestones.length >= 1);

    let nextDoc = v3.addSection(maison, "page-studio", customType, "compact", {
      starterData,
      registry: extendedSchemas,
    });
    const studioPage = nextDoc.pages.find((p) => p.id === "page-studio");
    const added = studioPage.sections.find((s) => s.type === customType);
    assert.ok(added);

    // Schema-driven edits through studioOperations with custom registry
    nextDoc = studioOps.updateInspectedData(nextDoc, "body", "page-studio", added.id, "heading", "Concept Delivery Brief", extendedSchemas);
    nextDoc = studioOps.setInspectedOption(nextDoc, "body", "page-studio", added.id, "columns", 3, extendedSchemas);
    nextDoc = studioOps.setInspectedButton(
      nextDoc,
      "body",
      "page-studio",
      added.id,
      "cta",
      { style: "solid", shape: "pill", link: { type: "page", value: "page-contact" } },
      extendedSchemas,
    );
    const milestoneDef = extendedSchemas.getVariant(customType, "compact").fields.find((f) => f.key === "milestones");
    const addedAfterEdit = nextDoc.pages.find((p) => p.id === "page-studio").sections.find((s) => s.id === added.id);
    nextDoc = studioOps.addInspectedListItem(
      nextDoc,
      "body",
      "page-studio",
      added.id,
      "milestones",
      studioOps.buildDefaultListItem(milestoneDef, addedAfterEdit.data.milestones, nextDoc),
      extendedSchemas,
    );

    const finalPage = nextDoc.pages.find((p) => p.id === "page-studio");
    const finalCustom = finalPage.sections.find((s) => s.id === added.id);
    assert.equal(finalCustom.data.heading, "Concept Delivery Brief");
    assert.equal(finalCustom.options.columns, 3);
    assert.equal(finalCustom.buttons.cta.shape, "pill");
    assert.equal(finalCustom.data.milestones.length, addedAfterEdit.data.milestones.length + 1);
    assert.equal(v3.parseWebsiteDocumentV3(nextDoc, extendedSchemas).ok, true);
  } finally {
    if (compiled?.tempDir && fs.existsSync(compiled.tempDir)) {
      fs.rmSync(compiled.tempDir, { recursive: true, force: true });
    }
  }
});

test("v3 Build Mode operations: navigator summaries, multi-page section management, global chrome, and design updates", () => {
  const blueprintSnapshot = JSON.stringify(v3.MAISON_BLUEPRINT);
  const initial = v3.createMaisonWebsiteDocument();

  // Navigator lists Header -> body sections -> Footer
  const homeSummary = v3.listV3BuildSections(initial, "page-home");
  assert.equal(homeSummary[0].role, "header");
  assert.equal(homeSummary[0].isGlobal, true);
  assert.equal(homeSummary[homeSummary.length - 1].role, "footer");
  assert.equal(homeSummary[homeSummary.length - 1].isGlobal, true);
  const bodyRows = homeSummary.filter((s) => s.role === "body");
  assert.equal(bodyRows.length, initial.pages[0].sections.length);
  assert.equal(bodyRows[0].canMoveUp, false);
  assert.equal(bodyRows[bodyRows.length - 1].canMoveDown, false);

  // Add an FAQ section onto Home using curated + document-remapped starter data
  const faqStarter = v3.buildStarterDataForVariant("core.faq", "accordion", v3.defaultV3Registry, initial);
  let doc = v3.addSection(initial, "page-home", "core.faq", "accordion", { starterData: faqStarter });
  assert.equal(doc.pages[0].sections.length, initial.pages[0].sections.length + 1);
  const faqSection = doc.pages[0].sections[doc.pages[0].sections.length - 1];

  // Duplicate, reorder, style, switch variant, then remove cleanly
  doc = v3.duplicateSection(doc, "page-home", faqSection.id);
  assert.equal(doc.pages[0].sections.length, initial.pages[0].sections.length + 2);
  const dupSection = doc.pages[0].sections[doc.pages[0].sections.length - 1];

  doc = v3.moveSection(doc, "page-home", dupSection.id, -1);
  assert.equal(doc.pages[0].sections[doc.pages[0].sections.length - 2].id, dupSection.id);

  doc = studioOps.setInspectedStyle(doc, "body", "page-home", dupSection.id, { tone: "soft", spacing: "roomy" });
  const beforeRemove = doc;
  doc = v3.removeSection(doc, "page-home", dupSection.id);
  const nextSelected = v3.selectAfterV3SectionRemoval(beforeRemove, doc, "page-home", dupSection.id);
  assert.ok(nextSelected);

  // Edit Global Header & Global Footer (shared across all pages)
  doc = studioOps.changeInspectedVariant(
    doc,
    "header",
    "page-home",
    doc.chrome.header.id,
    "minimal",
    v3.buildStarterDataForVariant("core.header", "minimal", v3.defaultV3Registry, doc),
  );
  doc = studioOps.updateInspectedData(doc, "footer", "page-home", doc.chrome.footer.id, "copyright", "© {year} {brand.name} Global");
  assert.equal(doc.chrome.header.variant, "minimal");
  assert.equal(doc.chrome.footer.data.copyright, "© {year} {brand.name} Global");

  // Website-wide design update (theme, paletteId, fontPairingId)
  doc = v3.updateDesign(doc, { theme: "dark", paletteId: "slate-stone", fontPairingId: "modern-editorial" });
  assert.equal(doc.design.theme, "dark");
  assert.equal(doc.design.paletteId, "slate-stone");
  assert.equal(doc.design.fontPairingId, "modern-editorial");
  assert.equal(v3.parseWebsiteDocumentV3(doc).ok, true);
  assert.equal(JSON.stringify(v3.MAISON_BLUEPRINT), blueprintSnapshot);
});

test("v3 Unified History & Architecture: Pitch and Build edits share one Undo/Redo stack with clean boundaries", () => {
  const initial = v3.createMaisonWebsiteDocument();
  let h = v3.createV3History(initial);

  // Step 1: Pitch edit
  h = v3.commitV3History(h, (d) => v3.updateV3BrandField(d, "name", "Maison North").doc, "v3brand:name");
  h = v3.breakV3Coalescing(h);

  // Step 2: Build edit (section headline + reorder + design change)
  const heroId = initial.pages[0].sections[0].id;
  h = v3.commitV3History(
    h,
    (d) => studioOps.updateInspectedData(d, "body", "page-home", heroId, "heading", "Stone & Daylight Residences"),
    `v3build:${heroId}:heading:text`,
  );
  h = v3.breakV3Coalescing(h);
  h = v3.commitV3History(h, (d) => v3.updateDesign(d, { paletteId: "alabaster-bronze" }), null);

  assert.equal(h.past.length, 3);
  assert.equal(h.present.brand.name, "Maison North");
  assert.equal(h.present.pages[0].sections[0].data.heading, "Stone & Daylight Residences");
  assert.equal(h.present.design.paletteId, "alabaster-bronze");

  // Undo back through Build and Pitch edits smoothly
  h = v3.undoV3History(h);
  assert.equal(h.present.design.paletteId, initial.design.paletteId);
  h = v3.undoV3History(h);
  assert.equal(h.present.pages[0].sections[0].data.heading, initial.pages[0].sections[0].data.heading);
  h = v3.undoV3History(h);
  assert.equal(h.present.brand.name, "Maison");

  // Redo forward
  h = v3.redoV3History(h);
  h = v3.redoV3History(h);
  h = v3.redoV3History(h);
  assert.equal(h.present.design.paletteId, "alabaster-bronze");

  // Ensure shared Build Mode modules stay free of template-specific Maison hardcoding
  for (const relPath of [
    "src/site/v3/build.ts",
    "src/site/v3/studio/SchemaSectionControls.tsx",
    "src/site/editor/v3/V3BuildPanel.tsx",
    "src/site/editor/v3/V3DesignPanel.tsx",
  ]) {
    const src = fs.readFileSync(path.join(ROOT, relPath), "utf8");
    assert.equal(src.includes("MAISON"), false, `${relPath} must not hardcode MAISON`);
    assert.equal(src.includes("sec-maison"), false, `${relPath} must not hardcode Maison section IDs`);
  }
});

test("v3 Theme Panel Data: global theme presets and native Professional palettes work and reset cleanly", () => {
  const { GLOBAL_THEME_PRESETS } = req("site/themeCatalogue/index.js");
  const initial = v3.createMaisonWebsiteDocument();
  assert.equal(initial.design.brandTheme, undefined);

  // Pick a Warm theme from the global catalogue
  const warmPreset = GLOBAL_THEME_PRESETS.find((p) => p.id === "warm-heritage");
  assert.ok(warmPreset);
  const withWarm = v3.updateDesign(initial, { brandTheme: { preset: warmPreset.id } });
  assert.deepEqual(withWarm.design.brandTheme, { preset: "warm-heritage" });
  const warmVars = v3.resolveV3DesignVars(withWarm.design);
  assert.equal(warmVars.vars["--v3-bg"], warmPreset.tokens[withWarm.design.theme].page);
  assert.equal(warmVars.vars["--v3-primary"], warmPreset.tokens[withWarm.design.theme].primary);

  // Switching back to a native V3 palette clears brandTheme so paletteId takes effect
  const backToNative = v3.updateDesign(withWarm, { paletteId: "slate-stone", brandTheme: undefined });
  assert.equal(backToNative.design.brandTheme, undefined);
  assert.equal(backToNative.design.paletteId, "slate-stone");
  const slateVars = v3.resolveV3DesignVars(backToNative.design);
  assert.equal(slateVars.vars["--v3-bg"], v3.findV3Palette("slate-stone").schemes[backToNative.design.theme].bg);

  // Resetting design to initial restores paletteId and clears brandTheme
  const resetDoc = v3.updateDesign(withWarm, {
    theme: initial.design.theme,
    paletteId: initial.design.paletteId,
    brandTheme: initial.design.brandTheme,
    fontPairingId: initial.design.fontPairingId,
    headingFont: initial.design.headingFont,
  });
  assert.deepEqual(resetDoc.design, initial.design);
});

test("v3 Theme Button Preview: resolves the actual primary button color role across templates and edits", () => {
  const maison = v3.createMaisonWebsiteDocument();
  assert.equal(v3.resolveV3PrimaryButtonRole(maison, "page-home"), "primary");

  const crown = v3.createCrownBladeWebsiteDocument();
  assert.equal(v3.resolveV3PrimaryButtonRole(crown, "page-home"), "accent");

  const serenity = v3.createSerenityGlowWebsiteDocument();
  assert.equal(v3.resolveV3PrimaryButtonRole(serenity, "page-home"), "primary");

  // Editing Maison's hero primary button color to accent or neutral updates the resolved role
  const maisonHeroId = maison.pages[0].sections[0].id;
  const maisonAccent = studioOps.setInspectedButton(maison, "body", "page-home", maisonHeroId, "primary", { color: "accent" });
  assert.equal(v3.resolveV3PrimaryButtonRole(maisonAccent, "page-home"), "accent");

  const maisonNeutral = studioOps.setInspectedButton(maison, "body", "page-home", maisonHeroId, "primary", { color: "neutral" });
  assert.equal(v3.resolveV3PrimaryButtonRole(maisonNeutral, "page-home"), "neutral");
});

test("v3 Typography Drawer: resolves on-demand Google Fonts stylesheet URL for all curated pairing previews", () => {
  const href = v3.resolveV3CatalogueGoogleFontsHref();
  assert.ok(href && href.startsWith("https://fonts.googleapis.com/css2?"));
  assert.match(href, /Instrument\+Serif/);
  assert.match(href, /Bodoni\+Moda/);
  assert.match(href, /Space\+Grotesk/);
  assert.match(href, /Cormorant\+Garamond/);
});

test("v3 Build Mode image click navigation: media controls, list items, and full-bleed scrims wire image focus cleanly", () => {
  const schemaControlsSrc = fs.readFileSync(
    path.join(ROOT, "src/site/v3/studio/SchemaSectionControls.tsx"),
    "utf8",
  );
  assert.match(schemaControlsSrc, /case "media":[\s\S]*?focused=\{focused\}/);
  assert.match(schemaControlsSrc, /DraftUrlInput[\s\S]*?inputRef[\s\S]*?focused\s*\?\s*`\s*\$\{cls\.focusRing\}`/);
  assert.match(schemaControlsSrc, /parseListFieldFocus/);
  assert.match(schemaControlsSrc, /scrollIntoView\?\.\(\{\s*block:\s*"center",\s*behavior:\s*preferredScrollBehavior\(\)\s*\}\)/);

  const buildPanelSrc = fs.readFileSync(
    path.join(ROOT, "src/site/editor/v3/V3BuildPanel.tsx"),
    "utf8",
  );
  assert.match(buildPanelSrc, /if\s*\(selectedFieldKey\s*!==\s*prevFieldKey\)[\s\S]*?setSubTab\("content"\)/);
  assert.match(buildPanelSrc, /selectedId\s*!==\s*prevId\s*&&\s*!selectedFieldKey/);

  for (const rel of ["src/site/v3/components/V3Hero.tsx", "src/site/v3/components/V3Cta.tsx"]) {
    const src = fs.readFileSync(path.join(ROOT, rel), "utf8");
    assert.match(src, /pointer-events-none[^"]*bg-(?:black|gradient)/, `${rel} scrim must pass clicks to media`);
    assert.match(src, /pointer-events-auto/, `${rel} foreground content must remain clickable`);
  }
});

