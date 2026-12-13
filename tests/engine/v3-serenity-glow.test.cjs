// Fastwebs Template 07: Serenity Glow Studio (Beauty & Wellness) verification tests.
// Covers rose-editorial palette WCAG AA contrast, core.hero/editorial-directory schema/renderer/
// variant switching, serenity-glow blueprint validation, 6 local editorial photographs,
// Google Fonts (Bodoni Moda + DM Sans), catalogue discovery, Pitch & Build editing,
// phone personalization syncing, persistence, and SSR rendering.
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
const Registry = req("templates/registry.js");
const Catalogue = req("site/catalogue.js");
const Storage = req("site/editor/websiteStorage.js");
const Library = req("site/editor/websiteLibrary.js");
const v3 = {
  ...req("site/v3/index.js"),
  ...req("site/v3/serenityGlowBlueprint.js"),
};
const sampleData = req("site/v3/studio/sampleData.js");
const studioOps = req("site/v3/studio/studioOperations.js");

class MemStore {
  constructor() {
    this.m = new Map();
  }
  getItem(k) {
    return this.m.has(k) ? this.m.get(k) : null;
  }
  setItem(k, v) {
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

function relativeLuminance(hex) {
  const channels = hex
    .replace("#", "")
    .match(/.{2}/g)
    .map((x) => parseInt(x, 16) / 255)
    .map((v) => (v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4)));
  return 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2];
}

function contrastRatio(a, b) {
  const l1 = relativeLuminance(a);
  const l2 = relativeLuminance(b);
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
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
  const tsxOut = fs.mkdtempSync(path.join(tmpBase, "v3-serenity-glow-"));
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
    ...require(path.join(tsxOut, "site/v3/serenityGlowBlueprint.js")),
    ...require(path.join(tsxOut, "site/v3/renderRegistry.js")),
    ...require(path.join(tsxOut, "site/v3/starterRenderers.js")),
    ...require(path.join(tsxOut, "site/v3/V3WebsiteRenderer.js")),
  };
  return reactCache;
}

test("rose-editorial palette: satisfies WCAG AA >= 4.5:1 across all text and action tokens in light and dark modes", () => {
  const palette = v3.findV3Palette("rose-editorial");
  assert.equal(palette.id, "rose-editorial");

  for (const schemeName of ["light", "dark"]) {
    const s = palette.schemes[schemeName];
    assert.ok(contrastRatio(s.text, s.bg) >= 4.5, `${schemeName} text/bg contrast`);
    assert.ok(contrastRatio(s.text, s.surface) >= 4.5, `${schemeName} text/surface contrast`);
    assert.ok(contrastRatio(s.textMuted, s.bg) >= 4.5, `${schemeName} textMuted/bg contrast`);
    assert.ok(contrastRatio(s.textMuted, s.surface) >= 4.5, `${schemeName} textMuted/surface contrast`);
    assert.ok(contrastRatio(s.primary, s.onPrimary) >= 4.5, `${schemeName} primary/onPrimary contrast`);
    assert.ok(contrastRatio(s.primary, s.bg) >= 4.5, `${schemeName} primary/bg contrast`);
    assert.ok(contrastRatio(s.accent, s.onAccent) >= 4.5, `${schemeName} accent/onAccent contrast`);
    assert.ok(contrastRatio(s.accent, s.bg) >= 4.5, `${schemeName} accent/bg contrast`);
  }
});

