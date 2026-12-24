// Universal platform integration tests for Milestone 4D:
// - Unified template discovery across v2 SiteTemplates and available v3 blueprints
// - Exclusion of internal demos (alder-atelier), invalid blueprints, and available=false entries
// - Dynamic registration proof using a temporary valid v3 fixture (cleaned up immediately)
// - Version-aware storage, blueprint independence, duplication, and damaged-save recovery

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const OUT = process.env.TEST_OUT;
const ROOT = path.resolve(__dirname, "../..");
const req = (p) => require(path.join(OUT, p));

req("templates/index.js"); // populates both v2 registry and available v3 blueprints (Maison)
const Registry = req("templates/registry.js");
const Catalogue = req("site/catalogue.js");
const V3 = {
  ...req("site/v3/index.js"),
  ...req("site/v3/demoBlueprint.js"),
};
const Storage = req("site/editor/websiteStorage.js");
const Library = req("site/editor/websiteLibrary.js");
const Recovery = req("site/editor/recovery.js");
const { buildLegacyV2Document, storeLegacyV2Envelope } = require("./fixtures/legacyV2Fixtures.cjs");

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

const NOW = new Date("2026-11-27T10:00:00.000Z");

function makeFixtureBlueprint(overrides = {}) {
  const base = structuredClone(V3.DEMO_STUDIO_BLUEPRINT);
  return {
    ...base,
    id: "temp-boutique-stay",
    name: "Kestrel Boutique Hotel",
    description: "Temporary fixture blueprint verifying automatic platform registration.",
    industryCategory: "Hospitality & Stays",
    defaultBrand: {
      ...base.defaultBrand,
      name: "Kestrel House",
      email: "stay@kestrelhouse.example",
    },
    ...overrides,
  };
}

// ---- Unified discovery & filtering ---------------------------------------------

test("unified discovery exposes all public V3 templates while excluding internal demos", () => {
  const catalog = Registry.listCatalogTemplates();
  const ids = catalog.map((t) => t.id);

  for (const v3Id of [
    "smithdental",
    "restaurant",
    "legal",
    "forma",
    "maison-architecture",
    "crown-blade",
    "serenity-glow",
    "prostranstvo",
    "habib-folio",
  ]) {
    assert.ok(ids.includes(v3Id), `expected v3 template ${v3Id} in catalog`);
    const entry = Registry.getCatalogTemplate(v3Id);
    assert.equal(entry.engineVersion, 3);
    assert.equal(entry.available, true);
  }

  assert.ok(ids.includes("maison-architecture"), "expected maison-architecture in catalog");
  const maison = Registry.getCatalogTemplate("maison-architecture");
  assert.equal(maison.engineVersion, 3);
  assert.equal(maison.available, true);
  assert.equal(maison.category, "Architecture & Interior Design");
  assert.equal(maison.thumbnailUrl, "/template-thumbnails/maison-architecture.webp");
  assert.equal(Registry.isCatalogTemplateId("MAISON-ARCHITECTURE"), true);
  assert.equal(Registry.getTemplateDefaultBrandName("maison-architecture"), "Maison");

  // Internal demo must stay hidden from the public platform catalogue
  assert.equal(ids.includes("alder-atelier"), false, "alder-atelier must not appear in public catalog");
  assert.equal(Registry.getCatalogTemplate("alder-atelier"), undefined);
  assert.equal(Registry.isCatalogTemplateId("alder-atelier"), false);
});

test("invalid or unavailable v3 blueprints do not crash startup and are excluded from discovery", () => {
  const invalidId = "temp-invalid-blueprint";
  const hiddenId = "temp-hidden-blueprint";
  try {
    const invalidReg = V3.registerV3Blueprint({
      ...makeFixtureBlueprint({ id: invalidId }),
      pages: [], // invalid: empty pages fails materializeBlueprint
    });
    assert.equal(invalidReg.valid, false);
    assert.equal(invalidReg.available, false);
    assert.ok(invalidReg.validationError);
    assert.equal(V3.isAvailableV3Blueprint(invalidId), false);
    assert.equal(Registry.getCatalogTemplate(invalidId), undefined);

    const hiddenReg = V3.registerV3Blueprint(makeFixtureBlueprint({ id: hiddenId }), {
      available: false,
    });
    assert.equal(hiddenReg.valid, true);
    assert.equal(hiddenReg.available, false);
    assert.equal(V3.isAvailableV3Blueprint(hiddenId), false);
    assert.equal(Registry.getCatalogTemplate(hiddenId), undefined);
  } finally {
    V3.unregisterV3Blueprint(invalidId);
    V3.unregisterV3Blueprint(hiddenId);
  }
});

