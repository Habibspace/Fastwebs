// Fastwebs Template 06: Crown & Blade (Barbershop & Grooming) verification tests.
// Verifies blueprint validation, Alabaster & Bronze (light) palette + Swiss Grotesk typography,
// 6 local image assets, unified catalogue discovery, Pitch & Build editing, dynamic telephone
// action syncing on brand personalization, persistence/dashboard status, and SSR rendering.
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
  ...req("site/v3/crownBladeBlueprint.js"),
};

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
  const tsxOut = fs.mkdtempSync(path.join(tmpBase, "v3-crown-blade-"));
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
    ...require(path.join(tsxOut, "site/v3/crownBladeBlueprint.js")),
    ...require(path.join(tsxOut, "site/v3/renderRegistry.js")),
    ...require(path.join(tsxOut, "site/v3/starterRenderers.js")),
    ...require(path.join(tsxOut, "site/v3/V3WebsiteRenderer.js")),
  };
  return reactCache;
}

test("crown-blade blueprint: materializes valid WebsiteDocumentV3 with light Alabaster & Bronze + Swiss Grotesk design", () => {
  const doc = v3.createCrownBladeWebsiteDocument();
  const parsed = v3.parseWebsiteDocumentV3(doc);
  assert.equal(parsed.ok, true, parsed.ok ? "" : parsed.reason);

  assert.equal(doc.provenance.blueprintId, "crown-blade");
  assert.equal(doc.provenance.industryCategory, "Barbershop & Grooming");
  assert.equal(doc.brand.name, "Crown & Blade");
  assert.equal(doc.design.theme, "light");
  assert.equal(doc.design.paletteId, "alabaster-bronze");
  assert.equal(doc.design.fontPairingId, "swiss-grotesk");

  assert.equal(doc.pages.length, 1);
  assert.deepEqual(
    doc.pages[0].sections.map((s) => `${s.id}:${s.type}/${s.variant}`),
    [
      "cb-hero:core.hero/typographic-monument",
      "cb-services:core.services/editorial-index",
      "cb-about:core.about/editorial-narrative",
      "cb-gallery:core.gallery/curated-mosaic",
      "cb-faq:core.faq/accordion",
      "cb-contact:core.contact/studio-directory",
      "cb-cta:core.cta/grand-statement",
    ],
  );

  const designVars = v3.resolveV3DesignVars(doc.design);
  assert.equal(designVars.scheme, "light");
  assert.equal(designVars.vars["--v3-bg"], "#FAF7F1");
  assert.equal(designVars.vars["--v3-accent"], "#7D562E");
});

test("crown-blade blueprint: all anchors, links, pitch bindings, and 6 local image assets resolve cleanly", () => {
  const doc = v3.createCrownBladeWebsiteDocument();

  assert.equal(doc.chrome.navigation.length, 4);
  for (const nav of doc.chrome.navigation) {
    const dest = v3.resolveV3LinkTarget(nav.target, doc, "page-home");
    assert.equal(dest?.kind, "section", `Nav anchor "${nav.id}" failed resolution`);
  }
  assert.equal(v3.resolveV3LinkTarget(doc.chrome.header.buttons.cta.link, doc)?.sectionId, "cb-contact");
  assert.equal(v3.resolveV3LinkTarget(doc.chrome.mobileActionBar.primaryTarget, doc)?.sectionId, "cb-contact");

  const seenAssets = new Set();
  const checkMedia = (media, label) => {
    const safe = v3.resolveV3MediaUrl(media);
    assert.ok(safe && safe.startsWith("/v3-assets/crown-blade/"), `${label} invalid url: ${safe}`);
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
    ["barber.jpg", "beard.jpg", "classic.jpg", "fade.jpg", "hero.jpg", "shop.jpg"],
  );

  // Pitch bindings (14 bindings: headline, heroBody, heroCta, service1..5, service1..5Details, about)
  const pitchFields = v3.inspectV3PitchBindings(doc);
  assert.equal(pitchFields.length, 14);
  for (const field of pitchFields) {
    assert.equal(field.status, "bound", `Pitch binding "${field.key}" invalid`);
  }
});

test("crown-blade registration: surfaces in catalogue discovery and category filter without affecting existing templates", () => {
  const catalog = Registry.listCatalogTemplates();
  const ids = catalog.map((t) => t.id);

  for (const existing of ["smithdental", "restaurant", "legal", "forma", "maison-architecture"]) {
    assert.ok(ids.includes(existing), `existing template ${existing} must remain listed`);
  }

  assert.ok(ids.includes("crown-blade"));
  const entry = Registry.getCatalogTemplate("crown-blade");
  assert.equal(entry.engineVersion, 3);
  assert.equal(entry.available, true);
  assert.equal(entry.category, "Barbershop & Grooming");
  assert.equal(entry.sectorLabel, "Barbershop");
  assert.equal(entry.styleLabel, "Bold Editorial");
  assert.equal(entry.businessNoun, "barbershop");
  assert.equal(entry.thumbnailUrl, "/template-thumbnails/crown-blade.webp");
  assert.equal(Registry.getTemplateDefaultBrandName("crown-blade"), "Crown & Blade");

  const filtered = Catalogue.filterByIndustry(catalog, "Barbershop & Grooming");
  assert.deepEqual(filtered.map((t) => t.id), ["crown-blade"]);
});

