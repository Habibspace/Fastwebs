// Fastwebs Universal Engine Consolidation — Phase B Step 1: Marigold & Oak (restaurant) V3 Migration tests.
// Covers ember-hearth palette contrast, industry.menu/categories schema & Studio & Build discovery,
// MARIGOLD_OAK_BLUEPRINT structure & dishes/team/gallery/pitchBindings, catalogue discovery,
// phone personalization, persistence/duplication/undo-redo/snapshots, light+dark SSR, and V2/V1 compat.
// Run with: npm test

const test = require("node:test");
const assert = require("node:assert/strict");
const { PUBLIC_TEMPLATE_IDS } = require("./fixtures/public-catalogue.cjs");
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
const Snapshot = req("site/snapshot.js");
const Storage = req("site/editor/websiteStorage.js");
const Library = req("site/editor/websiteLibrary.js");
const { buildLegacyV2Document, storeLegacyV2Envelope, makeHistoricalV2SnapshotFragment } = require("./fixtures/legacyV2Fixtures.cjs");
const v3 = req("site/v3/index.js");
const sampleData = req("site/v3/studio/sampleData.js");
const studioOps = req("site/v3/studio/studioOperations.js");
const { MARIGOLD_OAK_BLUEPRINT, createRestaurantWebsiteDocument } = req(
  "templates/restaurant/v3Blueprint.js",
);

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

function hexToRgb(hex) {
  const h = hex.replace("#", "");
  return [
    parseInt(h.slice(0, 2), 16) / 255,
    parseInt(h.slice(2, 4), 16) / 255,
    parseInt(h.slice(4, 6), 16) / 255,
  ];
}

function luminance(hex) {
  const [r, g, b] = hexToRgb(hex).map((c) =>
    c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4,
  );
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrastRatio(a, b) {
  const l1 = luminance(a);
  const l2 = luminance(b);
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
  const tsxOut = fs.mkdtempSync(path.join(tmpBase, "v3-restaurant-"));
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
    ...require(path.join(tsxOut, "site/v3/renderRegistry.js")),
    ...require(path.join(tsxOut, "site/v3/starterRenderers.js")),
    ...require(path.join(tsxOut, "site/v3/V3WebsiteRenderer.js")),
  };
  return reactCache;
}

test("ember-hearth palette meets WCAG AA contrast in both light and dark modes", () => {
  const palette = v3.findV3Palette("ember-hearth");
  assert.ok(palette, "ember-hearth palette registered");
  assert.equal(palette.id, "ember-hearth");

  for (const modeName of ["light", "dark"]) {
    const mode = palette.schemes[modeName];
    assert.ok(contrastRatio(mode.text, mode.bg) >= 7, `${modeName} text/bg AAA contrast`);
    assert.ok(contrastRatio(mode.textMuted, mode.bg) >= 4.5, `${modeName} textMuted/bg AA contrast`);
    assert.ok(contrastRatio(mode.text, mode.surface) >= 4.5, `${modeName} text/surface AA contrast`);
    assert.ok(contrastRatio(mode.onPrimary, mode.primary) >= 4.5, `${modeName} primary button AA contrast`);
    assert.ok(contrastRatio(mode.accent, mode.bg) >= 4.5, `${modeName} accent/bg AA contrast`);
  }
});

test("reusable industry.menu/categories renders grouped dishes with Build addressing and supports item edits", () => {
  const r = loadV3React();
  const schema = v3.defaultV3Registry.getComponent("industry.menu");
  assert.ok(schema);
  assert.equal(schema.tier, "industry");
  assert.equal(schema.sector, "restaurant");
  assert.ok(r.defaultV3RendererRegistry.getRenderer("industry.menu", "categories"));

  const bundle = sampleData.createStudioDocumentForComponent("industry.menu", "categories");
  assert.equal(v3.parseWebsiteDocumentV3(bundle.doc).ok, true);

  // Neutral studio sample copy must not leak Marigold & Oak copy
  const studioHtml = ReactDOMServer.renderToStaticMarkup(
    React.createElement(r.V3WebsiteRenderer, { doc: bundle.doc, pageId: bundle.pageId }),
  );
  assert.equal(studioHtml.includes('data-v3-fallback="true"'), false);
  assert.equal(/marigold/i.test(studioHtml), false);
  assert.match(studioHtml, /data-v3-section-type="industry\.menu"/);
  assert.match(studioHtml, /data-v3-section-variant="categories"/);
  assert.match(studioHtml, /data-v3-field="menuCategory\.menu-1"/);
  assert.match(studioHtml, /data-v3-field="items\[0\]\.name"/);
  assert.match(studioHtml, /data-v3-field="items\[0\]\.price"/);
  assert.match(studioHtml, /data-v3-field="items\[0\]\.description"/);

  // Add item via studioOperations and verify schema validity + category grouping
  const menuVariant = v3.defaultV3Registry.getVariant("industry.menu", "categories");
  const itemsField = menuVariant.fields.find((f) => f.key === "items");
  const existing = studioOps.getInspectedSection(bundle.doc, "body", bundle.pageId, bundle.sectionId).data.items;
  const withAdded = studioOps.addInspectedListItem(
    bundle.doc,
    "body",
    bundle.pageId,
    bundle.sectionId,
    "items",
    studioOps.buildDefaultListItem(itemsField, existing, bundle.doc),
  );
  assert.equal(v3.parseWebsiteDocumentV3(withAdded).ok, true);
  assert.equal(
    withAdded.pages[0].sections[0].data.items.length,
    existing.length + 1,
  );
});

