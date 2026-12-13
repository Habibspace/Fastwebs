const test = require("node:test");
const assert = require("node:assert/strict");
const { execFileSync } = require("node:child_process");
const fs = require("node:fs");
const path = require("node:path");

const ROOT = path.resolve(__dirname, "../..");
const OUT = process.env.TEST_OUT;
const req = (p) => require(path.join(OUT, p));

const { normalizeCanvasScale, canvasUnits } = req("site/v3/preview/canvasScale.js");
const { createSectionPreviewDocument } = req("site/editor/v3/sectionPreviewDocument.js");
const v3 = {
  ...req("site/v3/index.js"),
  ...req("site/v3/maisonBlueprint.js"),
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

function compileV3RenderersInTmp() {
  const tmpBase = path.join(ROOT, "node_modules/.tmp");
  fs.mkdirSync(tmpBase, { recursive: true });
  const tempDir = fs.mkdtempSync(path.join(tmpBase, "v3-e31-tsx-"));
  const files = [
    ...collectFiles(path.join(ROOT, "src/site/v3"), (n) => n.endsWith(".ts") || n.endsWith(".tsx"))
      .filter(
        (full) =>
          !full.includes(`${path.sep}preview${path.sep}`) &&
          !full.includes(`${path.sep}studio${path.sep}`),
      ),
    ...collectFiles(
      path.join(ROOT, "src/site"),
      (n) => n.endsWith(".ts") && !n.includes("SiteRenderer") && !n.includes("render"),
    ),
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
  };
}

test("normalizeCanvasScale clamps finite positive scales and falls back to 1 for invalid inputs", () => {
  assert.equal(normalizeCanvasScale(0.5), 0.5);
  assert.equal(normalizeCanvasScale(1), 1);
  assert.equal(normalizeCanvasScale(2), 2);
  assert.equal(normalizeCanvasScale(0.1), 0.25);
  assert.equal(normalizeCanvasScale(10), 4);

  for (const invalid of [0, -1, NaN, Infinity, -Infinity, null, undefined, "0.5", {}]) {
    assert.equal(normalizeCanvasScale(invalid), 1);
  }
});

test("canvasUnits converts screen pixels into inverse-scaled canvas coordinates", () => {
  assert.equal(canvasUnits(36, 0.5), 72);
  assert.equal(canvasUnits(46, 2), 23);
  assert.equal(canvasUnits(36, NaN), 36);
  assert.equal(canvasUnits(36, 0), 36);
});

test("createSectionPreviewDocument isolates a single section without chrome or mutating source doc", () => {
  const source = v3.createMaisonWebsiteDocument();
  const snapshot = JSON.stringify(source);

  const preview = createSectionPreviewDocument(source, "core.faq", "accordion");
  assert.ok(preview, "expected valid preview document for core.faq/accordion");
  assert.equal(preview.pages.length, 1);
  assert.equal(preview.pages[0].id, preview.homePageId);
  assert.deepEqual(preview.pages[0].chrome, { header: "hidden", footer: "hidden" });
  assert.equal(preview.pages[0].sections.length, 1);
  assert.equal(preview.pages[0].sections[0].type, "core.faq");
  assert.equal(preview.pages[0].sections[0].variant, "accordion");
  assert.deepEqual(preview.chrome.navigation, []);
  assert.equal(preview.chrome.mobileActionBar, undefined);
  assert.equal(preview.pitchBindings, undefined);
  assert.deepEqual(preview.design, source.design);
  assert.deepEqual(preview.brand, source.brand);
  assert.equal(v3.parseWebsiteDocumentV3(preview).ok, true);

  assert.equal(createSectionPreviewDocument(source, "core.nonexistent", "default"), null);
  assert.equal(createSectionPreviewDocument(source, "core.header", "minimal"), null);
  assert.equal(JSON.stringify(source), snapshot);
});

test("createSectionPreviewDocument succeeds for every discovered addable section variant", () => {
  const source = v3.createMaisonWebsiteDocument();
  let compiled;
  try {
    compiled = compileV3RenderersInTmp();
    const { defaultV3RendererRegistry } = compiled.renderMod;
    const groups = v3.discoverBuildAddableSections(v3.defaultV3Registry, defaultV3RendererRegistry);
    assert.ok(groups.length > 0);

    for (const group of groups) {
      for (const variant of group.variants) {
        const preview = createSectionPreviewDocument(source, group.type, variant.variantId);
        assert.ok(preview, `Expected non-null preview document for ${group.type}/${variant.variantId}`);
        assert.equal(preview.pages[0].sections.length, 1);
        assert.equal(preview.pages[0].sections[0].type, group.type);
        assert.equal(preview.pages[0].sections[0].variant, variant.variantId);
      }
    }
  } finally {
    if (compiled?.tempDir && fs.existsSync(compiled.tempDir)) {
      fs.rmSync(compiled.tempDir, { recursive: true, force: true });
    }
  }
});