test("registering a second valid v3 blueprint surfaces it automatically across discovery, filter, storage, and duplication", () => {
  const fixtureId = "temp-boutique-stay";
  const fixture = makeFixtureBlueprint({ id: fixtureId });
  try {
    const reg = V3.registerV3Blueprint(fixture, {
      available: true,
      styleLabel: "Editorial",
      thumbnailUrl: "/v3-assets/maison/maison-hero-salon.jpg",
    });
    assert.equal(reg.valid, true);
    assert.equal(reg.available, true);

    const available = V3.listAvailableV3Blueprints();
    const found = V3.getV3BlueprintEntry(fixtureId);
    assert.ok(found, "new blueprint appears in V3.getV3BlueprintEntry()");
    assert.ok(available.some((b) => b.id === fixtureId), "new blueprint appears in listAvailableV3Blueprints()");
    assert.equal(V3.isAvailableV3Blueprint(fixtureId), true);
    assert.equal(found.blueprint.industryCategory, "Hospitality & Stays");
    assert.equal(found.blueprint.defaultBrand.name, "Kestrel House");

    const catalog = Registry.listCatalogTemplates();
    const industries = Catalogue.listIndustries([
      ...catalog,
      {
        id: found.id,
        name: found.blueprint.name,
        category: found.blueprint.industryCategory,
        sectorLabel: found.sectorLabel,
        description: found.blueprint.description,
      },
    ]);
    assert.ok(industries.includes("Hospitality & Stays"));

    const store = new MemStore();
    const created = Storage.createWebsite(store, fixtureId, NOW, { brandName: "Harbor House" });
    assert.equal(created.ok, true);
    const loaded = Storage.loadWebsite(store, created.websiteId);
    assert.equal(loaded.kind, "ok");
    assert.equal(Storage.isV3Document(loaded.doc), true);
    assert.equal(loaded.doc.brand.name, "Harbor House");
    assert.equal(loaded.doc.provenance.blueprintId, fixtureId);
    assert.equal(Library.hasBeenWorkedOn(store, loaded.doc), false);

    // Edit & duplicate
    const edited = {
      ...loaded.doc,
      brand: { ...loaded.doc.brand, phone: "+1 (206) 555-0192" },
    };
    assert.equal(Storage.saveWebsite(store, created.websiteId, edited, NOW).ok, true);
    const reloaded = Storage.loadWebsite(store, created.websiteId);
    assert.equal(reloaded.kind, "ok");
    assert.equal(Library.hasBeenWorkedOn(store, reloaded.doc), true);

    const dup = Library.duplicateWebsite(store, created.websiteId, NOW);
    assert.equal(dup.ok, true);
    const dupLoaded = Storage.loadWebsite(store, dup.websiteId);
    assert.equal(dupLoaded.kind, "ok");
    assert.equal(dupLoaded.doc.brand.name, "Harbor House (copy)");
    assert.equal(dupLoaded.doc.brand.phone, "+1 (206) 555-0192");
  } finally {
    V3.unregisterV3Blueprint(fixtureId);
  }

  assert.equal(V3.getV3BlueprintEntry(fixtureId), undefined, "fixture cleaned up cleanly");
});

// ---- V3 storage, independence, v2 compatibility, and recovery ------------------