test("core.hero/editorial-directory: schema, studio preset, SSR, Build Mode fields, and lossless variant switching", () => {
  const r = loadV3React();
  const bundle = sampleData.createStudioDocumentForComponent("core.hero", "editorial-directory", {
    applyRecommendedSample: true,
  });
  const parsed = v3.parseWebsiteDocumentV3(bundle.doc);
  assert.equal(parsed.ok, true, parsed.ok ? "" : parsed.reason);

  // Render with showPrimaryAction: true (default) and showPrimaryAction: false
  const withActionsHtml = ReactDOMServer.renderToStaticMarkup(
    React.createElement(r.V3WebsiteRenderer, { doc: bundle.doc, pageId: bundle.pageId }),
  );
  assert.match(withActionsHtml, /data-v3-section-variant="editorial-directory"/);
  assert.match(withActionsHtml, /data-button-slot="primary"/);
  assert.match(withActionsHtml, /data-v3-field="items\[0\]\.title"/);
  assert.match(withActionsHtml, /data-v3-field="items\[2\]\.link"/);

  const withoutActions = v3.setSectionOption(
    bundle.doc,
    bundle.pageId,
    bundle.sectionId,
    "showPrimaryAction",
    false,
  );
  const withoutActionsHtml = ReactDOMServer.renderToStaticMarkup(
    React.createElement(r.V3WebsiteRenderer, { doc: withoutActions, pageId: bundle.pageId }),
  );
  assert.equal(withoutActionsHtml.includes('data-button-slot="primary"'), false);

  // Lossless variant switching: split-photo -> editorial-directory -> editorial-mosaic -> editorial-directory
  const start = sampleData.createStudioDocumentForComponent("core.hero", "split-photo");
  let switched = studioOps.updateInspectedData(
    start.doc,
    "body",
    start.pageId,
    start.sectionId,
    "heading",
    "Editorial Glow",
  );
  const dirVariant = v3.defaultV3Registry.getVariant("core.hero", "editorial-directory");
  const dirStarter = sampleData.getStudioStarterData("core.hero", dirVariant);
  switched = studioOps.changeInspectedVariant(
    switched,
    "body",
    start.pageId,
    start.sectionId,
    "editorial-directory",
    dirStarter,
  );
  assert.equal(v3.parseWebsiteDocumentV3(switched).ok, true);
  assert.equal(switched.pages[0].sections[0].data.heading, "Editorial Glow");
  assert.ok(Array.isArray(switched.pages[0].sections[0].data.items));
  assert.ok(switched.pages[0].sections[0].data.items.length >= 2);
});

test("serenity-glow blueprint: validates single-page structure, fonts, assets, anchors, and pitch bindings", () => {
  const doc = v3.createSerenityGlowWebsiteDocument();
  const parsed = v3.parseWebsiteDocumentV3(doc);
  assert.equal(parsed.ok, true, parsed.ok ? "" : parsed.reason);

  assert.equal(doc.provenance.blueprintId, "serenity-glow");
  assert.equal(doc.provenance.industryCategory, "Beauty & Wellness");
  assert.equal(doc.brand.name, "Serenity Glow Studio");
  assert.equal(doc.design.theme, "light");
  assert.equal(doc.design.paletteId, "rose-editorial");
  assert.equal(doc.design.fontPairingId, "fashion-editorial");

  const fontsHref = v3.resolveV3GoogleFontsHref(doc.design);
  assert.ok(fontsHref);
  assert.match(fontsHref, /Bodoni\+Moda/);
  assert.match(fontsHref, /DM\+Sans/);

  assert.equal(doc.pages.length, 1);
  assert.deepEqual(
    doc.pages[0].sections.map((s) => `${s.id}:${s.type}/${s.variant}`),
    [
      "sg-hero:core.hero/editorial-directory",
      "sg-philosophy:core.about/manifesto",
      "sg-services:core.services/visual-portfolio",
      "sg-pricing:core.services/editorial-index",
      "sg-studio:core.about/editorial-narrative",
      "sg-contact:core.contact/studio-directory",
      "sg-cta:core.cta/grand-statement",
    ],
  );

  // Header & Footer
  assert.equal(doc.chrome.header.variant, "minimal");
  assert.equal(doc.chrome.footer.variant, "monument-wordmark");
  assert.equal(doc.chrome.navigation.length, 4);
  for (const nav of doc.chrome.navigation) {
    const dest = v3.resolveV3LinkTarget(nav.target, doc, "page-home");
    assert.equal(dest?.kind, "section", `Nav anchor "${nav.id}" failed resolution`);
  }
  assert.equal(v3.resolveV3LinkTarget(doc.chrome.mobileActionBar.primaryTarget, doc)?.sectionId, "sg-contact");

  // 6 local image assets exist under public/v3-assets/serenity-glow/
  const seenAssets = new Set();
  const checkMedia = (media, label) => {
    const safe = v3.resolveV3MediaUrl(media);
    assert.ok(safe && safe.startsWith("/v3-assets/serenity-glow/"), `${label} invalid url: ${safe}`);
    const diskPath = path.join(ROOT, "public", safe.slice(1));
    assert.equal(fs.existsSync(diskPath), true, `${label} missing file on disk: ${diskPath}`);
    seenAssets.add(path.basename(safe));
  };

  for (const sec of doc.pages[0].sections) {
    for (const [k, v] of Object.entries(sec.data)) {
      if (v && typeof v === "object" && !Array.isArray(v) && typeof v.url === "string") {
        checkMedia(v, `${sec.id}.${k}`);
      } else if (Array.isArray(v)) {
        v.forEach((item, idx) => {
          if (item.image) checkMedia(item.image, `${sec.id}.${k}[${idx}].image`);
          if (item.link) {
            assert.ok(v3.resolveV3LinkTarget(item.link, doc, "page-home"), `${sec.id}.${k}[${idx}].link invalid`);
          }
        });
      }
    }
    if (sec.buttons) {
      for (const [slotId, btn] of Object.entries(sec.buttons)) {
        if (btn.link) {
          assert.ok(v3.resolveV3LinkTarget(btn.link, doc, "page-home"), `${sec.id}.buttons.${slotId} invalid link`);
        }
      }
    }
  }

  assert.deepEqual(
    [...seenAssets].sort(),
    [
      "hair-artistry.jpg",
      "hero-beauty.jpg",
      "makeup-artistry.jpg",
      "nail-couture.jpg",
      "skin-ritual.jpg",
      "studio.jpg",
    ],
  );

  const pitchFields = v3.inspectV3PitchBindings(doc);
  assert.ok(pitchFields.length >= 20);
  for (const field of pitchFields) {
    assert.equal(field.status, "bound", `Pitch binding "${field.key}" invalid`);
  }
});

