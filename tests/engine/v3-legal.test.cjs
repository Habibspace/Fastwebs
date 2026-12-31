// Fastwebs Universal Engine Consolidation — Phase B Step 2: Hale & Mercer (legal) V3 Migration tests.
// Covers navy-bronze palette contrast, HALE_MERCER_BLUEPRINT structure & contrast Approach band &
// practice areas & attorneys & /privacy + /terms legal pages, catalogue discovery, phone/email sync,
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
const { HALE_MERCER_BLUEPRINT, createLegalWebsiteDocument } = req(
  "templates/legal/v3Blueprint.js",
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
  const tsxOut = fs.mkdtempSync(path.join(tmpBase, "v3-legal-"));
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

test("navy-bronze palette meets WCAG AA contrast across light and dark schemes", () => {
  const palette = v3.findV3Palette("navy-bronze");
  assert.ok(palette, "navy-bronze palette registered");
  assert.equal(palette.id, "navy-bronze");

  for (const modeName of ["light", "dark"]) {
    const mode = palette.schemes[modeName];
    assert.ok(contrastRatio(mode.text, mode.bg) >= 7, `${modeName} text/bg AAA contrast`);
    assert.ok(contrastRatio(mode.textMuted, mode.bg) >= 4.5, `${modeName} textMuted/bg AA contrast`);
    assert.ok(contrastRatio(mode.text, mode.surface) >= 4.5, `${modeName} text/surface AA contrast`);
    assert.ok(contrastRatio(mode.onPrimary, mode.primary) >= 4.5, `${modeName} primary button AA contrast`);
    assert.ok(contrastRatio(mode.accent, mode.bg) >= 4.5, `${modeName} accent/bg AA contrast`);
  }
});

test("legal blueprint validates, preserves practice areas, contrast Approach band, attorneys, and /privacy + /terms pages", () => {
  const reg = v3.getV3BlueprintEntry("legal");
  assert.ok(reg);
  assert.equal(reg.valid, true, reg.validationError);
  assert.equal(reg.available, true);

  const doc = createLegalWebsiteDocument();
  const parsed = v3.parseWebsiteDocumentV3(doc);
  assert.equal(parsed.ok, true, parsed.ok ? "" : parsed.reason);

  assert.equal(doc.provenance.blueprintId, "legal");
  assert.equal(doc.provenance.industryCategory, "Legal");
  assert.equal(doc.brand.name, "Hale & Mercer");
  assert.equal(doc.brand.phone, "+1 (415) 555-0130");
  assert.equal(doc.brand.email, "hello@halemercer.example");
  assert.equal(doc.brand.address, "Your office address · Riverside");
  assert.equal(doc.design.theme, "light");
  assert.equal(doc.design.paletteId, "navy-bronze");
  assert.equal(doc.design.fontPairingId, "monograph-serif");

  // Three pages: Home + /privacy + /terms
  assert.deepEqual(
    doc.pages.map((p) => `${p.id}:${p.slug}:${p.kind}`),
    [
      "page-home:/:home",
      "page-privacy:/privacy:legal",
      "page-terms:/terms:legal",
    ],
  );

  // Home sections preserve exact legal firm flow
  assert.deepEqual(
    doc.pages[0].sections.map((s) => `${s.id}:${s.type}/${s.variant}`),
    [
      "hm-hero:core.hero/split-photo",
      "hm-firm:core.about/split-details",
      "hm-practice:core.services/cards",
      "hm-approach:core.about/split-details",
      "hm-team:core.team/cards",
      "hm-consultation:core.cta/grand-statement",
      "hm-contact:core.contact/studio-directory",
    ],
  );

  // Approach section keeps deep navy contrast band
  const approach = doc.pages[0].sections.find((s) => s.id === "hm-approach");
  assert.equal(approach.style?.tone, "contrast");

  // Practice areas carry all 6 specialties cleanly
  const practice = doc.pages[0].sections.find((s) => s.id === "hm-practice");
  assert.equal(practice.data.items.length, 6);
  assert.equal(practice.data.items[0].title, "Business & Commercial");
  assert.equal(practice.data.items[5].title, "Dispute Resolution");

  // Attorneys keep face-cropped photography
  const team = doc.pages[0].sections.find((s) => s.id === "hm-team");
  assert.equal(team.data.items.length, 3);
  for (const att of team.data.items) {
    assert.match(att.image.url, /crop=faces/);
  }

  // Legal notice pages carry all 6 clauses + lawyer review notice
  for (const pageId of ["page-privacy", "page-terms"]) {
    const legalPage = doc.pages.find((p) => p.id === pageId);
    assert.equal(legalPage.sections.length, 1);
    assert.equal(legalPage.sections[0].type, "core.legal");
    assert.equal(legalPage.sections[0].data.clauses.length, 6);
    assert.match(legalPage.sections[0].data.reviewNote, /Not reviewed by a lawyer/);
  }

  // Navigation targets & footer links resolve cleanly
  assert.deepEqual(
    doc.chrome.navigation.map((n) => n.label),
    ["Practice Areas", "Our Approach", "Attorneys", "Contact"],
  );
  for (const nav of doc.chrome.navigation) {
    const dest = v3.resolveV3LinkTarget(nav.target, doc, "page-home");
    assert.equal(dest?.kind, "section", `Nav anchor "${nav.id}" failed resolution`);
  }

  const consultation = doc.pages[0].sections.find((s) => s.id === "hm-consultation");
  const primaryDest = v3.resolveV3LinkTarget(consultation.buttons.primary.link, doc, "page-home");
  assert.equal(primaryDest?.kind, "href");
  assert.equal(primaryDest.href, "mailto:hello@halemercer.example");

  assert.equal(doc.chrome.mobileActionBar.enabled, true);
  assert.equal(doc.chrome.mobileActionBar.phoneAction, true);

  // All 9 Pitch bindings validate cleanly
  const pitchFields = v3.inspectV3PitchBindings(doc);
  assert.equal(pitchFields.length, 9);
  for (const field of pitchFields) {
    assert.equal(field.status, "bound", `Pitch binding "${field.key}" invalid`);
  }

  assert.equal(HALE_MERCER_BLUEPRINT.id, "legal");
});

test("legal catalogue discovery: appears once with engineVersion 3 in the public catalogue", () => {
  const catalog = Registry.listCatalogTemplates();
  const entries = catalog.filter((t) => t.id === "legal");
  assert.equal(entries.length, 1, "legal must not be duplicated in public catalogue");
  assert.deepEqual(catalog.map(({ id }) => id).sort(), PUBLIC_TEMPLATE_IDS);

  const entry = entries[0];
  assert.equal(entry.engineVersion, 3);
  assert.equal(entry.available, true);
  assert.equal(entry.name, "Hale & Mercer");
  assert.equal(entry.category, "Legal");
  assert.equal(entry.sectorLabel, "LEGAL");
  assert.equal(entry.styleLabel, "Editorial");
  assert.equal(Registry.getTemplateDefaultBrandName("legal"), "Hale & Mercer");

  const legalCat = Catalogue.filterByIndustry(catalog, "Legal");
  assert.deepEqual(legalCat.map((t) => t.id), ["legal"]);
});

test("legal editing, phone/email sync, duplication, undo/redo, and V3 snapshot sharing", async () => {
  const r = loadV3React();
  const store = new MemStore();
  const now = new Date("2026-12-03T07:45:00.000Z");

  const created = Storage.createWebsite(store, "legal", now, {
    brandName: "Ashby & Mercer LLP",
    phone: "+1 312 555 0171",
    email: "counsel@ashbymercer.example",
  });
  assert.equal(created.ok, true);
  const loaded = Storage.loadWebsite(store, created.websiteId);
  assert.equal(loaded.kind, "ok");
  assert.equal(Storage.isV3Document(loaded.doc), true);
  assert.equal(loaded.doc.brand.name, "Ashby & Mercer LLP");
  assert.equal(loaded.doc.brand.phone, "+1 312 555 0171");
  assert.equal(Library.hasBeenWorkedOn(store, loaded.doc), false);

  const html = ReactDOMServer.renderToStaticMarkup(
    React.createElement(r.V3WebsiteRenderer, { doc: loaded.doc, pageId: "page-home" }),
  );
  assert.equal(html.includes("tel:+15550148830"), false);
  assert.match(html, /tel:\+13125550171/);
  assert.match(html, /Ashby &amp; Mercer LLP/);

  let history = v3.createV3History(loaded.doc);
  history = v3.commitV3History(history, (d) => {
    const res = v3.updateV3PitchBinding(d, "service1", "Corporate & M&A");
    return res.ok ? res.doc : d;
  });
  history = v3.commitV3History(history, (d) => {
    const res = v3.updateV3BrandField(d, "phone", "(312) 555-0199");
    return res.ok ? res.doc : d;
  });
  assert.equal(history.present.brand.phone, "(312) 555-0199");
  assert.equal(
    history.present.pages[0].sections.find((s) => s.id === "hm-practice").data.items[0].title,
    "Corporate & M&A",
  );

  assert.equal(Storage.saveWebsite(store, created.websiteId, history.present, now).ok, true);
  const reopened = Storage.loadWebsite(store, created.websiteId);
  assert.equal(reopened.kind, "ok");
  assert.equal(Library.hasBeenWorkedOn(store, reopened.doc), true);

  const dup = Library.duplicateWebsite(store, created.websiteId, now);
  assert.equal(dup.ok, true);
  const dupLoaded = Storage.loadWebsite(store, dup.websiteId);
  assert.equal(dupLoaded.kind, "ok");
  assert.equal(dupLoaded.doc.brand.name, "Ashby & Mercer LLP (copy)");
  assert.equal(
    dupLoaded.doc.pages[0].sections.find((s) => s.id === "hm-practice").data.items[0].title,
    "Corporate & M&A",
  );

  const undone = v3.undoV3History(history);
  assert.equal(undone.present.brand.phone, "+1 312 555 0171");
  const redone = v3.redoV3History(undone);
  assert.equal(redone.present.brand.phone, "(312) 555-0199");

  const snap = await Snapshot.makeSnapshot(reopened.doc, now.toISOString());
  assert.equal(snap.ok, true, snap.ok ? "" : snap.reason);
  const openedSnap = await Snapshot.openSnapshot(`#${snap.fragment}`);
  assert.equal(openedSnap.ok, true, openedSnap.ok ? "" : openedSnap.reason);
  assert.equal(openedSnap.doc.schemaVersion, 3);
  assert.equal(openedSnap.doc.provenance.blueprintId, "legal");
  assert.equal(openedSnap.doc.brand.name, "Ashby & Mercer LLP");
});

test("legal SSR: renders Home, /privacy, and /terms in light & dark mode without fallback or Fastwebs branding", () => {
  const r = loadV3React();
  const doc = createLegalWebsiteDocument();

  for (const theme of ["light", "dark"]) {
    const themedDoc = v3.updateDesign(doc, { theme });
    const homeHtml = ReactDOMServer.renderToStaticMarkup(
      React.createElement(r.V3WebsiteRenderer, { doc: themedDoc, pageId: "page-home" }),
    );
    assert.equal(homeHtml.includes('data-v3-fallback="true"'), false);
    assert.match(homeHtml, new RegExp(`data-v3-theme="${theme}"`));
    assert.match(homeHtml, /Considered counsel, plainly spoken/);
    assert.match(homeHtml, /Business &amp; Commercial/);
    assert.match(homeHtml, /Illustrative attorney profiles/);
    assert.match(homeHtml, /Sample partner/);
    assert.doesNotMatch(homeHtml, /maps\.example/);
    assert.match(homeHtml, /Visit the office/);
    assert.equal(homeHtml.includes("Studio Contact"), false, "universal Contact footer heading renders cleanly");
    assert.equal(homeHtml.includes("/brand/logo-"), false, "client template must never include platform logo");
    assert.equal(homeHtml.includes("Fastwebs"), false, "renderer must never embed Fastwebs copy");

    const privacyHtml = ReactDOMServer.renderToStaticMarkup(
      React.createElement(r.V3WebsiteRenderer, { doc: themedDoc, pageId: "page-privacy" }),
    );
    assert.equal(privacyHtml.includes('data-v3-fallback="true"'), false);
    assert.match(privacyHtml, /Privacy Policy/);
    assert.match(privacyHtml, /2\. Please keep first messages brief/);
    assert.match(privacyHtml, /hello@halemercer\.example/);

    const termsHtml = ReactDOMServer.renderToStaticMarkup(
      React.createElement(r.V3WebsiteRenderer, { doc: themedDoc, pageId: "page-terms" }),
    );
    assert.equal(termsHtml.includes('data-v3-fallback="true"'), false);
    assert.match(termsHtml, /Terms of Use/);
    assert.match(termsHtml, /2\. No attorney-client relationship/);
    assert.match(termsHtml, /6\. Changes and governing law/);
  }
});

test("backward compatibility: saved V2 legal websites, V2 frozen snapshots, and V1 drafts upgrade cleanly to V3", async () => {
  const v2Doc = buildLegacyV2Document("legal", "site_v2_legacy_legal");
  assert.equal(v2Doc.schemaVersion, 2);
  assert.equal(v2Doc.templateId, "legal");

  const store = new MemStore();
  const now = new Date("2026-12-03T07:45:00.000Z");
  storeLegacyV2Envelope(store, "site_v2_legacy_legal", v2Doc, now);
  assert.equal(Storage.loadWebsite(store, "site_v2_legacy_legal").kind, "legacy-v2");

  const upgraded = Storage.upgradeStoredWebsiteV2ToV3(store, "site_v2_legacy_legal", now);
  assert.equal(upgraded.status, "upgraded");
  const loaded = Storage.loadWebsite(store, "site_v2_legacy_legal");
  assert.equal(loaded.kind, "ok");
  assert.equal(Storage.isV3Document(loaded.doc), true);
  assert.equal(loaded.doc.schemaVersion, 3);
  assert.equal(loaded.doc.provenance.blueprintId, "legal");

  const dup = Library.duplicateWebsite(store, "site_v2_legacy_legal", now);
  assert.equal(dup.ok, true);
  const dupLoaded = Storage.loadWebsite(store, dup.websiteId);
  assert.equal(dupLoaded.kind, "ok");
  assert.equal(dupLoaded.doc.schemaVersion, 3);
  assert.equal(dupLoaded.doc.provenance.blueprintId, "legal");

  const frag = await makeHistoricalV2SnapshotFragment(v2Doc, now.toISOString());
  const decoded = await Snapshot.openSnapshot(`#${frag}`);
  assert.equal(decoded.ok, true, decoded.ok ? "" : decoded.reason);
  assert.equal(decoded.upgradedFromV2, true);
  assert.equal(decoded.doc.schemaVersion, 3);
  assert.equal(decoded.doc.provenance.blueprintId, "legal");

  const { websiteId: _omit, ...legacyRest } = v2Doc;
  const legacyV1 = { ...legacyRest, schemaVersion: 1 };
  const legacyStore = new MemStore();
  legacyStore.setItem(Storage.legacyDraftKey("legal"), JSON.stringify(legacyV1));
  const resolved = Storage.resolveLegacyEntry(legacyStore, "legal", now);
  assert.equal(resolved.kind, "website");
  const migratedLoaded = Storage.loadWebsite(legacyStore, resolved.websiteId);
  assert.equal(migratedLoaded.kind, "ok");
  assert.equal(migratedLoaded.doc.schemaVersion, 3);
  assert.equal(migratedLoaded.doc.provenance.blueprintId, "legal");
});