test("Maison creation, personalized brand values, independent copies, and persistence", () => {
  const store = new MemStore();
  const siteA = Storage.createWebsite(store, "maison-architecture", NOW, {
    brandName: "Atelier Vance",
    phone: "+1 555 010 1111",
    email: "hello@ateliervance.example",
  });
  const siteB = Storage.createWebsite(store, "maison-architecture", NOW, {
    brandName: "Studio Koto",
  });
  assert.equal(siteA.ok, true);
  assert.equal(siteB.ok, true);
  assert.notEqual(siteA.websiteId, siteB.websiteId);

  const loadedA = Storage.loadWebsite(store, siteA.websiteId);
  const loadedB = Storage.loadWebsite(store, siteB.websiteId);
  assert.equal(loadedA.kind, "ok");
  assert.equal(loadedB.kind, "ok");
  assert.equal(loadedA.doc.schemaVersion, 3);
  assert.equal(loadedA.doc.brand.name, "Atelier Vance");
  assert.equal(loadedA.doc.brand.phone, "+1 555 010 1111");
  assert.equal(loadedA.doc.brand.email, "hello@ateliervance.example");
  assert.equal(loadedB.doc.brand.name, "Studio Koto");

  // Editing site A leaves site B completely unchanged
  const editedA = {
    ...loadedA.doc,
    brand: { ...loadedA.doc.brand, name: "Atelier Vance & Partners" },
  };
  assert.equal(Storage.saveWebsite(store, siteA.websiteId, editedA, NOW).ok, true);
  assert.equal(Storage.loadWebsite(store, siteA.websiteId).doc.brand.name, "Atelier Vance & Partners");
  assert.equal(Storage.loadWebsite(store, siteB.websiteId).doc.brand.name, "Studio Koto");
  assert.equal(Library.hasBeenWorkedOn(store, Storage.loadWebsite(store, siteA.websiteId).doc), true);
  assert.equal(Library.hasBeenWorkedOn(store, Storage.loadWebsite(store, siteB.websiteId).doc), false);

  // Legacy V2 documents saved previously are detected safely without mutation and upgrade to V3 cleanly
  const legacyId = "site_legacy_v2_forma_coexist";
  const legacyV2Doc = buildLegacyV2Document("forma", legacyId);
  const rawLegacy = storeLegacyV2Envelope(store, legacyId, legacyV2Doc, NOW);
  const v2Loaded = Storage.loadWebsite(store, legacyId);
  assert.equal(v2Loaded.kind, "legacy-v2");
  assert.equal(v2Loaded.raw, rawLegacy);
  const upgraded = Storage.upgradeStoredWebsiteV2ToV3(store, legacyId, NOW);
  assert.equal(upgraded.status, "upgraded");
  assert.equal(upgraded.doc.schemaVersion, 3);
  assert.equal(upgraded.doc.provenance.blueprintId, "forma");
});

test("saved v3 website reloads and stays listed even if its source blueprint is later unregistered", () => {
  const store = new MemStore();
  const fixtureId = "temp-retired-blueprint";
  V3.registerV3Blueprint(makeFixtureBlueprint({ id: fixtureId }));
  const created = Storage.createWebsite(store, fixtureId, NOW, { brandName: "Retired Studio" });
  assert.equal(created.ok, true);

  const loaded = Storage.loadWebsite(store, created.websiteId);
  assert.equal(loaded.kind, "ok");
  const edited = { ...loaded.doc, brand: { ...loaded.doc.brand, phone: "+1 555 014 8888" } };
  assert.equal(Storage.saveWebsite(store, created.websiteId, edited, NOW).ok, true);

  // Unregister source blueprint — saved site must remain completely self-contained
  assert.equal(V3.unregisterV3Blueprint(fixtureId), true);
  const afterReload = Storage.loadWebsite(store, created.websiteId);
  assert.equal(afterReload.kind, "ok");
  assert.equal(afterReload.doc.brand.phone, "+1 555 014 8888");
  assert.equal(Library.hasBeenWorkedOn(store, afterReload.doc), true);
});