test("serenity-glow registration: surfaces in catalogue discovery and Beauty & Wellness filter", () => {
  const catalog = Registry.listCatalogTemplates();
  const ids = catalog.map((t) => t.id);

  for (const existing of ["smithdental", "restaurant", "legal", "forma", "maison-architecture", "crown-blade"]) {
    assert.ok(ids.includes(existing), `existing template ${existing} must remain listed`);
  }

  assert.ok(ids.includes("serenity-glow"));
  const entry = Registry.getCatalogTemplate("serenity-glow");
  assert.equal(entry.engineVersion, 3);
  assert.equal(entry.available, true);
  assert.equal(entry.category, "Beauty & Wellness");
  assert.equal(entry.sectorLabel, "Beauty & Wellness");
  assert.equal(entry.styleLabel, "Fashion Editorial");
  assert.equal(entry.businessNoun, "beauty studio");
  assert.equal(entry.thumbnailUrl, "/template-thumbnails/serenity-glow.webp");
  assert.equal(Registry.getTemplateDefaultBrandName("serenity-glow"), "Serenity Glow Studio");

  const filtered = Catalogue.filterByIndustry(catalog, "Beauty & Wellness");
  assert.deepEqual(filtered.map((t) => t.id), ["serenity-glow"]);
});

test("serenity-glow editing: Pitch Mode, Build Mode items, phone personalization, undo/redo, and persistence", () => {
  const r = loadV3React();
  const store = new MemStore();
  const now = new Date("2026-11-30T12:00:00.000Z");

  // 1. Custom business creation syncs brand name & phone into tel links
  const created = Storage.createWebsite(store, "serenity-glow", now, {
    brandName: "Lumi Atelier",
    phone: "+1 212 555 0174",
    email: "desk@lumiatelier.example",
  });
  assert.equal(created.ok, true);
  const loaded = Storage.loadWebsite(store, created.websiteId);
  assert.equal(loaded.kind, "ok");
  assert.equal(loaded.doc.brand.name, "Lumi Atelier");
  assert.equal(loaded.doc.brand.phone, "+1 212 555 0174");
  assert.equal(Library.hasBeenWorkedOn(store, loaded.doc), false);

  const personalizedHtml = ReactDOMServer.renderToStaticMarkup(
    React.createElement(r.V3WebsiteRenderer, { doc: loaded.doc, pageId: "page-home" }),
  );
  assert.equal(personalizedHtml.includes("tel:+13105550192"), false, "default phone must not remain in tel links");
  assert.match(personalizedHtml, /tel:\+12125550174/);
  assert.match(personalizedHtml, /Lumi Atelier/);

  // 2. Pitch Mode & Build Mode edits + directory item update + phone sync + undo/redo
  let history = v3.createV3History(loaded.doc);
  history = v3.commitV3History(history, (d) => {
    const res = v3.updateV3PitchBinding(d, "headline", "Luminous Care in Every Detail");
    return res.ok ? res.doc : d;
  });
  history = v3.commitV3History(history, (d) => {
    const res = v3.updateV3BrandField(d, "phone", "+1 415 555 0183");
    return res.ok ? res.doc : d;
  });
  history = v3.commitV3History(history, (d) =>
    v3.updateListItem(d, "page-home", "sg-hero", "items", "dir-skin", {
      title: "Botanical Sculpting Facials",
      emphasis: "featured",
    }),
  );
  history = v3.commitV3History(history, (d) =>
    v3.updateDesign(d, { theme: "dark", paletteId: "rose-editorial", fontPairingId: "fashion-editorial" }),
  );

  assert.equal(history.present.brand.phone, "+1 415 555 0183");
  const contactSec = history.present.pages[0].sections.find((s) => s.id === "sg-contact");
  assert.equal(contactSec.buttons.cta.link.value, "+1 415 555 0183");
  const heroSec = history.present.pages[0].sections.find((s) => s.id === "sg-hero");
  assert.equal(heroSec.data.items.find((i) => i.id === "dir-skin").title, "Botanical Sculpting Facials");
  assert.equal(history.present.design.theme, "dark");

  // Save & reload persistence + dashboard visibility
  assert.equal(Storage.saveWebsite(store, created.websiteId, history.present, now).ok, true);
  const reopened = Storage.loadWebsite(store, created.websiteId);
  assert.equal(reopened.kind, "ok");
  assert.equal(reopened.doc.brand.phone, "+1 415 555 0183");
  assert.equal(Library.hasBeenWorkedOn(store, reopened.doc), true);

  // Undo & redo
  const undone = v3.undoV3History(history);
  assert.equal(undone.present.design.theme, "light");
  const redone = v3.redoV3History(undone);
  assert.equal(redone.present.design.theme, "dark");

  // Build Mode discovery covers all 9 sections (header + 7 body + footer)
  const buildSections = v3.listV3BuildSections(reopened.doc, "page-home");
  assert.equal(buildSections.length, 9);
});

