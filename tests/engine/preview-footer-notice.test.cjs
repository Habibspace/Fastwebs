// Verification for shared client preview footer disclaimer notice on V3 previews.
// Ensures copy, external new-tab Fastwebs link, light/dark adaptation, mobile/desktop layout classes,
// normal document flow (non-sticky/non-floating), and isolation from published/editor/template views.
// Run with: npm test

const test = require("node:test");
const assert = require("node:assert/strict");
const { spawnSync } = require("node:child_process");
const fs = require("node:fs");
const Module = require("node:module");
const path = require("node:path");
const React = require("react");
const ReactDOMServer = require("react-dom/server");

const ROOT = path.resolve(__dirname, "../..");
const OUT = process.env.TEST_OUT;
const req = (p) => require(path.join(OUT, p));

req("templates/index.js");
const v3 = req("site/v3/index.js");

let cachedMod = null;
let tempDir = null;

test.after(() => {
  if (tempDir && fs.existsSync(tempDir)) {
    fs.rmSync(tempDir, { recursive: true, force: true });
  }
});

function loadPreviewFooterNotice() {
  if (cachedMod) return cachedMod;
  const tmpBase = path.join(ROOT, "node_modules/.tmp");
  fs.mkdirSync(tmpBase, { recursive: true });
  const tsxOut = fs.mkdtempSync(path.join(tmpBase, "preview-notice-ssr-"));
  tempDir = tsxOut;

  const res = spawnSync(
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
      "src/pages/PreviewFooterNotice.tsx",
    ],
    { cwd: ROOT, shell: true, encoding: "utf8" },
  );

  const emitted = path.join(tsxOut, "pages/PreviewFooterNotice.js");
  if (!fs.existsSync(emitted)) {
    throw new Error(`Failed to emit PreviewFooterNotice.js:\n${res.stdout}\n${res.stderr}`);
  }

  const origResolve = Module._resolveFilename;
  Module._resolveFilename = function (request, parent, isMain, options) {
    if (request.startsWith("@/")) {
      return origResolve.call(this, path.join(OUT, request.slice(2)), parent, isMain, options);
    }
    return origResolve.call(this, request, parent, isMain, options);
  };
  try {
    cachedMod = require(emitted);
  } finally {
    Module._resolveFilename = origResolve;
  }
  return cachedMod;
}

test("PreviewFooterNotice renders exact copy, new-tab homepage link, normal flow, and responsive classes for V3 light & dark themes", () => {
  const { PreviewFooterNotice } = loadPreviewFooterNotice();
  const entry = v3.getV3BlueprintEntry("maison-architecture");
  assert.ok(entry?.blueprint);
  const baseDoc = v3.createV3TemplateCopyDocument(entry.blueprint);

  for (const theme of ["light", "dark"]) {
    const doc = { ...baseDoc, design: { ...baseDoc.design, theme } };
    const html = ReactDOMServer.renderToStaticMarkup(
      React.createElement(PreviewFooterNotice, { doc }),
    );

    assert.match(html, /This is a preview of your brand’s website\. not published yet\./);
    assert.match(html, /Made with /);
    assert.match(html, /<a[^>]*href="\/"[^>]*target="_blank"[^>]*rel="noopener noreferrer"[^>]*>Fastwebs ↗<\/a>/);
    assert.match(html, /border-t border-solid/);
    assert.match(html, /flex-col items-center/);
    assert.match(html, /sm:flex-row sm:items-center sm:justify-between/);
    assert.doesNotMatch(html, /\b(sticky|fixed|absolute)\b/);

    const expectedVars = v3.resolveV3DesignVars(doc.design);
    assert.ok(html.includes(expectedVars.vars["--v3-bg"]), `Expected V3 ${theme} bg token`);
    assert.ok(html.includes(expectedVars.vars["--v3-text-muted"]), `Expected V3 ${theme} muted token`);
  }
});

test("PreviewFooterNotice clears V3 fixed mobile action bar only when enabled", () => {
  const { PreviewFooterNotice } = loadPreviewFooterNotice();
  const entry = v3.getV3BlueprintEntry("crown-blade");
  assert.ok(entry?.blueprint);
  const docWithBar = v3.createV3TemplateCopyDocument(entry.blueprint);
  const docWithoutBar = {
    ...docWithBar,
    chrome: { ...docWithBar.chrome, mobileActionBar: { enabled: false, phoneAction: false, primaryLabel: "" } },
  };

  const withBarHtml = ReactDOMServer.renderToStaticMarkup(
    React.createElement(PreviewFooterNotice, { doc: docWithBar }),
  );
  const withoutBarHtml = ReactDOMServer.renderToStaticMarkup(
    React.createElement(PreviewFooterNotice, { doc: docWithoutBar }),
  );

  assert.match(withBarHtml, /pb-\[4\.75rem\] md:py-3/);
  assert.doesNotMatch(withoutBarHtml, /pb-\[4\.75rem\]/);
});

test("Shared preview pages relocate disclaimer below footer and non-client routes never include it", () => {
  const publicPreview = fs.readFileSync(path.join(ROOT, "src/pages/PublicPreviewPage.tsx"), "utf8");
  const draftPreview = fs.readFileSync(path.join(ROOT, "src/pages/DraftPreviewPage.tsx"), "utf8");

  for (const [name, src] of [
    ["PublicPreviewPage.tsx", publicPreview],
    ["DraftPreviewPage.tsx", draftPreview],
  ]) {
    assert.doesNotMatch(src, /A website concept, not a live site/, `${name} must remove old top notice`);
    assert.doesNotMatch(src, /Draft shared/, `${name} must remove old draft top notice`);

    const v3RenderIdx = src.indexOf("<LazyV3WebsiteRenderer");
    const v3NoticeIdx = src.indexOf("<PreviewFooterNotice doc=");
    assert.ok(v3RenderIdx !== -1 && v3NoticeIdx > v3RenderIdx, `${name} V3 notice must render after renderer`);
  }

  const excludedFiles = [
    "src/site/v3/V3WebsiteRenderer.tsx",
    "src/pages/TemplateViewerPage.tsx",
    "src/pages/WebsitePreviewPage.tsx",
    "src/pages/EditorPage.tsx",
    "src/site/editor/v3/V3WebsiteEditor.tsx",
    "src/site/preview/SiteFramePage.tsx",
    "src/site/preview/V3FramePage.tsx",
  ];
  for (const rel of excludedFiles) {
    const content = fs.readFileSync(path.join(ROOT, rel), "utf8");
    assert.doesNotMatch(content, /PreviewFooterNotice/, `${rel} must not include PreviewFooterNotice`);
    assert.doesNotMatch(content, /not published yet/, `${rel} must not contain preview disclaimer text`);
  }
});
