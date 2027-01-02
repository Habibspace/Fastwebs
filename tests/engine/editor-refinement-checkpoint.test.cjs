// Editor Refinement Checkpoint verification tests (pure V3 architecture).
// Covers:
// 1. Image upload validation, optimization/GIF preservation paths, size caps, persistence across
//    refresh/reopen/duplication, V3 undo/redo, QuotaExceededError safety, and snapshot size bounds.
// 2. Theme card palette/button-role derivation, deduplication, light/dark token resolution,
//    on-demand Google Font loading, and clean reset without mutating unrelated content.
// 3. Direct V3 image selection fields (hero, list items, secondary pages) and overlay pointer behavior.
// 4. Shared preview footer notice placement & official Fastwebs BrandLogo + favicon assets.
//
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

req("templates/index.js");
const ImageUpload = req("site/editor/imageUpload.js");
const Storage = req("site/editor/websiteStorage.js");
const Library = req("site/editor/websiteLibrary.js");
const ThemeCatalogue = req("site/themeCatalogue/index.js");
const Snapshot = req("site/snapshot.js");
const v3 = {
  ...req("site/v3/index.js"),
  ...req("site/v3/maisonBlueprint.js"),
  ...req("site/v3/serenityGlowBlueprint.js"),
};

class MemStore {
  constructor() {
    this.m = new Map();
    this.throwQuotaOnNextSet = false;
  }
  getItem(k) {
    return this.m.has(k) ? this.m.get(k) : null;
  }
  setItem(k, v) {
    if (this.throwQuotaOnNextSet) {
      this.throwQuotaOnNextSet = false;
      const err = new Error("Storage quota exceeded");
      err.name = "QuotaExceededError";
      throw err;
    }
    this.m.set(k, v);
  }
  removeItem(k) {
    this.m.delete(k);
  }
  keys() {
    return [...this.m.keys()];
  }
}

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

let v3ReactCache = null;
let v3TempDir = null;

test.after(() => {
  if (v3TempDir && fs.existsSync(v3TempDir)) {
    fs.rmSync(v3TempDir, { recursive: true, force: true });
  }
});

function loadV3React() {
  if (v3ReactCache) return v3ReactCache;
  const tmpBase = path.join(ROOT, "node_modules/.tmp");
  fs.mkdirSync(tmpBase, { recursive: true });
  const tsxOut = fs.mkdtempSync(path.join(tmpBase, "v3-checkpoint-"));
  v3TempDir = tsxOut;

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

  v3ReactCache = {
    ...require(path.join(tsxOut, "site/v3/index.js")),
    ...require(path.join(tsxOut, "site/v3/maisonBlueprint.js")),
    ...require(path.join(tsxOut, "site/v3/renderRegistry.js")),
    ...require(path.join(tsxOut, "site/v3/starterRenderers.js")),
    ...require(path.join(tsxOut, "site/v3/V3WebsiteRenderer.js")),
  };
  return v3ReactCache;
}

// ---------------------------------------------------------------------------
// 1. Image upload lifecycle: formats, limits, GIF preservation, persistence,
//    duplication, undo/redo, quota safety, and snapshot size bounds
// ---------------------------------------------------------------------------

test("imageUpload helpers validate MIME/extensions, filenames, and raster data URLs", () => {
  assert.equal(ImageUpload.isSupportedImageFile({ name: "photo.png", type: "image/png" }), true);
  assert.equal(ImageUpload.isSupportedImageFile({ name: "photo.jpg", type: "image/jpeg" }), true);
  assert.equal(ImageUpload.isSupportedImageFile({ name: "photo.webp", type: "image/webp" }), true);
  assert.equal(ImageUpload.isSupportedImageFile({ name: "loop.gif", type: "image/gif" }), true);
  assert.equal(ImageUpload.isSupportedImageFile({ name: "photo.WEBP", type: "" }), true);
  assert.equal(ImageUpload.isSupportedImageFile({ name: "vector.svg", type: "image/svg+xml" }), false);
  assert.equal(ImageUpload.isSupportedImageFile({ name: "doc.pdf", type: "application/pdf" }), false);

  assert.equal(ImageUpload.humanizeImageFilename("hero_garden-2026.webp"), "Hero garden 2026");
  assert.equal(ImageUpload.isDataImageUrl("data:image/webp;base64,AAA"), true);
  assert.equal(ImageUpload.isDataImageUrl("https://example.com/a.jpg"), false);
});