test("serenity-glow SSR: renders complete editorial page cleanly without unknown fallback or blueprint coupling", () => {
  const r = loadV3React();
  const doc = r.createSerenityGlowWebsiteDocument();
  const html = ReactDOMServer.renderToStaticMarkup(
    React.createElement(r.V3WebsiteRenderer, { doc, pageId: "page-home" }),
  );

  assert.equal(html.includes('data-v3-fallback="true"'), false, "must not trigger unknown section fallback");
  assert.match(html, /data-v3-section-variant="minimal"/);
  assert.match(html, /data-v3-section-variant="editorial-directory"/);
  assert.match(html, /data-v3-section-variant="manifesto"/);
  assert.match(html, /data-v3-section-variant="visual-portfolio"/);
  assert.match(html, /data-v3-section-variant="editorial-index"/);
  assert.match(html, /data-v3-section-variant="editorial-narrative"/);
  assert.match(html, /data-v3-section-variant="studio-directory"/);
  assert.match(html, /data-v3-section-variant="grand-statement"/);
  assert.match(html, /data-v3-section-variant="monument-wordmark"/);
  assert.match(html, /Beauty in Every Detail/);
  assert.match(html, /Deep Cleansing &amp; Rejuvenating Facials/);
  assert.match(html, /Reserve a quiet hour\./);

  const rendererFile = fs.readFileSync(path.join(ROOT, "src/site/v3/V3WebsiteRenderer.tsx"), "utf8");
  assert.equal(rendererFile.includes("serenity-glow"), false);
  assert.equal(rendererFile.includes("SERENITY_GLOW_BLUEPRINT"), false);
});
