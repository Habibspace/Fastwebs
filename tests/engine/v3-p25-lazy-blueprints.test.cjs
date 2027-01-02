// Regression tests for P2.5 — On-demand Template Blueprint Loading.
// Verifies:
// - Metadata-only registry decoupling (zero eager blueprint imports or V3 barrel blueprint re-exports)
// - Exact consistency between PUBLIC_TEMPLATE_CATALOG (including defaultBrandName) and all public blueprints
// - Isolated, case-insensitive, deduplicated, and retry-safe loadTemplateBlueprint behavior
// - Unknown/unavailable ID handling without throws or writes
// - Async cloud creation ownership re-verification & network failure handling
// - Zero blueprint loading for frozen snapshots and fingerprinted cloud websites

const test = require("node:test");
const assert = require("node:assert/strict");
const { PUBLIC_TEMPLATE_IDS } = require("./fixtures/public-catalogue.cjs");
const fs = require("node:fs");
const Module = require("node:module");
const path = require("node:path");

const ROOT = path.resolve(__dirname, "../..");
const OUT = process.env.TEST_OUT;
const req = (p) => require(path.join(OUT, p));

const CatalogMeta = req("templates/catalogMeta.js");
const Registry = req("templates/registry.js");
const { loadTemplateBlueprint } = req("templates/loadBlueprint.js");
const V3 = req("site/v3/index.js");
const Cloud = req("site/editor/cloudWebsites.js");
const Snapshot = req("site/snapshot.js");

const BLUEPRINT_FILES = {
  intereo: { file: "site/v3/intereoBlueprint.js", exportName: "INTEREO_BLUEPRINT" },
  lume: { file: "site/v3/lumeBlueprint.js", exportName: "LUME_BLUEPRINT" },
  vyra: { file: "site/v3/vyraBlueprint.js", exportName: "VYRA_BLUEPRINT" },
  solenne: { file: "site/v3/solenneBlueprint.js", exportName: "SOLENNE_BLUEPRINT" },
  "noire-hotel": { file: "site/v3/noireHotelBlueprint.js", exportName: "NOIRE_HOTEL_BLUEPRINT" },
  clearwater: { file: "site/v3/clearwaterBlueprint.js", exportName: "CLEARWATER_BLUEPRINT" },
  aurel: { file: "site/v3/aurelBlueprint.js", exportName: "AUREL_BLUEPRINT" },
  northline: { file: "site/v3/northlineBlueprint.js", exportName: "NORTHLINE_BLUEPRINT" },
  dayridge: { file: "site/v3/dayridgeBlueprint.js", exportName: "DAYRIDGE_BLUEPRINT" },
  axioma: { file: "site/v3/axiomaBlueprint.js", exportName: "AXIOMA_BLUEPRINT" },
  noctis: { file: "site/v3/noctisBlueprint.js", exportName: "NOCTIS_BLUEPRINT" },
  finind: { file: "site/v3/finindBlueprint.js", exportName: "FININD_BLUEPRINT" },
  prostranstvo: { file: "site/v3/prostranstvoBlueprint.js", exportName: "PROSTRANSTVO_BLUEPRINT" },
  stillframe: { file: "site/v3/stillframeBlueprint.js", exportName: "STILLFRAME_BLUEPRINT" },
  smithdental: { file: "templates/smithdental/v3Blueprint.js", exportName: "SMITH_DENTAL_BLUEPRINT" },
  restaurant: { file: "templates/restaurant/v3Blueprint.js", exportName: "MARIGOLD_OAK_BLUEPRINT" },
  legal: { file: "templates/legal/v3Blueprint.js", exportName: "HALE_MERCER_BLUEPRINT" },
  forma: { file: "templates/forma/v3Blueprint.js", exportName: "FORMA_BLUEPRINT" },
  "maison-architecture": { file: "site/v3/maisonBlueprint.js", exportName: "MAISON_BLUEPRINT" },
  "crown-blade": { file: "site/v3/crownBladeBlueprint.js", exportName: "CROWN_BLADE_BLUEPRINT" },
  "serenity-glow": { file: "site/v3/serenityGlowBlueprint.js", exportName: "SERENITY_GLOW_BLUEPRINT" },
};

function clearAllPublicBlueprints() {
  for (const id of Object.keys(BLUEPRINT_FILES)) {
    V3.unregisterV3Blueprint(id);
  }
}

