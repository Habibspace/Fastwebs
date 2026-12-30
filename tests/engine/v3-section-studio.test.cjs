// Fastwebs Milestone 2B: Internal Section Studio & Typography Foundation tests.
// Covers dynamic component discovery, isolated studio documents, unified chrome + body
// schema-driven operations, typography catalogue / on-demand Google Fonts loading,
// and build-time dev-route protection.
// Run with: npm test

const test = require("node:test");
const assert = require("node:assert/strict");
const { execFileSync } = require("node:child_process");
const fs = require("node:fs");
const path = require("node:path");

const ROOT = path.resolve(__dirname, "../..");
const OUT = process.env.TEST_OUT;
const req = (p) => require(path.join(OUT, p));

const v3 = req("site/v3/index.js");
const studioModel = req("site/v3/studio/studioModel.js");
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

test("studio discovery: dynamically enumerates tiers, variants, and rendered vs schema-only status", () => {
  let tempDir;
  try {
    const tmpBase = path.join(ROOT, "node_modules/.tmp");
    fs.mkdirSync(tmpBase, { recursive: true });
    tempDir = fs.mkdtempSync(path.join(tmpBase, "v3-studio-tsx-"));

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

    const { defaultV3RendererRegistry } = require(path.join(tempDir, "site/v3/starterRenderers.js"));
    const catalog = studioModel.discoverStudioCatalog(v3.defaultV3Registry, defaultV3RendererRegistry);

    const registered = v3.defaultV3Registry.listComponents();
    const variantKeys = (components) => components.flatMap((c) =>
      c.variants.map((v) => `${c.type}/${v.variantId ?? v.id}`)).sort();
    assert.deepEqual(catalog.components.map((c) => c.type).sort(), registered.map((c) => c.type).sort());
    assert.deepEqual(variantKeys(catalog.components), variantKeys(registered));
    const allVariants = catalog.components.flatMap((c) => c.variants);
    const schemaOnly = allVariants.filter((v) => !v.isRendered).map((v) => `${v.type}/${v.variantId}`).sort();
    assert.deepEqual(schemaOnly, ["industry.practice-hours/split", "signature.atelier-showcase/editorial"]);
    assert.equal(catalog.totalComponents, registered.length);
    assert.equal(catalog.totalVariants, variantKeys(registered).length);
    assert.equal(catalog.renderedVariants, catalog.totalVariants - schemaOnly.length);
    assert.equal(catalog.schemaOnlyVariants, schemaOnly.length);
    assert.deepEqual(
      catalog.tiers.map((t) => t.tier),
      ["core", "industry", "signature"],
    );

    const legal = catalog.components.find((c) => c.type === "core.legal");
    assert.ok(legal);
    assert.equal(legal.renderedCount, 1);
    assert.equal(legal.schemaOnlyCount, 0);

    const menuComp = catalog.components.find((c) => c.type === "industry.menu");
    assert.ok(menuComp);
    assert.equal(menuComp.renderedCount, 1);
    assert.equal(menuComp.schemaOnlyCount, 0);

    const practiceHours = catalog.components.find((c) => c.type === "industry.practice-hours");
    assert.ok(practiceHours);
    assert.equal(practiceHours.renderedCount, 0);
    assert.equal(practiceHours.schemaOnlyCount, 1);

    // Custom component registered dynamically should appear automatically without hardcoding
    const customRegistry = v3.createV3Registry([
      ...v3.STARTER_V3_COMPONENTS,
      {
        type: "industry.clinic-banner",
        label: "Clinic Banner",
        tier: "industry",
        role: "body",
        variants: [
          {
            id: "compact",
            label: "Compact",
            description: "Custom schema entry",
            fields: [{ key: "heading", label: "Heading", kind: "text", required: true }],
          },
        ],
      },
    ]);
    const customCatalog = studioModel.discoverStudioCatalog(customRegistry, defaultV3RendererRegistry);
    assert.equal(customCatalog.totalComponents, catalog.totalComponents + 1);
    assert.equal(customCatalog.totalVariants, catalog.totalVariants + 1);
    assert.equal(customCatalog.schemaOnlyVariants, catalog.schemaOnlyVariants + 1);
    const customComp = customCatalog.components.find((c) => c.type === "industry.clinic-banner");
    assert.ok(customComp);
    assert.equal(customComp.variants[0].isRendered, false);
  } finally {
    if (tempDir && fs.existsSync(tempDir)) {
      fs.rmSync(tempDir, { recursive: true, force: true });
    }
  }
});