test("readImageFileAsDataUrl rejects unsupported/oversized files cleanly, preserves GIFs, and canvas-optimizes large photos", async () => {
  const prevFileReader = global.FileReader;
  const prevImage = global.Image;
  const prevDocument = global.document;
  const prevCreateObjUrl = URL.createObjectURL;
  const prevRevokeObjUrl = URL.revokeObjectURL;

  try {
    const badType = await ImageUpload.readImageFileAsDataUrl({
      name: "evil.svg",
      type: "image/svg+xml",
      size: 512,
    });
    assert.equal(badType.ok, false);
    assert.match(badType.error, /PNG, JPG, WebP, or GIF/);

    const tooBig = await ImageUpload.readImageFileAsDataUrl({
      name: "huge.jpg",
      type: "image/jpeg",
      size: 16 * 1024 * 1024,
    });
    assert.equal(tooBig.ok, false);
    assert.match(tooBig.error, /15 MB/);

    let stubbedDataUrl = "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7";
    global.FileReader = class {
      readAsDataURL() {
        this.result = stubbedDataUrl;
        this.onload?.();
      }
    };

    let canvasCreated = false;
    global.document = {
      createElement() {
        canvasCreated = true;
        return {};
      },
    };
    const gifOk = await ImageUpload.readImageFileAsDataUrl({
      name: "sparkle.gif",
      type: "image/gif",
      size: 400 * 1024,
    });
    assert.equal(gifOk.ok, true);
    assert.equal(gifOk.dataUrl, stubbedDataUrl);
    assert.equal(canvasCreated, false, "GIF must bypass canvas flattening to preserve animation");

    stubbedDataUrl = `data:image/gif;base64,${"A".repeat(1_200_050)}`;
    const gifBig = await ImageUpload.readImageFileAsDataUrl({
      name: "huge.gif",
      type: "image/gif",
      size: 950 * 1024,
    });
    assert.equal(gifBig.ok, false);
    assert.match(gifBig.error, /900 KB/);

    const encodedDimensions = [];
    global.document = {
      createElement(tag) {
        assert.equal(tag, "canvas");
        const canvas = {
          width: 0,
          height: 0,
          getContext() {
            return { drawImage() {} };
          },
          toDataURL(mime, quality) {
            encodedDimensions.push({ w: canvas.width, h: canvas.height, mime, quality });
            if (canvas.width === 1600) {
              return `data:image/webp;base64,${"B".repeat(330_000)}`;
            }
            return "data:image/webp;base64,UklGRkYAAABXRUJQVlA4IDoAAAAQAgCdASoBAAEAAUAmJaQAA3AA/v89WAAAAA==";
          },
        };
        return canvas;
      },
    };
    global.Image = class {
      set src(_v) {
        this.naturalWidth = 3200;
        this.naturalHeight = 1600;
        this.onload?.();
      }
    };
    URL.createObjectURL = () => "blob:mock-image";
    URL.revokeObjectURL = () => {};

    const jpgOptimized = await ImageUpload.readImageFileAsDataUrl({
      name: "studio_shot.jpg",
      type: "image/jpeg",
      size: 2 * 1024 * 1024,
    });
    assert.equal(jpgOptimized.ok, true);
    assert.match(jpgOptimized.dataUrl, /^data:image\/webp;base64,/);
    assert.equal(jpgOptimized.suggestedAlt, "Studio shot");
    assert.deepEqual(
      encodedDimensions.map((d) => [d.w, d.h, d.mime, d.quality]),
      [
        [1600, 800, "image/webp", 0.84],
        [1100, 550, "image/webp", 0.74],
      ],
    );
  } finally {
    global.FileReader = prevFileReader;
    global.Image = prevImage;
    global.document = prevDocument;
    URL.createObjectURL = prevCreateObjUrl;
    URL.revokeObjectURL = prevRevokeObjUrl;
  }
});