test("P2.5 decoupling invariants: registry & V3 barrel do not eagerly pull blueprint modules", () => {
  const registrySrc = fs.readFileSync(path.join(ROOT, "src/templates/registry.ts"), "utf8");
  assert.equal(registrySrc.includes("./index"), false, "registry.ts must not import ./index");
  assert.equal(registrySrc.includes("../site/v3"), false, "registry.ts must not import ../site/v3");

  const v3BarrelSrc = fs.readFileSync(path.join(ROOT, "src/site/v3/index.ts"), "utf8");
  for (const mod of ["demoBlueprint", "maisonBlueprint", "crownBladeBlueprint", "serenityGlowBlueprint"]) {
    assert.equal(v3BarrelSrc.includes(mod), false, `src/site/v3/index.ts must not export ${mod}`);
  }

  const publicPreviewSrc = fs.readFileSync(path.join(ROOT, "src/pages/PublicPreviewPage.tsx"), "utf8");
  assert.equal(publicPreviewSrc.includes('"@/templates"'), false);
  assert.equal(publicPreviewSrc.includes("useTemplateBlueprint"), true);

  const siteFrameSrc = fs.readFileSync(path.join(ROOT, "src/site/preview/SiteFramePage.tsx"), "utf8");
  assert.equal(siteFrameSrc.includes('"../../templates"'), false);
  assert.equal(siteFrameSrc.includes("useTemplateBlueprint"), true);
});

test("P2.5 catalog metadata consistency: all PUBLIC_TEMPLATE_CATALOG entries match their blueprints and defaultBrandName", () => {
  assert.deepEqual(CatalogMeta.PUBLIC_TEMPLATE_CATALOG.map(({ id }) => id).sort(), PUBLIC_TEMPLATE_IDS);
  assert.deepEqual(Object.keys(BLUEPRINT_FILES).sort(), PUBLIC_TEMPLATE_IDS);
  for (const meta of CatalogMeta.PUBLIC_TEMPLATE_CATALOG) {
    assert.equal(meta.available, true);
    const spec = BLUEPRINT_FILES[meta.id];
    assert.ok(spec, `missing blueprint mapping for ${meta.id}`);
    const bp = req(spec.file)[spec.exportName];
    assert.ok(bp, `missing export ${spec.exportName} in ${spec.file}`);
    assert.equal(meta.id, bp.id);
    assert.equal(meta.name, bp.name);
    assert.equal(meta.category, bp.industryCategory);
    assert.equal(meta.defaultBrandName, bp.defaultBrand.name);
    assert.equal(Registry.getTemplateDefaultBrandName(meta.id), bp.defaultBrand.name);
    assert.equal(Registry.getTemplateDefaultBrandName(meta.id.toUpperCase()), bp.defaultBrand.name);
  }
  assert.equal(Registry.getTemplateDefaultBrandName("unknown-template"), "");
});

test("P2.5 loadTemplateBlueprint: isolates per-template loading, handles case-insensitive IDs, deduplicates in-flight loads, and skips unknown/unavailable IDs", async () => {
  clearAllPublicBlueprints();
  try {
    assert.equal(await loadTemplateBlueprint(""), null);
    assert.equal(await loadTemplateBlueprint("nonexistent-template"), null);
    assert.equal(await loadTemplateBlueprint("alder-atelier"), null);

    // Concurrent calls for different casing share the same in-flight promise
    const p1 = loadTemplateBlueprint("legal");
    const p2 = loadTemplateBlueprint("LEGAL");
    assert.equal(p1, p2, "concurrent calls for same canonical template must reuse in-flight promise");

    const entry = await p1;
    assert.ok(entry);
    assert.equal(entry.id, "legal");
    assert.equal(entry.valid, true);
    assert.equal(entry.available, true);

    // Isolated: loading legal must NOT register unrelated templates
    assert.ok(V3.getV3BlueprintEntry("legal"));
    assert.equal(V3.getV3BlueprintEntry("maison-architecture"), undefined);
    assert.equal(V3.getV3BlueprintEntry("smithdental"), undefined);
    assert.equal(V3.getV3BlueprintEntry("forma"), undefined);

    // Explicitly unavailable registered entry stays skipped
    V3.registerV3Blueprint(req(BLUEPRINT_FILES.forma.file)[BLUEPRINT_FILES.forma.exportName], {
      available: false,
    });
    assert.equal(await loadTemplateBlueprint("forma"), null);
  } finally {
    clearAllPublicBlueprints();
  }
});