test("studio sampleData: creates valid minimal WebsiteDocumentV3 for every registered header, body, and footer variant", () => {
  for (const component of v3.defaultV3Registry.listComponents()) {
    for (const variant of component.variants) {
      const bundle = sampleData.createStudioDocumentForComponent(component.type, variant.id);
      const parsed = v3.parseWebsiteDocumentV3(bundle.doc);
      assert.equal(parsed.ok, true, `${component.type}/${variant.id}: ${parsed.ok ? "" : parsed.reason}`);
      assert.equal(bundle.role, component.role);

      if (component.role === "header") {
        assert.equal(bundle.doc.chrome.header.type, component.type);
        assert.equal(bundle.doc.chrome.header.variant, variant.id);
        assert.equal(bundle.doc.pages[0].chrome?.footer, "hidden");
      } else if (component.role === "footer") {
        assert.equal(bundle.doc.chrome.footer.type, component.type);
        assert.equal(bundle.doc.chrome.footer.variant, variant.id);
        assert.equal(bundle.doc.pages[0].chrome?.header, "hidden");
      } else {
        assert.equal(bundle.doc.pages[0].sections.length, 1);
        assert.equal(bundle.doc.pages[0].sections[0].type, component.type);
        assert.equal(bundle.doc.pages[0].sections[0].variant, variant.id);
        assert.equal(bundle.doc.pages[0].chrome?.header, "hidden");
        assert.equal(bundle.doc.pages[0].chrome?.footer, "hidden");
      }
    }
  }
});