test("uploaded images persist across save, reopen, duplicate, undo/redo, and quota errors in V3", () => {
  const sampleDataUrl =
    "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=";
  const store = new MemStore();
  const now = new Date("2026-12-01T10:00:00.000Z");

  const v3Created = Storage.createWebsite(store, "serenity-glow", now);
  assert.equal(v3Created.ok, true);
  const v3Loaded = Storage.loadWebsite(store, v3Created.websiteId);
  assert.equal(v3Loaded.kind, "ok");

  let v3Hist = v3.createV3History(v3Loaded.doc);
  v3Hist = v3.commitV3History(v3Hist, (d) =>
    v3.updateSectionData(d, "page-home", "sg-hero", "media", {
      url: sampleDataUrl,
      alt: "Uploaded beauty portrait",
      focalPoint: { x: 0.5, y: 0.5 },
    }),
  );
  assert.equal(Storage.saveWebsite(store, v3Created.websiteId, v3Hist.present, now).ok, true);

  // QuotaExceededError fails safely without corrupting previously stored site
  store.throwQuotaOnNextSet = true;
  const quotaAttempt = Storage.saveWebsite(
    store,
    v3Created.websiteId,
    v3.updateSectionData(v3Hist.present, "page-home", "sg-hero", "heading", "Should Not Overwrite"),
    now,
  );
  assert.equal(quotaAttempt.ok, false);
  assert.equal(quotaAttempt.reason, "quota");
  assert.match(quotaAttempt.message ?? "", /storage is full/i);

  const v3Reopened = Storage.loadWebsite(store, v3Created.websiteId);
  assert.equal(v3Reopened.kind, "ok");
  assert.equal(v3Reopened.doc.pages[0].sections[0].data.media.url, sampleDataUrl);

  const v3Copy = Library.duplicateWebsite(store, v3Created.websiteId, now);
  assert.equal(v3Copy.ok, true);
  const v3CopyLoaded = Storage.loadWebsite(store, v3Copy.websiteId);
  assert.equal(v3CopyLoaded.kind, "ok");
  assert.equal(v3CopyLoaded.doc.pages[0].sections[0].data.media.url, sampleDataUrl);

  const v3Undone = v3.undoV3History(v3Hist);
  assert.equal(v3Undone.present.pages[0].sections[0].data.media.url, "/v3-assets/serenity-glow/hero-beauty.jpg");
  const v3Redone = v3.redoV3History(v3Undone);
  assert.equal(v3Redone.present.pages[0].sections[0].data.media.url, sampleDataUrl);
});

test("snapshots carry small inline uploaded images across browsers and refuse oversized payloads instead of creating broken links", async () => {
  const tinyPng =
    "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=";
  const docSmall = v3.updateSectionData(v3.createSerenityGlowWebsiteDocument(), "page-home", "sg-hero", "media", {
    url: tinyPng,
    alt: "Tiny inline upload",
    focalPoint: { x: 0.5, y: 0.5 },
  });

  const snapOk = await Snapshot.makeSnapshot(docSmall, "2026-12-01T10:00:00.000Z");
  assert.equal(snapOk.ok, true, snapOk.ok ? "" : snapOk.reason);

  const opened = await Snapshot.openSnapshot(`#${snapOk.fragment}`);
  assert.equal(opened.ok, true, opened.ok ? "" : opened.reason);
  assert.equal(opened.doc.pages[0].sections[0].data.media.url, tinyPng);

  const noisy = require("node:crypto").randomBytes(140_000).toString("base64");
  const oversizedDoc = v3.updateSectionData(docSmall, "page-home", "sg-hero", "media", {
    url: `data:image/webp;base64,${noisy}`,
    alt: "Too big for URL",
    focalPoint: { x: 0.5, y: 0.5 },
  });
  assert.equal(v3.parseWebsiteDocumentV3(oversizedDoc).ok, true);

  const snapTooLarge = await Snapshot.makeSnapshot(oversizedDoc, "2026-12-01T10:00:00.000Z");
  assert.equal(snapTooLarge.ok, false);
  assert.match(snapTooLarge.reason, /too large/i);
});