test("P2.5 loadTemplateBlueprint: clears pending cache on load failure so retries can succeed", async () => {
  clearAllPublicBlueprints();
  const originalLoad = Module._load;
  let shouldFail = true;
  Module._load = function patchedLoad(request, parent, isMain) {
    if (shouldFail && typeof request === "string" && request.includes("smithdental/v3Blueprint")) {
      throw new Error("Simulated chunk 404");
    }
    return originalLoad.call(this, request, parent, isMain);
  };

  try {
    await assert.rejects(() => loadTemplateBlueprint("smithdental"), /Simulated chunk 404/);
    assert.equal(V3.getV3BlueprintEntry("smithdental"), undefined);

    shouldFail = false;
    const recovered = await loadTemplateBlueprint("smithdental");
    assert.ok(recovered);
    assert.equal(recovered.id, "smithdental");
    assert.equal(recovered.valid, true);
  } finally {
    Module._load = originalLoad;
    clearAllPublicBlueprints();
  }
});

test("P2.5 cloud creation & dashboard checks: createCloudWebsite lazy-loads blueprint, re-verifies ownership, and skips blueprint load for fingerprinted cloud sites", async () => {
  clearAllPublicBlueprints();
  let inserts = 0;
  let sessionUser = "user-1";
  const rows = new Map();

  const adapter = {
    async getSessionUserId() {
      return sessionUser;
    },
    async listRows(ownerId) {
      return { ok: true, data: [...rows.values()].filter((r) => r.owner_id === ownerId) };
    },
    async getRow(ownerId, websiteId) {
      const row = rows.get(websiteId);
      return { ok: true, data: row && row.owner_id === ownerId ? row : null };
    },
    async insertRow(input) {
      inserts += 1;
      const row = {
        id: input.id,
        owner_id: input.owner_id,
        document: input.document,
        revision: 1,
        creation_fingerprint: input.creation_fingerprint,
        origin: input.origin,
        created_at: "2026-12-01T00:00:00.000Z",
        updated_at: "2026-12-01T00:00:00.000Z",
      };
      rows.set(row.id, row);
      return { ok: true, data: row };
    },
    async updateRowWithRevision() {
      return { ok: true, data: null };
    },
    async getRowRevision() {
      return { ok: true, data: null };
    },
    async deleteRow() {
      return { ok: true, data: null };
    },
  };

  try {
    // 1. Unknown template fails cleanly without writes
    const missingRes = await Cloud.createCloudWebsite(adapter, "user-1", "does-not-exist");
    assert.equal(missingRes.ok, false);
    assert.equal(missingRes.reason, "unavailable");
    assert.equal(inserts, 0);

    // 2. Ownership change during async blueprint load blocks insertRow
    const originalLoad = Module._load;
    Module._load = function patchedLoad(request, parent, isMain) {
      if (typeof request === "string" && request.includes("crownBladeBlueprint")) {
        sessionUser = "user-2";
      }
      return originalLoad.call(this, request, parent, isMain);
    };
    try {
      const hijacked = await Cloud.createCloudWebsite(adapter, "user-1", "crown-blade");
      assert.equal(hijacked.ok, false);
      assert.equal(hijacked.reason, "auth");
      assert.equal(inserts, 0, "must not insert row after session changed during blueprint load");
    } finally {
      Module._load = originalLoad;
      sessionUser = "user-1";
      V3.unregisterV3Blueprint("crown-blade");
    }

    // 3. Normal async creation loads only the requested blueprint
    const created = await Cloud.createCloudWebsite(adapter, "user-1", "maison-architecture", new Date("2026-12-01T00:00:00.000Z"), {
      brandName: "Studio Test",
    });
    assert.equal(created.ok, true);
    assert.equal(inserts, 1);
    assert.ok(V3.getV3BlueprintEntry("maison-architecture"));
    assert.equal(V3.getV3BlueprintEntry("smithdental"), undefined);

    // 4. Frozen snapshots and fingerprinted cloud rows do NOT load blueprints
    clearAllPublicBlueprints();
    await Cloud.ensureCloudBaselineBlueprints([created.site]);
    assert.equal(V3.getV3BlueprintEntry("maison-architecture"), undefined);
    assert.equal(Cloud.hasBeenWorkedOnCloud(created.site), false);

    if (Snapshot.snapshotSupported()) {
      const snap = await Snapshot.makeSnapshot(created.site.doc, "2026-12-01T00:00:00.000Z");
      assert.equal(snap.ok, true);
      const opened = await Snapshot.openSnapshot(snap.fragment);
      assert.equal(opened.ok, true);
      assert.equal(V3.getV3BlueprintEntry("maison-architecture"), undefined);
    }
  } finally {
    clearAllPublicBlueprints();
  }
});