test("studio operations: supports editing fields, options, buttons, repeatable lists, variants, and styles across body and chrome", () => {
  // Body section: core.services/cards
  let svcBundle = sampleData.createStudioDocumentForComponent("core.services", "cards");
  let doc = svcBundle.doc;
  doc = studioOps.updateInspectedData(doc, "body", svcBundle.pageId, svcBundle.sectionId, "heading", "Studio Services Updated");
  doc = studioOps.setInspectedOption(doc, "body", svcBundle.pageId, svcBundle.sectionId, "columns", 2);
  doc = studioOps.setInspectedStyle(doc, "body", svcBundle.pageId, svcBundle.sectionId, { tone: "contrast", spacing: "spacious" });

  const itemsBefore = studioOps.getInspectedSection(doc, "body", svcBundle.pageId, svcBundle.sectionId).data.items;
  const svcField = v3.defaultV3Registry.getVariant("core.services", "cards").fields.find((f) => f.key === "items");
  doc = studioOps.addInspectedListItem(
    doc,
    "body",
    svcBundle.pageId,
    svcBundle.sectionId,
    "items",
    studioOps.buildDefaultListItem(svcField, itemsBefore),
  );
  let inspected = studioOps.getInspectedSection(doc, "body", svcBundle.pageId, svcBundle.sectionId);
  assert.equal(inspected.data.heading, "Studio Services Updated");
  assert.equal(inspected.options?.columns, 2);
  assert.equal(inspected.style?.tone, "contrast");
  assert.equal(inspected.style?.spacing, "spacious");
  assert.equal(inspected.data.items.length, itemsBefore.length + 1);

  const addedId = inspected.data.items[inspected.data.items.length - 1].id;
  doc = studioOps.updateInspectedListItem(doc, "body", svcBundle.pageId, svcBundle.sectionId, "items", addedId, {
    title: "Daylight Modeling",
  });
  doc = studioOps.moveInspectedListItem(doc, "body", svcBundle.pageId, svcBundle.sectionId, "items", addedId, -1);
  doc = studioOps.removeInspectedListItem(doc, "body", svcBundle.pageId, svcBundle.sectionId, "items", addedId);
  assert.equal(v3.parseWebsiteDocumentV3(doc).ok, true);

  // Switch body variant preserving compatible heading and items
  const listStarter = sampleData.getStudioStarterData(
    "core.services",
    v3.defaultV3Registry.getVariant("core.services", "list"),
  );
  doc = studioOps.changeInspectedVariant(doc, "body", svcBundle.pageId, svcBundle.sectionId, "list", listStarter);
  inspected = studioOps.getInspectedSection(doc, "body", svcBundle.pageId, svcBundle.sectionId);
  assert.equal(inspected.variant, "list");
  assert.equal(inspected.data.heading, "Studio Services Updated");
  assert.equal(v3.parseWebsiteDocumentV3(doc).ok, true);

  // Header chrome section: core.header/navigation
  const hdrBundle = sampleData.createStudioDocumentForComponent("core.header", "navigation");
  let hdrDoc = hdrBundle.doc;
  hdrDoc = studioOps.setInspectedOption(hdrDoc, "header", hdrBundle.pageId, hdrBundle.sectionId, "showPhone", true);
  hdrDoc = studioOps.setInspectedButton(hdrDoc, "header", hdrBundle.pageId, hdrBundle.sectionId, "cta", {
    style: "outline",
    shape: "pill",
    size: "small",
  });
  assert.equal(hdrDoc.chrome.header.options?.showPhone, true);
  assert.equal(hdrDoc.chrome.header.buttons?.cta?.shape, "pill");
  assert.equal(v3.parseWebsiteDocumentV3(hdrDoc).ok, true);

  // Footer chrome section: core.footer/multi-column quickLinks list + columns
  const ftrBundle = sampleData.createStudioDocumentForComponent("core.footer", "multi-column");
  let ftrDoc = ftrBundle.doc;
  ftrDoc = studioOps.setInspectedOption(ftrDoc, "footer", ftrBundle.pageId, ftrBundle.sectionId, "columns", 4);
  const ftrField = v3.defaultV3Registry.getVariant("core.footer", "multi-column").fields.find((f) => f.key === "quickLinks");
  const initialLinks = ftrDoc.chrome.footer.data.quickLinks;
  ftrDoc = studioOps.addInspectedListItem(
    ftrDoc,
    "footer",
    ftrBundle.pageId,
    ftrBundle.sectionId,
    "quickLinks",
    studioOps.buildDefaultListItem(ftrField, initialLinks),
  );
  assert.equal(ftrDoc.chrome.footer.options?.columns, 4);
  assert.equal(ftrDoc.chrome.footer.data.quickLinks.length, initialLinks.length + 1);
  assert.equal(v3.parseWebsiteDocumentV3(ftrDoc).ok, true);
});