// ---------------------------------------------------------------------------
// 2. Theme & Typography consistency
// ---------------------------------------------------------------------------

test("palettes and presets have no duplicate IDs, resolve light/dark modes, load fonts on demand, and reset cleanly", () => {
  const v3Ids = v3.V3_PALETTES.map((p) => p.id);
  const globalIds = ThemeCatalogue.GLOBAL_THEME_PRESETS.map((p) => p.id);
  assert.equal(new Set(v3Ids).size, v3Ids.length, "V3_PALETTES ids must be unique");
  assert.equal(new Set(globalIds).size, globalIds.length, "GLOBAL_THEME_PRESETS ids must be unique");

  const v3PaletteSet = new Set(v3Ids);
  const displayedIds = [
    ...v3Ids,
    ...ThemeCatalogue.GLOBAL_THEME_PRESETS.filter(
      (p) => p.category === "Professional" && !v3PaletteSet.has(p.id),
    ).map((p) => p.id),
    ...ThemeCatalogue.THEME_CATEGORIES.filter((c) => c !== "Base" && c !== "Professional").flatMap((c) =>
      ThemeCatalogue.GLOBAL_THEME_PRESETS.filter((p) => p.category === c && !v3PaletteSet.has(p.id)).map((p) => p.id),
    ),
  ];
  assert.equal(new Set(displayedIds).size, displayedIds.length, "V3DesignPanel displayed palettes must have zero duplicates");

  const sgDoc = v3.createSerenityGlowWebsiteDocument();
  const lightVars = v3.resolveV3DesignVars(sgDoc.design);
  const darkVars = v3.resolveV3DesignVars({ ...sgDoc.design, theme: "dark" });
  assert.notEqual(lightVars.vars["--v3-bg"], darkVars.vars["--v3-bg"]);
  assert.notEqual(lightVars.vars["--v3-primary"], darkVars.vars["--v3-primary"]);
  assert.equal(v3.resolveV3PrimaryButtonRole(sgDoc, "page-home"), "primary");

  const withBrandOverride = v3.updateDesign(sgDoc, {
    brandTheme: { preset: "midnight-luxury" },
  });
  const overrideVars = v3.resolveV3DesignVars(withBrandOverride.design);
  assert.notEqual(overrideVars.vars["--v3-primary"], lightVars.vars["--v3-primary"]);

  const defaultHref = v3.resolveV3GoogleFontsHref({
    theme: "light",
    paletteId: "travertine-ink",
    fontPairingId: "monograph-serif",
  });
  assert.ok(defaultHref);
  assert.match(defaultHref, /Playfair\+Display/);
  assert.match(defaultHref, /Jost/);
  assert.equal(
    v3.resolveV3GoogleFontsHref({
      theme: "light",
      paletteId: "travertine-ink",
      fontPairingId: "editorial-sans",
    }),
    null,
    "Local Clash Display + General Sans requires zero external font stylesheet requests",
  );

  const activeHref = v3.resolveV3GoogleFontsHref(sgDoc.design);
  assert.ok(activeHref);
  assert.match(activeHref, /Bodoni\+Moda/);
  assert.equal(activeHref.includes("Syne"), false);

  const catalogueHref = v3.resolveV3CatalogueGoogleFontsHref();
  assert.ok(catalogueHref);
  assert.match(catalogueHref, /Syne/);
  assert.match(catalogueHref, /Fraunces/);
  assert.match(catalogueHref, /Bodoni\+Moda/);

  // Resetting design back to baseline preserves edited section copy/images
  const editedCopy = v3.updateSectionData(withBrandOverride, "page-home", "sg-hero", "heading", "Custom Studio");
  const resetDesign = v3.updateDesign(editedCopy, { ...sgDoc.design, brandTheme: undefined });
  assert.deepEqual(resetDesign.design, sgDoc.design);
  assert.equal(resetDesign.pages[0].sections[0].data.heading, "Custom Studio");
});