test("damaged v3 save recovers cleanly via recoverSource and describeRecovery preserves v3/v2 envelopes", () => {
  const store = new MemStore();
  const created = Storage.createWebsite(store, "maison-architecture", NOW, {
    brandName: "Vance Architecture",
  });
  assert.equal(created.ok, true);
  const original = Storage.loadWebsite(store, created.websiteId);
  assert.equal(original.kind, "ok");

  // Write a damaged envelope with an invalid section in the home page
  const damagedDoc = structuredClone(original.doc);
  damagedDoc.pages[0].sections.push({
    id: "sec-corrupted",
    type: "core.nonexistent",
    variant: "broken",
    data: {},
  });
  const damagedRaw = JSON.stringify({
    storageVersion: 1,
    updatedAt: NOW.toISOString(),
    document: damagedDoc,
  });
  const damagedId = "site_damaged_v3_test0001";
  store.setItem(Storage.websiteKey(damagedId), damagedRaw);

  const loadDamaged = Storage.loadWebsite(store, damagedId);
  assert.equal(loadDamaged.kind, "invalid");
  assert.match(loadDamaged.reason, /core\.nonexistent|unknown|section/i);

  const recovered = Recovery.recoverSource(
    store,
    { kind: "website", websiteId: damagedId, raw: loadDamaged.raw },
    NOW,
  );
  assert.equal(recovered.ok, true);
  assert.ok("pagesKept" in recovered.report);
  assert.equal(recovered.report.sectionsDropped >= 1, true);
  assert.match(Recovery.describeRecovery(recovered.report), /page.*kept/i);

  const recoveredLoaded = Storage.loadWebsite(store, recovered.websiteId);
  assert.equal(recoveredLoaded.kind, "ok");
  assert.equal(Storage.isV3Document(recoveredLoaded.doc), true);
  assert.equal(recoveredLoaded.doc.brand.name, "Vance Architecture");
  assert.equal(store.getItem(Storage.websiteKey(damagedId)), damagedRaw, "original damaged save preserved");

  // Unsupported schemaVersion 4 fails gracefully
  const futureV4Raw = JSON.stringify({
    storageVersion: 1,
    updatedAt: NOW.toISOString(),
    document: { ...original.doc, schemaVersion: 4 },
  });
  store.setItem(Storage.websiteKey("site_future_v4_test0001"), futureV4Raw);
  assert.equal(Storage.loadWebsite(store, "site_future_v4_test0001").kind, "unsupported-version");
});

test("catalogue template cards use pre-rendered WebP screenshots with CSS hover scroll and zero live iframes", () => {
  const CatalogMeta = req("templates/catalogMeta.js");
  const registered = Registry.listCatalogTemplates();
  assert.equal(CatalogMeta.PUBLIC_TEMPLATE_CATALOG.length, registered.length);
  for (const reg of registered) {
    const meta = CatalogMeta.PUBLIC_TEMPLATE_CATALOG.find((item) => item.id === reg.id);
    assert.ok(meta, `PUBLIC_TEMPLATE_CATALOG must include ${reg.id}`);
    assert.equal(meta.name, reg.name);
    assert.equal(meta.category, reg.category);
    assert.equal(meta.sectorLabel, reg.sectorLabel);
    assert.equal(meta.styleLabel, reg.styleLabel);
    assert.equal(meta.thumbnailUrl, reg.thumbnailUrl);
    assert.equal(meta.thumbnailUrl, `/template-thumbnails/${reg.id}.webp`);
    assert.ok(
      fs.existsSync(path.join(ROOT, "public", "template-thumbnails", `${reg.id}.webp`)),
      `expected optimized WebP asset for ${reg.id}`,
    );
    assert.ok(meta.thumbnailWidth >= 700 && meta.thumbnailHeight > meta.thumbnailWidth);
  }

  const previewSrc = fs.readFileSync(path.join(ROOT, "src/site/TemplatePreview.tsx"), "utf8");
  const thumbSection = previewSrc.slice(previewSrc.indexOf("export function TemplateThumbnail"));
  assert.equal(thumbSection.includes("<iframe"), false, "TemplateThumbnail must never mount live iframes");
  assert.equal(thumbSection.includes("/site-frame/"), false, "TemplateThumbnail must not target /site-frame");
  assert.equal(previewSrc.includes("motion-reduce:transition-none"), true, "hover scroll must respect reduced motion");
  assert.equal(previewSrc.includes("maison"), false, "TemplatePreview must remain template-agnostic");

  const frameSrc = fs.readFileSync(path.join(ROOT, "src/site/preview/SiteFramePage.tsx"), "utf8");
  for (const source of [previewSrc, frameSrc]) {
    assert.doesNotMatch(source, /\bwidth:\s*PREVIEW_DESIGN_WIDTH\b/,
      "The interactive iframe and its content must both reflow below the desktop design width");
  }
  assert.equal(frameSrc.includes("FrameContentMounted"), true);
  assert.equal(frameSrc.includes("document.fonts"), true);
  assert.equal(frameSrc.includes("maison"), false, "SiteFramePage must remain template-agnostic");

  const rendererSrc = fs.readFileSync(path.join(ROOT, "src/site/v3/V3WebsiteRenderer.tsx"), "utf8");
  assert.equal(rendererSrc.includes("--v3-hero-immersive-min"), true);
  assert.equal(rendererSrc.includes("--v3-cta-banner-min"), true);
});

