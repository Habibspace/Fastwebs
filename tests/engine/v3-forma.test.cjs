// Fastwebs Universal Engine Consolidation — Phase B Step 3: Forma (forma) V3 Migration tests.
// Covers paper-vermilion palette contrast, core.articles/editorial-grid filter & attributes,
// core.contact/multi-office directory, optional portraits in core.team/cards, metadata & custom
// itemLinkLabel in visual-portfolio, FORMA_BLUEPRINT 6-page parity, all public catalogue templates on V3,
// persistence/duplication/undo-redo/snapshots, light+dark SSR, and V2/V1 compatibility.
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
const { FORMA_BLUEPRINT, createFormaWebsiteDocument } = req(
  "templates/forma/v3Blueprint.js",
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
  const tsxOut = fs.mkdtempSync(path.join(tmpBase, "v3-forma-"));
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

test("paper-vermilion palette meets WCAG AA contrast across light and dark schemes", () => {
  const palette = v3.findV3Palette("paper-vermilion");
  assert.ok(palette, "paper-vermilion palette registered");
  assert.equal(palette.id, "paper-vermilion");

  for (const modeName of ["light", "dark"]) {
    const mode = palette.schemes[modeName];
    assert.ok(contrastRatio(mode.text, mode.bg) >= 7, `${modeName} text/bg AAA contrast`);
    assert.ok(contrastRatio(mode.textMuted, mode.bg) >= 4.5, `${modeName} textMuted/bg AA contrast`);
    assert.ok(contrastRatio(mode.text, mode.surface) >= 4.5, `${modeName} text/surface AA contrast`);
    assert.ok(contrastRatio(mode.onPrimary, mode.primary) >= 4.5, `${modeName} primary button AA contrast`);
    assert.ok(contrastRatio(mode.accent, mode.bg) >= 4.5, `${modeName} accent/bg AA contrast`);
    assert.ok(contrastRatio(mode.onAccent, mode.accent) >= 4.5, `${modeName} accent button AA contrast`);
  }
});

test("forma blueprint validates, preserves all 6 pages, residences, photo-free team, journal, and multi-office directory", () => {
  const reg = v3.getV3BlueprintEntry("forma");
  assert.ok(reg);
  assert.equal(reg.valid, true, reg.validationError);
  assert.equal(reg.available, true);

  const doc = createFormaWebsiteDocument();
  const parsed = v3.parseWebsiteDocumentV3(doc);
  assert.equal(parsed.ok, true, parsed.ok ? "" : parsed.reason);

  assert.equal(doc.provenance.blueprintId, "forma");
  assert.equal(doc.provenance.industryCategory, "Architecture & Interior Design");
  assert.equal(doc.brand.name, "Forma");
  assert.equal(doc.brand.phone, "+1 (415) 555-0150");
  assert.equal(doc.brand.email, "hello@forma.example");
  assert.equal(doc.design.theme, "light");
  assert.equal(doc.design.paletteId, "paper-vermilion");
  assert.equal(doc.design.fontPairingId, "monograph-serif");

  // Exact 6 pages from V2 Forma preserved
  assert.deepEqual(
    doc.pages.map((p) => `${p.id}:${p.slug}:${p.kind}`),
    [
      "page-home:/:home",
      "page-studio:/studio:standard",
      "page-residences:/residences:standard",
      "page-casa-sol:/casa-sol:standard",
      "page-journal:/journal:standard",
      "page-contact:/contact:standard",
    ],
  );

  // Selected residences carry location description, price meta, and Casa Sol page link
  const residences = doc.pages[0].sections.find((s) => s.id === "forma-residences");
  assert.equal(residences.type, "core.services");
  assert.equal(residences.variant, "visual-portfolio");
  assert.equal(residences.data.itemLinkLabel, "EXPLORE");
  assert.equal(residences.data.items.length, 3);
  assert.equal(residences.data.items[0].meta, "SAMPLE €2.4M");
  assert.equal(residences.data.items[0].link.value, "page-casa-sol");
  for (const item of residences.data.items.slice(1)) {
    const destination = v3.resolveV3LinkTarget(item.link, doc, doc.homePageId);
    assert.equal(destination?.kind, "section");
    assert.equal(destination?.pageId, "page-residences");
    assert.equal(destination?.sectionId, "forma-res-index");
  }
  assert.equal(JSON.stringify(doc).includes("res.cloudinary.com/subframe"), false, "Forma must use local documented sample assets");
  const directory = doc.pages.find((page) => page.id === "page-residences").sections.find((section) => section.id === "forma-res-index");
  const otherResidences = doc.pages.find((page) => page.id === "page-casa-sol").sections.find((section) => section.id === "forma-sol-others");
  for (const item of directory.data.items.filter((item) => item.id !== "idx-casa-sol")) {
    const destination = v3.resolveV3LinkTarget(item.link, doc, "page-residences");
    assert.equal(destination?.kind, "section");
    assert.equal(destination?.sectionId, "forma-contact-form", "illustrative directory offers contact rather than circular self-links");
  }
  assert.equal(otherResidences.data.items.find((item) => item.title === "CASA BLANCA").description,
    residences.data.items.find((item) => item.title === "CASA BLANCA").description);

  // Studio page preserves photo-free 3-lead team section
  const studioPage = doc.pages.find((p) => p.id === "page-studio");
  const team = studioPage.sections.find((s) => s.id === "forma-studio-team");
  assert.equal(team.options.showPhotos, false);
  assert.equal(team.data.items.length, 3);

  // Journal page uses core.articles/editorial-grid with all 6 articles
  const journalPage = doc.pages.find((p) => p.id === "page-journal");
  const articles = journalPage.sections.find((s) => s.id === "forma-journal-articles");
  assert.equal(articles.type, "core.articles");
  assert.equal(articles.variant, "editorial-grid");
  assert.equal(articles.data.items.length, 6);

  // Contact page uses core.contact/editorial-enquiry + multi-office + accordion FAQ
  const contactPage = doc.pages.find((p) => p.id === "page-contact");
  const offices = contactPage.sections.find((s) => s.id === "forma-contact-offices");
  assert.equal(offices.type, "core.contact");
  assert.equal(offices.variant, "multi-office");
  assert.equal(offices.data.items.length, 4);

  // Header & navigation targets resolve cleanly across multi-page routes
  assert.deepEqual(
    doc.chrome.navigation.map((n) => n.label),
    ["STUDIO", "RESIDENCES", "JOURNAL", "CONTACT"],
  );
  for (const nav of doc.chrome.navigation) {
    const dest = v3.resolveV3LinkTarget(nav.target, doc, "page-home");
    assert.equal(dest?.kind, "page", `Nav page "${nav.id}" failed resolution`);
  }

  // All 8 Pitch bindings validate cleanly
  const pitchFields = v3.inspectV3PitchBindings(doc);
  assert.equal(pitchFields.length, 8);
  for (const field of pitchFields) {
    assert.equal(field.status, "bound", `Pitch binding "${field.key}" invalid`);
  }

  assert.equal(FORMA_BLUEPRINT.id, "forma");
});

test("forma catalogue discovery: all public catalogue templates now run on V3", () => {
  const catalog = Registry.listCatalogTemplates();
  const entries = catalog.filter((t) => t.id === "forma");
  assert.equal(entries.length, 1, "forma must not be duplicated in public catalogue");
  assert.deepEqual(catalog.map(({ id }) => id).sort(), PUBLIC_TEMPLATE_IDS);

  for (const item of catalog) {
    assert.equal(item.engineVersion, 3, `Expected catalogue template ${item.id} on engineVersion 3`);
    assert.equal(item.available, true);
  }

  const entry = entries[0];
  assert.equal(entry.name, "Forma");
  assert.equal(entry.category, "Architecture & Interior Design");
  assert.equal(entry.sectorLabel, "ARCHITECTURE");
  assert.equal(entry.styleLabel, "Gallery");
  assert.equal(Registry.getTemplateDefaultBrandName("forma"), "Forma");

  const filtered = Catalogue.filterByIndustry(catalog, "Real estate");
  assert.deepEqual(filtered.map((t) => t.id).sort(), ["aurel", "northline"]);
  const architecture = Catalogue.filterByIndustry(catalog, "Architecture & Interior Design");
  assert.deepEqual(architecture.map((t) => t.id).sort(), ["forma", "maison-architecture"]);
});

test("forma editing, duplication, undo/redo, and V3 snapshot sharing", async () => {
  const store = new MemStore();
  const now = new Date("2026-12-03T08:00:00.000Z");

  const created = Storage.createWebsite(store, "forma", now, {
    brandName: "Atelier Forma Palma",
  });
  assert.equal(created.ok, true);
  const loaded = Storage.loadWebsite(store, created.websiteId);
  assert.equal(loaded.kind, "ok");
  assert.equal(Storage.isV3Document(loaded.doc), true);
  assert.equal(loaded.doc.brand.name, "Atelier Forma Palma");
  assert.equal(Library.hasBeenWorkedOn(store, loaded.doc), false);

  let history = v3.createV3History(loaded.doc);
  history = v3.commitV3History(history, (d) => {
    const res = v3.updateV3PitchBinding(d, "headline", "ARCHITECTURE IN DAYLIGHT.");
    return res.ok ? res.doc : d;
  });
  history = v3.commitV3History(history, (d) => {
    const res = v3.updateV3PitchBinding(d, "service1", "CASA MARIS");
    return res.ok ? res.doc : d;
  });

  assert.equal(Storage.saveWebsite(store, created.websiteId, history.present, now).ok, true);
  const reopened = Storage.loadWebsite(store, created.websiteId);
  assert.equal(reopened.kind, "ok");
  assert.equal(Library.hasBeenWorkedOn(store, reopened.doc), true);
  assert.equal(
    reopened.doc.pages[0].sections.find((s) => s.id === "forma-hero").data.heading,
    "ARCHITECTURE IN DAYLIGHT.",
  );

  const dup = Library.duplicateWebsite(store, created.websiteId, now);
  assert.equal(dup.ok, true);
  const dupLoaded = Storage.loadWebsite(store, dup.websiteId);
  assert.equal(dupLoaded.kind, "ok");
  assert.equal(dupLoaded.doc.brand.name, "Atelier Forma Palma (copy)");
  assert.equal(
    dupLoaded.doc.pages[0].sections.find((s) => s.id === "forma-residences").data.items[0].title,
    "CASA MARIS",
  );

  const undone = v3.undoV3History(history);
  assert.equal(
    undone.present.pages[0].sections.find((s) => s.id === "forma-residences").data.items[0].title,
    "CASA SOL",
  );
  const redone = v3.redoV3History(undone);
  assert.equal(
    redone.present.pages[0].sections.find((s) => s.id === "forma-residences").data.items[0].title,
    "CASA MARIS",
  );

  const snap = await Snapshot.makeSnapshot(reopened.doc, now.toISOString());
  assert.equal(snap.ok, true, snap.ok ? "" : snap.reason);
  const openedSnap = await Snapshot.openSnapshot(`#${snap.fragment}`);
  assert.equal(openedSnap.ok, true, openedSnap.ok ? "" : openedSnap.reason);
  assert.equal(openedSnap.doc.schemaVersion, 3);
  assert.equal(openedSnap.doc.provenance.blueprintId, "forma");
  assert.equal(openedSnap.doc.pages.length, 6);
});

test("forma SSR: renders all 6 pages in light & dark mode without fallback or Fastwebs branding", () => {
  const r = loadV3React();
  const doc = createFormaWebsiteDocument();

  for (const theme of ["light", "dark"]) {
    const themedDoc = v3.updateDesign(doc, { theme });

    for (const page of themedDoc.pages) {
      const html = ReactDOMServer.renderToStaticMarkup(
        React.createElement(r.V3WebsiteRenderer, { doc: themedDoc, pageId: page.id }),
      );
      assert.equal(html.includes('data-v3-fallback="true"'), false, `${page.id} must not render fallback`);
      assert.match(html, new RegExp(`data-v3-theme="${theme}"`));
      assert.equal(html.includes("/brand/logo-"), false, `${page.id} must never include platform logo`);
      assert.equal(html.includes("Fastwebs"), false, `${page.id} must never embed Fastwebs copy`);
    }

    const homeHtml = ReactDOMServer.renderToStaticMarkup(
      React.createElement(r.V3WebsiteRenderer, { doc: themedDoc, pageId: "page-home" }),
    );
    assert.match(homeHtml, /HOMES SHAPED BY LIGHT\./);
    assert.match(homeHtml, /SAMPLE €2\.4M/);
    assert.match(homeHtml, /EXPLORE/);

    // Photo-free team renders cleanly without Image unavailable placeholder
    const studioHtml = ReactDOMServer.renderToStaticMarkup(
      React.createElement(r.V3WebsiteRenderer, { doc: themedDoc, pageId: "page-studio" }),
    );
    assert.match(studioHtml, /Sample architect/);
    assert.equal(studioHtml.includes("Image unavailable"), false, "photo-free team must not render unavailable box");

    // Journal renders filter pills & all 6 articles cleanly
    const journalHtml = ReactDOMServer.renderToStaticMarkup(
      React.createElement(r.V3WebsiteRenderer, { doc: themedDoc, pageId: "page-journal" }),
    );
    assert.match(journalHtml, /data-v3-filter="MATERIALS"/);
    assert.match(journalHtml, /data-v3-filter="ARCHITECTURE"/);
    assert.match(journalHtml, /Why stone still outlasts every trend/);

    // Contact renders multi-office columns & demonstration enquiry form
    const contactHtml = ReactDOMServer.renderToStaticMarkup(
      React.createElement(r.V3WebsiteRenderer, { doc: themedDoc, pageId: "page-contact" }),
    );
    assert.match(contactHtml, /MALLORCA STUDIO/);
    assert.match(contactHtml, /LISBON STUDIO/);
    assert.match(contactHtml, /LONDON STUDIO/);
    assert.match(contactHtml, /OPENING HOURS/);
    assert.match(contactHtml, /DESIGN PREVIEW\. THIS FORM IS NOT CONNECTED TO A BACKEND\./);
  }
});

test("backward compatibility: saved V2 forma websites, V2 frozen snapshots, and V1 drafts upgrade cleanly to V3", async () => {
  const v2Doc = buildLegacyV2Document("forma", "site_v2_legacy_forma");
  assert.equal(v2Doc.schemaVersion, 2);
  assert.equal(v2Doc.templateId, "forma");

  const store = new MemStore();
  const now = new Date("2026-12-03T08:00:00.000Z");
  storeLegacyV2Envelope(store, "site_v2_legacy_forma", v2Doc, now);
  assert.equal(Storage.loadWebsite(store, "site_v2_legacy_forma").kind, "legacy-v2");

  const upgraded = Storage.upgradeStoredWebsiteV2ToV3(store, "site_v2_legacy_forma", now);
  assert.equal(upgraded.status, "upgraded");
  const loaded = Storage.loadWebsite(store, "site_v2_legacy_forma");
  assert.equal(loaded.kind, "ok");
  assert.equal(Storage.isV3Document(loaded.doc), true);
  assert.equal(loaded.doc.schemaVersion, 3);
  assert.equal(loaded.doc.provenance.blueprintId, "forma");

  const dup = Library.duplicateWebsite(store, "site_v2_legacy_forma", now);
  assert.equal(dup.ok, true);
  const dupLoaded = Storage.loadWebsite(store, dup.websiteId);
  assert.equal(dupLoaded.kind, "ok");
  assert.equal(dupLoaded.doc.schemaVersion, 3);
  assert.equal(dupLoaded.doc.provenance.blueprintId, "forma");

  const frag = await makeHistoricalV2SnapshotFragment(v2Doc, now.toISOString());
  const decoded = await Snapshot.openSnapshot(`#${frag}`);
  assert.equal(decoded.ok, true, decoded.ok ? "" : decoded.reason);
  assert.equal(decoded.upgradedFromV2, true);
  assert.equal(decoded.doc.schemaVersion, 3);
  assert.equal(decoded.doc.provenance.blueprintId, "forma");

  const { websiteId: _omit, ...legacyRest } = v2Doc;
  const legacyV1 = { ...legacyRest, schemaVersion: 1 };
  const legacyStore = new MemStore();
  legacyStore.setItem(Storage.legacyDraftKey("forma"), JSON.stringify(legacyV1));
  const resolved = Storage.resolveLegacyEntry(legacyStore, "forma", now);
  assert.equal(resolved.kind, "website");
  const migratedLoaded = Storage.loadWebsite(legacyStore, resolved.websiteId);
  assert.equal(migratedLoaded.kind, "ok");
  assert.equal(migratedLoaded.doc.schemaVersion, 3);
  assert.equal(migratedLoaded.doc.provenance.blueprintId, "forma");
});