// ---------------------------------------------------------------------------
// 3 & 4. Direct image selection fields, overlay safety, preview notice, branding
// ---------------------------------------------------------------------------

test("V3 renders editable image identifiers on hero, repeatable items, secondary pages, and preserves clickability under scrims", () => {
  const r = loadV3React();
  const maison = r.createMaisonWebsiteDocument();
  const homeHtml = ReactDOMServer.renderToStaticMarkup(
    React.createElement(r.V3WebsiteRenderer, { doc: maison, pageId: maison.homePageId }),
  );
  assert.match(homeHtml, /data-v3-field="media"/);
  assert.match(homeHtml, /data-v3-field="secondaryMedia"/);
  assert.match(homeHtml, /data-v3-field="items\[0\]\.image"/);
  assert.match(homeHtml, /pointer-events-none/);
  assert.equal(homeHtml.includes("/brand/logo-"), false, "Client V3 home page must never render platform logo");
  assert.equal(homeHtml.includes("Made with Fastwebs"), false, "Renderer itself must not embed preview footer notice");

  const secondaryPage = maison.pages.find((p) => p.id !== maison.homePageId);
  assert.ok(secondaryPage, "Maison must have secondary pages");
  const secondaryHtml = ReactDOMServer.renderToStaticMarkup(
    React.createElement(r.V3WebsiteRenderer, { doc: maison, pageId: secondaryPage.id }),
  );
  assert.match(secondaryHtml, /data-v3-field="/);
});

test("PreviewFooterNotice is isolated to shared previews and official brand SVG + favicon assets exist", () => {
  const publicPreview = fs.readFileSync(path.join(ROOT, "src/pages/PublicPreviewPage.tsx"), "utf8");
  const draftPreview = fs.readFileSync(path.join(ROOT, "src/pages/DraftPreviewPage.tsx"), "utf8");
  const websitePreview = fs.readFileSync(path.join(ROOT, "src/pages/WebsitePreviewPage.tsx"), "utf8");
  const templateViewer = fs.readFileSync(path.join(ROOT, "src/pages/TemplateViewerPage.tsx"), "utf8");
  const previewNotice = fs.readFileSync(path.join(ROOT, "src/pages/PreviewFooterNotice.tsx"), "utf8");

  assert.match(publicPreview, /<PreviewFooterNotice\b/);
  assert.match(draftPreview, /<PreviewFooterNotice\b/);
  assert.equal(websitePreview.includes("PreviewFooterNotice"), false);
  assert.equal(templateViewer.includes("PreviewFooterNotice"), false);

  assert.equal(websitePreview.includes("Preview of your saved website. Read-only."), false);
  assert.equal(websitePreview.includes("useVisitorTheme"), false);
  assert.match(websitePreview, /Share preview/);
  assert.match(websitePreview, />\s*Edit\s*</);
  assert.match(websitePreview, /to=\{`\/editor\/\$\{editorTargetId\}`\}/);
  assert.match(websitePreview, /<ShareDraftDialog\b/);

  assert.match(previewNotice, /This is a preview of your brand’s website\. not published yet\./);
  assert.match(previewNotice, /Fastwebs ↗/);
  assert.match(previewNotice, /href="\/"/);
  assert.match(previewNotice, /target="_blank"/);

  for (const rel of [
    "public/brand/logo-text.black.svg",
    "public/brand/logo-text.white.svg",
    "public/brand/logo-icon.black.svg",
    "public/brand/logo-icon.white.svg",
    "public/favicon.svg",
    "public/favicon-32x32.png",
    "public/favicon-16x16.png",
    "public/apple-touch-icon.png",
  ]) {
    assert.equal(fs.existsSync(path.join(ROOT, rel)), true, `Missing brand asset ${rel}`);
  }
});
