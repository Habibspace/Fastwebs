// Fastwebs Universal Engine Consolidation — Phase A & Smith Dental V3 Migration tests.
// Verifies reusable V3 components (core.about/split-details, core.stats/metric-band,
// core.team/cards, core.legal/standard), SMITH_DENTAL_BLUEPRINT structure and registration,
// Pitch/Build editing, personalization, snapshots, SSR across Home + /privacy, and full
// V2/V1 backward compatibility for existing saved websites and frozen shared snapshots.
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
const { SMITH_DENTAL_BLUEPRINT, createSmithDentalWebsiteDocument } = req(
  "templates/smithdental/v3Blueprint.js",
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
  const tsxOut = fs.mkdtempSync(path.join(tmpBase, "v3-smith-dental-"));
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

test("reusable V3 capabilities: split-details, metric-band, team cards, and legal render cleanly and appear in Build discovery", () => {
  const r = loadV3React();
  const pairs = [
    ["core.about", "split-details"],
    ["core.stats", "metric-band"],
    ["core.team", "cards"],
    ["core.legal", "standard"],
  ];

  for (const [type, variantId] of pairs) {
    const bundle = sampleData.createStudioDocumentForComponent(type, variantId);
    const parsed = v3.parseWebsiteDocumentV3(bundle.doc);
    assert.equal(parsed.ok, true, `${type}/${variantId}: ${parsed.ok ? "" : parsed.reason}`);
    assert.ok(
      r.defaultV3RendererRegistry.getRenderer(type, variantId),
      `Renderer registered for ${type}/${variantId}`,
    );

    const html = ReactDOMServer.renderToStaticMarkup(
      React.createElement(r.V3WebsiteRenderer, { doc: bundle.doc, pageId: bundle.pageId }),
    );
    assert.equal(html.includes('data-v3-fallback="true"'), false, `${type}/${variantId} fell back`);
    assert.match(html, new RegExp(`data-v3-section-type="${type.replace(".", "\\.")}"`));
    assert.match(html, new RegExp(`data-v3-section-variant="${variantId}"`));
  }

  // Variant migration: core.about/manifesto -> core.about/split-details keeps compatible heading & fills defaults
  const start = sampleData.createStudioDocumentForComponent("core.about", "manifesto");
  const edited = studioOps.updateInspectedData(
    start.doc,
    "body",
    start.pageId,
    start.sectionId,
    "heading",
    "Practice Philosophy",
  );
  const splitVariant = v3.defaultV3Registry.getVariant("core.about", "split-details");
  const splitStarter = sampleData.getStudioStarterData("core.about", splitVariant);
  const switched = studioOps.changeInspectedVariant(
    edited,
    "body",
    start.pageId,
    start.sectionId,
    "split-details",
    splitStarter,
  );
  assert.equal(v3.parseWebsiteDocumentV3(switched).ok, true);
  assert.equal(switched.pages[0].sections[0].variant, "split-details");
  assert.equal(switched.pages[0].sections[0].data.heading, "Practice Philosophy");
  assert.ok(Array.isArray(switched.pages[0].sections[0].data.items) && switched.pages[0].sections[0].data.items.length >= 2);
  assert.ok(switched.pages[0].sections[0].data.media?.url);
});

test("smithdental blueprint validates cleanly, preserves content/assets/links, and binds all Pitch fields", () => {
  const reg = v3.getV3BlueprintEntry("smithdental");
  assert.ok(reg);
  assert.equal(reg.valid, true, reg.validationError);
  assert.equal(reg.available, true);

  const doc = createSmithDentalWebsiteDocument();
  const parsed = v3.parseWebsiteDocumentV3(doc);
  assert.equal(parsed.ok, true, parsed.ok ? "" : parsed.reason);

  assert.equal(doc.provenance.blueprintId, "smithdental");
  assert.equal(doc.provenance.industryCategory, "Healthcare");
  assert.equal(doc.brand.name, "Smith Dental");
  assert.equal(doc.brand.phone, "+1 (415) 555-0124");
  assert.equal(doc.brand.email, "hello@smithdental.example");
  assert.equal(doc.brand.address, "Your practice address · Suite 3");
  assert.equal(doc.design.theme, "light");
  assert.equal(doc.design.paletteId, "slate-stone");
  assert.equal(doc.design.fontPairingId, "modern-editorial");

  // Two pages: Home + /privacy
  assert.deepEqual(
    doc.pages.map((p) => `${p.id}:${p.slug}:${p.kind}`),
    ["page-home:/:home", "page-privacy:/privacy:legal"],
  );

  // Home page sections match migrated section cadence
  assert.deepEqual(
    doc.pages[0].sections.map((s) => `${s.id}:${s.type}/${s.variant}`),
    [
      "sd-hero:core.hero/split-photo",
      "sd-stats:core.stats/metric-band",
      "sd-services:core.services/cards",
      "sd-about:core.about/split-details",
      "sd-team:core.team/cards",
      "sd-testimonials:core.testimonials/editorial-voices",
      "sd-cta:core.cta/grand-statement",
      "sd-contact:core.contact/studio-directory",
    ],
  );

  // Privacy page uses core.legal/standard with 5 clauses & editorial notice
  assert.deepEqual(
    doc.pages[1].sections.map((s) => `${s.id}:${s.type}/${s.variant}`),
    ["sd-privacy-legal:core.legal/standard"],
  );
  assert.equal(doc.pages[1].sections[0].data.clauses.length, 5);
  assert.match(doc.pages[1].sections[0].data.reviewNote, /Not reviewed for accuracy/);

  // Navigation anchors resolve cleanly
  assert.deepEqual(
    doc.chrome.navigation.map((n) => n.label),
    ["Services", "Team", "Patients", "Contact"],
  );
  for (const nav of doc.chrome.navigation) {
    const dest = v3.resolveV3LinkTarget(nav.target, doc, "page-home");
    assert.equal(dest?.kind, "section", `Nav anchor "${nav.id}" failed resolution`);
  }

  // Contact phone CTA + mobile action bar phone action
  assert.equal(doc.chrome.mobileActionBar.enabled, true);
  assert.equal(doc.chrome.mobileActionBar.phoneAction, true);

  // Privacy link resolves to page-privacy
  const privacyLink = v3.resolveV3LinkTarget(doc.pages[0].sections.find((s) => s.id === "sd-contact").data.directionsLink, doc, "page-home");
  assert.equal(privacyLink?.kind, "page");
  assert.equal(privacyLink?.slug, "/privacy");

  // All 9 Pitch bindings validate cleanly
  const pitchFields = v3.inspectV3PitchBindings(doc);
  assert.equal(pitchFields.length, 9);
  for (const field of pitchFields) {
    assert.equal(field.status, "bound", `Pitch binding "${field.key}" invalid`);
  }

  // Preserves SMITH_DENTAL_BLUEPRINT contract id
  assert.equal(SMITH_DENTAL_BLUEPRINT.id, "smithdental");
});

test("smithdental catalogue discovery: appears once with engineVersion 3 in the public catalogue", () => {
  const catalog = Registry.listCatalogTemplates();
  const sdEntries = catalog.filter((t) => t.id === "smithdental");
  assert.equal(sdEntries.length, 1, "smithdental must not be duplicated in public catalogue");
  assert.deepEqual(catalog.map(({ id }) => id).sort(), PUBLIC_TEMPLATE_IDS);

  const sd = sdEntries[0];
  assert.equal(sd.engineVersion, 3);
  assert.equal(sd.available, true);
  assert.equal(sd.name, "Smith Dental");
  assert.equal(sd.category, "Healthcare");
  assert.equal(sd.sectorLabel, "DENTAL");
  assert.equal(sd.styleLabel, "Editorial");
  assert.equal(Registry.getTemplateDefaultBrandName("smithdental"), "Smith Dental");

  const healthcare = Catalogue.filterByIndustry(catalog, "Healthcare");
  assert.deepEqual(healthcare.map((t) => t.id), ["smithdental"]);
});

test("smithdental editing, phone sync, duplication, undo/redo, and V3 snapshot sharing", async () => {
  const r = loadV3React();
  const store = new MemStore();
  const now = new Date("2026-12-03T07:00:00.000Z");

  const created = Storage.createWebsite(store, "smithdental", now, {
    brandName: "Harbor Family Dental",
    phone: "+1 206 555 0144",
    email: "care@harbordental.example",
  });
  assert.equal(created.ok, true);
  const loaded = Storage.loadWebsite(store, created.websiteId);
  assert.equal(loaded.kind, "ok");
  assert.equal(Storage.isV3Document(loaded.doc), true);
  assert.equal(loaded.doc.brand.name, "Harbor Family Dental");
  assert.equal(loaded.doc.brand.phone, "+1 206 555 0144");
  assert.equal(Library.hasBeenWorkedOn(store, loaded.doc), false);

  // Personalized phone updates tel links in rendered output
  const html = ReactDOMServer.renderToStaticMarkup(
    React.createElement(r.V3WebsiteRenderer, { doc: loaded.doc, pageId: "page-home" }),
  );
  assert.equal(html.includes("tel:5550182040"), false);
  assert.match(html, /tel:\+12065550144/);
  assert.match(html, /Harbor Family Dental/);

  // Pitch Mode + brand update + undo/redo
  let history = v3.createV3History(loaded.doc);
  history = v3.commitV3History(history, (d) => {
    const res = v3.updateV3PitchBinding(d, "headline", "Unhurried Dentistry on Maple Ave");
    return res.ok ? res.doc : d;
  });
  history = v3.commitV3History(history, (d) => {
    const res = v3.updateV3BrandField(d, "phone", "(206) 555-0199");
    return res.ok ? res.doc : d;
  });
  assert.equal(history.present.brand.phone, "(206) 555-0199");

  assert.equal(Storage.saveWebsite(store, created.websiteId, history.present, now).ok, true);
  const reopened = Storage.loadWebsite(store, created.websiteId);
  assert.equal(reopened.kind, "ok");
  assert.equal(Library.hasBeenWorkedOn(store, reopened.doc), true);

  const dup = Library.duplicateWebsite(store, created.websiteId, now);
  assert.equal(dup.ok, true);
  const dupLoaded = Storage.loadWebsite(store, dup.websiteId);
  assert.equal(dupLoaded.kind, "ok");
  assert.equal(dupLoaded.doc.brand.name, "Harbor Family Dental (copy)");
  assert.equal(dupLoaded.doc.pages[0].sections[0].data.heading, "Unhurried Dentistry on Maple Ave");

  const undone = v3.undoV3History(history);
  assert.equal(undone.present.brand.phone, "+1 206 555 0144");
  const redone = v3.redoV3History(undone);
  assert.equal(redone.present.brand.phone, "(206) 555-0199");

  // Snapshot share round-trips V3 smithdental document cleanly
  const snap = await Snapshot.makeSnapshot(reopened.doc, now.toISOString());
  assert.equal(snap.ok, true, snap.ok ? "" : snap.reason);
  const openedSnap = await Snapshot.openSnapshot(`#${snap.fragment}`);
  assert.equal(openedSnap.ok, true, openedSnap.ok ? "" : openedSnap.reason);
  assert.equal(openedSnap.doc.schemaVersion, 3);
  assert.equal(openedSnap.doc.provenance.blueprintId, "smithdental");
  assert.equal(openedSnap.doc.brand.name, "Harbor Family Dental");
});

test("smithdental SSR: renders Home and /privacy in light & dark mode without fallback or Fastwebs branding", () => {
  const r = loadV3React();
  const doc = createSmithDentalWebsiteDocument();

  for (const theme of ["light", "dark"]) {
    const themedDoc = v3.updateDesign(doc, { theme });
    const homeHtml = ReactDOMServer.renderToStaticMarkup(
      React.createElement(r.V3WebsiteRenderer, { doc: themedDoc, pageId: "page-home" }),
    );
    assert.equal(homeHtml.includes('data-v3-fallback="true"'), false);
    assert.match(homeHtml, /data-v3-theme="(light|dark)"/);
    assert.match(homeHtml, new RegExp(`data-v3-theme="${theme}"`));
    assert.match(homeHtml, /Gentle care for your family/);
    assert.match(homeHtml, /Treatment guidance/);
    assert.match(homeHtml, /Illustrative team profiles/);
    assert.match(homeHtml, /Illustrative testimonial/);
    assert.doesNotMatch(homeHtml, /Verified patient|From verified reviews|4\.9 rating|Same-week appointments available/);
    assert.match(homeHtml, /data-v3-field="media"/);
    assert.match(homeHtml, /data-v3-field="items\[0\]\.image"/);
    assert.equal(homeHtml.includes("/brand/logo-"), false, "client template must never include platform logo");
    assert.equal(homeHtml.includes("Fastwebs"), false, "renderer must never embed Fastwebs copy");

    const privacyHtml = ReactDOMServer.renderToStaticMarkup(
      React.createElement(r.V3WebsiteRenderer, { doc: themedDoc, pageId: "page-privacy" }),
    );
    assert.equal(privacyHtml.includes('data-v3-fallback="true"'), false);
    assert.match(privacyHtml, /data-v3-section-type="core\.legal"/);
    assert.match(privacyHtml, /Privacy Policy/);
    assert.match(privacyHtml, /January 12, 2026/);
    assert.match(privacyHtml, /1\. Information we collect/);
    assert.match(privacyHtml, /5\. Your rights/);
  }
});

test("backward compatibility: saved V2 smithdental websites, V2 frozen snapshots, and V1 drafts upgrade cleanly to V3", async () => {
  const v2Doc = buildLegacyV2Document("smithdental", "site_v2_legacy_sd");
  assert.equal(v2Doc.schemaVersion, 2);
  assert.equal(v2Doc.templateId, "smithdental");

  // Pre-existing saved V2 smithdental website loads as legacy-v2, upgrades safely to V3, and duplicates as V3
  const store = new MemStore();
  const now = new Date("2026-12-03T07:00:00.000Z");
  storeLegacyV2Envelope(store, "site_v2_legacy_sd", v2Doc, now);
  const preLoaded = Storage.loadWebsite(store, "site_v2_legacy_sd");
  assert.equal(preLoaded.kind, "legacy-v2");

  const upgraded = Storage.upgradeStoredWebsiteV2ToV3(store, "site_v2_legacy_sd", now);
  assert.equal(upgraded.status, "upgraded");
  const loaded = Storage.loadWebsite(store, "site_v2_legacy_sd");
  assert.equal(loaded.kind, "ok");
  assert.equal(Storage.isV3Document(loaded.doc), true);
  assert.equal(loaded.doc.schemaVersion, 3);
  assert.equal(loaded.doc.provenance.blueprintId, "smithdental");

  const dup = Library.duplicateWebsite(store, "site_v2_legacy_sd", now);
  assert.equal(dup.ok, true);
  const dupLoaded = Storage.loadWebsite(store, dup.websiteId);
  assert.equal(dupLoaded.kind, "ok");
  assert.equal(dupLoaded.doc.schemaVersion, 3);
  assert.equal(dupLoaded.doc.provenance.blueprintId, "smithdental");

  // Frozen historical V2 smithdental shared snapshot decodes and upgrades cleanly to V3
  const frag = await makeHistoricalV2SnapshotFragment(v2Doc, now.toISOString());
  const decoded = await Snapshot.openSnapshot(`#${frag}`);
  assert.equal(decoded.ok, true, decoded.ok ? "" : decoded.reason);
  assert.equal(decoded.upgradedFromV2, true);
  assert.equal(decoded.doc.schemaVersion, 3);
  assert.equal(decoded.doc.provenance.blueprintId, "smithdental");

  // Legacy V1 fastwebs.site-draft.smithdental migrates cleanly to V3
  const { websiteId: _omit, ...legacyRest } = v2Doc;
  const legacyV1 = { ...legacyRest, schemaVersion: 1 };
  const legacyStore = new MemStore();
  legacyStore.setItem(Storage.legacyDraftKey("smithdental"), JSON.stringify(legacyV1));
  const resolved = Storage.resolveLegacyEntry(legacyStore, "smithdental", now);
  assert.equal(resolved.kind, "website");
  const migratedLoaded = Storage.loadWebsite(legacyStore, resolved.websiteId);
  assert.equal(migratedLoaded.kind, "ok");
  assert.equal(migratedLoaded.doc.schemaVersion, 3);
  assert.equal(migratedLoaded.doc.provenance.blueprintId, "smithdental");
});