test("restaurant blueprint validates, preserves all 12 menu dishes, photography, team, buttons, and Pitch bindings", () => {
  const reg = v3.getV3BlueprintEntry("restaurant");
  assert.ok(reg);
  assert.equal(reg.valid, true, reg.validationError);
  assert.equal(reg.available, true);

  const doc = createRestaurantWebsiteDocument();
  const parsed = v3.parseWebsiteDocumentV3(doc);
  assert.equal(parsed.ok, true, parsed.ok ? "" : parsed.reason);

  assert.equal(doc.provenance.blueprintId, "restaurant");
  assert.equal(doc.provenance.industryCategory, "Restaurant");
  assert.equal(doc.brand.name, "Marigold & Oak");
  assert.equal(doc.brand.phone, "+1 (415) 555-0120");
  assert.equal(doc.brand.email, "hello@marigoldoak.example");
  assert.equal(doc.brand.address, "Your restaurant address · Riverside");
  assert.equal(doc.design.theme, "light");
  assert.equal(doc.design.paletteId, "ember-hearth");
  assert.equal(doc.design.fontPairingId, "atelier-sans");

  assert.deepEqual(
    doc.pages.map((p) => `${p.id}:${p.slug}:${p.kind}`),
    ["page-home:/:home"],
  );

  assert.deepEqual(
    doc.pages[0].sections.map((s) => `${s.id}:${s.type}/${s.variant}`),
    [
      "mo-hero:core.hero/immersive",
      "mo-story:core.about/split-details",
      "mo-menu:industry.menu/categories",
      "mo-services:core.services/cards",
      "mo-gallery:core.gallery/curated-mosaic",
      "mo-team:core.team/cards",
      "mo-testimonials:core.testimonials/editorial-voices",
      "mo-reserve:core.cta/grand-statement",
      "mo-visit:core.contact/studio-directory",
    ],
  );

  const menu = doc.pages[0].sections.find((s) => s.id === "mo-menu");
  assert.equal(menu.data.items.length, 12);
  assert.deepEqual(
    Array.from(new Set(menu.data.items.map((item) => item.category))),
    ["Small plates", "From the oak", "Sweet"],
  );
  assert.equal(menu.data.items.find((d) => d.name === "Dry-aged ribeye").price, "$68");
  assert.equal(menu.data.items.find((d) => d.name === "Honey cake").price, "$9");

  // Navigation targets all resolve cleanly
  assert.deepEqual(
    doc.chrome.navigation.map((n) => n.label),
    ["Menu", "Our story", "Gallery", "Visit"],
  );
  for (const nav of doc.chrome.navigation) {
    const dest = v3.resolveV3LinkTarget(nav.target, doc, "page-home");
    assert.equal(dest?.kind, "section", `Nav anchor "${nav.id}" failed resolution`);
  }

  // Preview reservation and directions actions use meaningful internal targets
  const reserve = doc.pages[0].sections.find((s) => s.id === "mo-reserve");
  const reserveDest = v3.resolveV3LinkTarget(reserve.buttons.primary.link, doc, "page-home");
  assert.equal(reserveDest?.kind, "section");
  assert.equal(reserveDest?.sectionId, "mo-visit");
  assert.equal(reserve.data.primaryCtaLabel, "View visit details");
  assert.match(reserve.data.body, /not connected to a reservation service/);
  const visit = doc.pages[0].sections.find((s) => s.id === "mo-visit");
  const directions = v3.resolveV3LinkTarget(visit.data.directionsLink, doc, "page-home");
  assert.equal(directions?.kind, "section");
  assert.equal(directions?.sectionId, "mo-menu");

  assert.equal(doc.chrome.mobileActionBar.enabled, true);
  assert.equal(doc.chrome.mobileActionBar.phoneAction, true);

  // All 9 Pitch bindings bind cleanly
  const pitchFields = v3.inspectV3PitchBindings(doc);
  assert.equal(pitchFields.length, 9);
  for (const field of pitchFields) {
    assert.equal(field.status, "bound", `Pitch binding "${field.key}" invalid`);
  }

  assert.equal(MARIGOLD_OAK_BLUEPRINT.id, "restaurant");
});