test("typography foundation: includes the curated OFL pairings, preserves legacy IDs, and builds on-demand Google Fonts href", () => {
  const curated = v3.V3_FONT_PAIRINGS.filter((p) => p.curated);
  assert.deepEqual(
    curated.map((p) => p.label),
    [
      "Quiet Luxury",
      "Modern Editorial",
      "Timeless Elegance",
      "Warm Artisan",
      "Modern Professional",
      "Fashion Editorial",
      "Swiss Grotesk",
      "Avant Editorial",
      "Editorial Poster",
      "Botanical Editorial",
      "Soft Modernism",
      "Luxury Atelier",
      "Creative Workshop",
      "Future Cinema",
      "Dramatic Editorial",
      "Boutique Character",
      "Editorial Reading",
    ],
  );

  // All curated fonts must be active under SIL OFL 1.1 (Google or original local foundry releases).
  for (const pairing of curated) {
    for (const id of [pairing.displayFontId, pairing.bodyFontId, ...(pairing.extraFontIds ?? [])]) {
      const font = v3.findV3FontFamily(id);
      assert.equal(font?.status, "active", `${pairing.label}: ${id}`);
      assert.equal(font?.license, "SIL OFL 1.1", `${pairing.label}: ${id}`);
    }
  }

  // Legacy pairing IDs remain intact
  assert.equal(v3.findV3FontPairing("monograph-serif").id, "monograph-serif");
  assert.equal(v3.findV3FontPairing("editorial-sans").id, "editorial-sans");
  assert.equal(v3.findV3FontPairing("atelier-sans").id, "atelier-sans");

  // On-demand Google Fonts link includes ONLY active design's families
  const quietHref = v3.resolveV3GoogleFontsHref({ theme: "light", fontPairingId: "quiet-luxury" });
  assert.ok(quietHref);
  assert.match(quietHref, /Instrument\+Serif/);
  assert.match(quietHref, /Instrument\+Sans/);
  assert.equal(quietHref.includes("Fraunces"), false);
  assert.equal(quietHref.includes("Bodoni"), false);

  // Deduplicates single-family pairings like Manrope + Manrope
  const modernProfHref = v3.resolveV3GoogleFontsHref({ theme: "light", fontPairingId: "modern-professional" });
  assert.equal((modernProfHref.match(/family=/g) ?? []).length, 1);

  // Starter Monograph Serif loads Playfair Display + Jost on demand (not globally in index.html)
  const monographHref = v3.resolveV3GoogleFontsHref({ theme: "light", fontPairingId: "monograph-serif" });
  assert.ok(monographHref);
  assert.match(monographHref, /Playfair\+Display/);
  assert.match(monographHref, /Jost/);

  // Local-only pairing returns null (no external font stylesheet request)
  assert.equal(v3.resolveV3GoogleFontsHref({ theme: "light", fontPairingId: "editorial-sans" }), null);

  // Theme resolver picks up curated typography CSS vars
  const vars = v3.resolveV3DesignVars({ theme: "light", paletteId: "travertine-ink", fontPairingId: "quiet-luxury" });
  assert.match(vars.vars["--v3-font-display"], /Instrument Serif/);
  assert.match(vars.vars["--v3-font-body"], /Instrument Sans/);

  // Fontshare ITF-licensed fonts remain deferred
  const satoshi = v3.findV3FontFamily("satoshi");
  assert.equal(satoshi?.status, "deferred");
});

test("dev route protection & v3 isolation: dev workbenches are gated by isDev and zero Subframe imports exist", () => {
  assert.equal(v3.resolveDevWorkbenchRoutes(false).length, 0);
  assert.equal(v3.resolveDevWorkbenchRoutes(true).length, 3);
  assert.equal(v3.isDevWorkbenchPath("/__section-studio", false), false);
  assert.equal(v3.isDevWorkbenchPath("/__v3-preview", false), false);
  assert.equal(v3.isDevWorkbenchPath("/__section-studio", true), true);
  assert.equal(v3.isDevWorkbenchPath("/__v3-preview", true), true);
  assert.equal(v3.isDevWorkbenchPath("/__v3-preview/frame", true), true);

  const appSource = fs.readFileSync(path.join(ROOT, "src/App.tsx"), "utf8");
  assert.match(appSource, /import\.meta\.env\.DEV/);
  assert.match(appSource, /\/__section-studio/);

  const v3Files = collectFiles(path.join(ROOT, "src/site/v3"), (n) => n.endsWith(".ts") || n.endsWith(".tsx"));
  for (const file of v3Files) {
    const content = fs.readFileSync(file, "utf8");
    assert.equal(content.includes("@subframe/core"), false, `${file} must not import @subframe/core`);
    assert.equal(content.includes("@/ui"), false, `${file} must not import @/ui`);
  }
});