test("crown-blade editing, telephone action personalization, undo/redo, and persistence", () => {
  const r = loadV3React();
  const store = new MemStore();
  const now = new Date("2026-11-30T12:00:00.000Z");

  // 1. Personalization via website creation / URL brand values updates all phone actions
  const created = Storage.createWebsite(store, "crown-blade", now, {
    brandName: "Kingfisher Barbers",
    phone: "+1 415 555 0199",
    email: "desk@kingfisher.example",
  });
  assert.equal(created.ok, true);
  const loaded = Storage.loadWebsite(store, created.websiteId);
  assert.equal(loaded.kind, "ok");
  assert.equal(loaded.doc.brand.name, "Kingfisher Barbers");
  assert.equal(loaded.doc.brand.phone, "+1 415 555 0199");
  assert.equal(Library.hasBeenWorkedOn(store, loaded.doc), false);

  const personalizedHtml = ReactDOMServer.renderToStaticMarkup(
    React.createElement(r.V3WebsiteRenderer, { doc: loaded.doc, pageId: "page-home" }),
  );
  assert.equal(personalizedHtml.includes("tel:+12125550142"), false, "default phone must not remain in tel links");
  assert.match(personalizedHtml, /tel:\+14155550199/);
  assert.match(personalizedHtml, /Kingfisher Barbers/);

  // 2. Pitch Mode & Build Mode edits + telephone update + undo/redo
  let history = v3.createV3History(loaded.doc);
  history = v3.commitV3History(history, (d) => {
    const res = v3.updateV3PitchBinding(d, "headline", "Sharp fades. Timeless craft.");
    return res.ok ? res.doc : d;
  });
  history = v3.commitV3History(history, (d) => {
    const res = v3.updateV3BrandField(d, "phone", "+1 646 555 0101");
    return res.ok ? res.doc : d;
  });
  history = v3.commitV3History(history, (d) =>
    v3.updateDesign(d, { theme: "dark", paletteId: "obsidian-ivory", fontPairingId: "editorial-serif" }),
  );

  assert.equal(history.present.brand.phone, "+1 646 555 0101");
  const contactSec = history.present.pages[0].sections.find((s) => s.id === "cb-contact");
  assert.equal(contactSec.buttons.cta.link.value, "+1 646 555 0101");
  assert.equal(history.present.design.theme, "dark");

  // Save & reload persistence + dashboard visibility
  assert.equal(Storage.saveWebsite(store, created.websiteId, history.present, now).ok, true);
  const reopened = Storage.loadWebsite(store, created.websiteId);
  assert.equal(reopened.kind, "ok");
  assert.equal(reopened.doc.brand.phone, "+1 646 555 0101");
  assert.equal(Library.hasBeenWorkedOn(store, reopened.doc), true);

  // Undo & redo
  const undone = v3.undoV3History(history);
  assert.equal(undone.present.design.theme, "light");
  const redone = v3.redoV3History(undone);
  assert.equal(redone.present.design.theme, "dark");

  // Explicit custom button link override is preserved if brand.phone later changes
  const customLinkDoc = v3.setButtonConfig(history.present, "page-home", "cb-contact", "cta", {
    shape: "square",
    link: { type: "phone", value: "+1 800 555 9999" },
  });
  const afterBrandPhoneChange = v3.updateBrand(customLinkDoc, { phone: "+1 312 555 0177" });
  const customContact = afterBrandPhoneChange.pages[0].sections.find((s) => s.id === "cb-contact");
  assert.equal(customContact.buttons.cta.link.value, "+1 800 555 9999");

  // Build Mode discovery lists sections cleanly
  const buildSections = v3.listV3BuildSections(reopened.doc, "page-home");
  assert.equal(buildSections.length, 9); // header + 7 body sections + footer
});

test("crown-blade SSR: renders full single-page layout cleanly with zero fallbacks or renderer coupling", () => {
  const r = loadV3React();
  const doc = r.createCrownBladeWebsiteDocument();
  const html = ReactDOMServer.renderToStaticMarkup(
    React.createElement(r.V3WebsiteRenderer, { doc, pageId: "page-home" }),
  );

  assert.equal(html.includes('data-v3-fallback="true"'), false, "must not trigger unknown section fallback");
  assert.match(html, /data-v3-section-variant="inset-frame"/);
  assert.match(html, /data-v3-section-variant="monument-wordmark"/);
  assert.match(html, /data-v3-section-variant="typographic-monument"/);
  assert.match(html, /data-v3-section-variant="editorial-index"/);
  assert.match(html, /data-v3-section-variant="editorial-narrative"/);
  assert.match(html, /data-v3-section-variant="curated-mosaic"/);
  assert.match(html, /data-v3-section-variant="accordion"/);
  assert.match(html, /data-v3-section-variant="studio-directory"/);
  assert.match(html, /data-v3-section-variant="grand-statement"/);
  assert.match(html, /Look sharp\. Live bold\./);
  assert.match(html, /Good hair\. No guesswork\./);
  assert.match(html, /Your chair awaits\./);

  const rendererFile = fs.readFileSync(path.join(ROOT, "src/site/v3/V3WebsiteRenderer.tsx"), "utf8");
  assert.equal(rendererFile.includes("crown-blade"), false);
  assert.equal(rendererFile.includes("CROWN_BLADE_BLUEPRINT"), false);
});