test("restaurant catalogue discovery: appears once with engineVersion 3 in the public catalogue", () => {
  const catalog = Registry.listCatalogTemplates();
  const entries = catalog.filter((t) => t.id === "restaurant");
  assert.equal(entries.length, 1, "restaurant must not be duplicated in public catalogue");
  assert.deepEqual(catalog.map(({ id }) => id).sort(), PUBLIC_TEMPLATE_IDS);

  const entry = entries[0];
  assert.equal(entry.engineVersion, 3);
  assert.equal(entry.available, true);
  assert.equal(entry.name, "Marigold & Oak");
  assert.equal(entry.category, "Restaurant");
  assert.equal(entry.sectorLabel, "RESTAURANT");
  assert.equal(entry.styleLabel, "Warm");
  assert.equal(Registry.getTemplateDefaultBrandName("restaurant"), "Marigold & Oak");

  const restaurants = Catalogue.filterByIndustry(catalog, "Restaurant");
  assert.deepEqual(restaurants.map((t) => t.id), ["restaurant"]);
});

test("restaurant editing, phone sync, duplication, undo/redo, and V3 snapshot sharing", async () => {
  const r = loadV3React();
  const store = new MemStore();
  const now = new Date("2026-12-03T07:30:00.000Z");

  const created = Storage.createWebsite(store, "restaurant", now, {
    brandName: "Cedar & Coal",
    phone: "+1 503 555 0182",
    email: "table@cedarcoall.example",
  });
  assert.equal(created.ok, true);
  const loaded = Storage.loadWebsite(store, created.websiteId);
  assert.equal(loaded.kind, "ok");
  assert.equal(Storage.isV3Document(loaded.doc), true);
  assert.equal(loaded.doc.brand.name, "Cedar & Coal");
  assert.equal(loaded.doc.brand.phone, "+1 503 555 0182");
  assert.equal(Library.hasBeenWorkedOn(store, loaded.doc), false);

  // Personalized phone updates tel links cleanly
  const html = ReactDOMServer.renderToStaticMarkup(
    React.createElement(r.V3WebsiteRenderer, { doc: loaded.doc, pageId: "page-home" }),
  );
  assert.equal(html.includes("tel:+15550147720"), false);
  assert.match(html, /tel:\+15035550182/);
  assert.match(html, /Cedar &amp; Coal/);

  // Pitch Mode + brand update + undo/redo
  let history = v3.createV3History(loaded.doc);
  history = v3.commitV3History(history, (d) => {
    const res = v3.updateV3PitchBinding(d, "menuHeading", "Winter Hearth Menu");
    return res.ok ? res.doc : d;
  });
  history = v3.commitV3History(history, (d) => {
    const res = v3.updateV3BrandField(d, "phone", "(503) 555-0199");
    return res.ok ? res.doc : d;
  });
  assert.equal(history.present.brand.phone, "(503) 555-0199");
  assert.equal(history.present.pages[0].sections.find((s) => s.id === "mo-menu").data.heading, "Winter Hearth Menu");

  assert.equal(Storage.saveWebsite(store, created.websiteId, history.present, now).ok, true);
  const reopened = Storage.loadWebsite(store, created.websiteId);
  assert.equal(reopened.kind, "ok");
  assert.equal(Library.hasBeenWorkedOn(store, reopened.doc), true);

  const dup = Library.duplicateWebsite(store, created.websiteId, now);
  assert.equal(dup.ok, true);
  const dupLoaded = Storage.loadWebsite(store, dup.websiteId);
  assert.equal(dupLoaded.kind, "ok");
  assert.equal(dupLoaded.doc.brand.name, "Cedar & Coal (copy)");
  assert.equal(dupLoaded.doc.pages[0].sections.find((s) => s.id === "mo-menu").data.heading, "Winter Hearth Menu");

  const undone = v3.undoV3History(history);
  assert.equal(undone.present.brand.phone, "+1 503 555 0182");
  const redone = v3.redoV3History(undone);
  assert.equal(redone.present.brand.phone, "(503) 555-0199");

  const snap = await Snapshot.makeSnapshot(reopened.doc, now.toISOString());
  assert.equal(snap.ok, true, snap.ok ? "" : snap.reason);
  const openedSnap = await Snapshot.openSnapshot(`#${snap.fragment}`);
  assert.equal(openedSnap.ok, true, openedSnap.ok ? "" : openedSnap.reason);
  assert.equal(openedSnap.doc.schemaVersion, 3);
  assert.equal(openedSnap.doc.provenance.blueprintId, "restaurant");
  assert.equal(openedSnap.doc.brand.name, "Cedar & Coal");
});

test("restaurant SSR: renders Home in light & dark mode without fallback, Studio leak, or Fastwebs branding", () => {
  const r = loadV3React();
  const doc = createRestaurantWebsiteDocument();

  for (const theme of ["light", "dark"]) {
    const themedDoc = v3.updateDesign(doc, { theme });
    const homeHtml = ReactDOMServer.renderToStaticMarkup(
      React.createElement(r.V3WebsiteRenderer, { doc: themedDoc, pageId: "page-home" }),
    );
    assert.equal(homeHtml.includes('data-v3-fallback="true"'), false);
    assert.match(homeHtml, new RegExp(`data-v3-theme="${theme}"`));
    assert.match(homeHtml, /Cooked over oak, shared at long tables/);
    assert.match(homeHtml, /Small plates, big fire/);
    assert.match(homeHtml, /Dry-aged ribeye/);
    assert.match(homeHtml, /Illustrative kitchen team/);
    assert.match(homeHtml, /Sample pastry chef/);
    assert.match(homeHtml, /Illustrative testimonial/);
    assert.doesNotMatch(homeHtml, /reservations\.example|maps\.example/);
    assert.match(homeHtml, /Plan your visit/);
    assert.match(homeHtml, /data-v3-field="media"/);
    assert.match(homeHtml, /data-v3-field="items\[0\]\.name"/);
    assert.equal(homeHtml.includes("Studio Address"), false, "universal Address label renders cleanly");
    assert.equal(homeHtml.includes("/brand/logo-"), false, "client template must never include platform logo");
    assert.equal(homeHtml.includes("Fastwebs"), false, "renderer must never embed Fastwebs copy");
  }
});

test("backward compatibility: saved V2 restaurant websites, V2 frozen snapshots, and V1 drafts upgrade cleanly to V3", async () => {
  const v2Doc = buildLegacyV2Document("restaurant", "site_v2_legacy_rest");
  assert.equal(v2Doc.schemaVersion, 2);
  assert.equal(v2Doc.templateId, "restaurant");

  const store = new MemStore();
  const now = new Date("2026-12-03T07:30:00.000Z");
  storeLegacyV2Envelope(store, "site_v2_legacy_rest", v2Doc, now);
  assert.equal(Storage.loadWebsite(store, "site_v2_legacy_rest").kind, "legacy-v2");

  const upgraded = Storage.upgradeStoredWebsiteV2ToV3(store, "site_v2_legacy_rest", now);
  assert.equal(upgraded.status, "upgraded");
  const loaded = Storage.loadWebsite(store, "site_v2_legacy_rest");
  assert.equal(loaded.kind, "ok");
  assert.equal(Storage.isV3Document(loaded.doc), true);
  assert.equal(loaded.doc.schemaVersion, 3);
  assert.equal(loaded.doc.provenance.blueprintId, "restaurant");

  const dup = Library.duplicateWebsite(store, "site_v2_legacy_rest", now);
  assert.equal(dup.ok, true);
  const dupLoaded = Storage.loadWebsite(store, dup.websiteId);
  assert.equal(dupLoaded.kind, "ok");
  assert.equal(dupLoaded.doc.schemaVersion, 3);
  assert.equal(dupLoaded.doc.provenance.blueprintId, "restaurant");

  const frag = await makeHistoricalV2SnapshotFragment(v2Doc, now.toISOString());
  const decoded = await Snapshot.openSnapshot(`#${frag}`);
  assert.equal(decoded.ok, true, decoded.ok ? "" : decoded.reason);
  assert.equal(decoded.upgradedFromV2, true);
  assert.equal(decoded.doc.schemaVersion, 3);
  assert.equal(decoded.doc.provenance.blueprintId, "restaurant");

  const { websiteId: _omit, ...legacyRest } = v2Doc;
  const legacyV1 = { ...legacyRest, schemaVersion: 1 };
  const legacyStore = new MemStore();
  legacyStore.setItem(Storage.legacyDraftKey("restaurant"), JSON.stringify(legacyV1));
  const resolved = Storage.resolveLegacyEntry(legacyStore, "restaurant", now);
  assert.equal(resolved.kind, "website");
  const migratedLoaded = Storage.loadWebsite(legacyStore, resolved.websiteId);
  assert.equal(migratedLoaded.kind, "ok");
  assert.equal(migratedLoaded.doc.schemaVersion, 3);
  assert.equal(migratedLoaded.doc.provenance.blueprintId, "restaurant");
});
