// Phase C Universal V3 Functionality Matrix:
// Verifies every public catalogue template runs purely on V3 across discovery, creation,
// concept personalization, Pitch Mode, Build Mode (pages, sections, media upload + undo/redo,
// theme & typography + reset), persistence, duplication, snapshot sharing, and zero-V2
// dynamic blueprint registration.

const test = require("node:test");
const assert = require("node:assert/strict");
const path = require("node:path");
const OUT = process.env.TEST_OUT;
const req = (p) => require(path.join(OUT, p));

req("templates/index.js");
const Registry = req("templates/registry.js");
const Share = req("site/share.js");
const Storage = req("site/editor/websiteStorage.js");
const Library = req("site/editor/websiteLibrary.js");
const Snapshot = req("site/snapshot.js");
const V3 = {
  ...req("site/v3/index.js"),
  ...req("site/v3/demoBlueprint.js"),
};

const PUBLIC_TEMPLATE_IDS = [
  "smithdental",
  "restaurant",
  "legal",
  "forma",
  "maison-architecture",
  "crown-blade",
  "serenity-glow",
  "prostranstvo",
  "habib-folio",
];

const NOW = new Date("2026-12-03T15:00:00.000Z");
const TEST_PNG_DATA_URL =
  "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==";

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

test("all public catalogue templates run end-to-end through universal V3 engine workflows", async () => {
  const catalog = Registry.listCatalogTemplates();
  assert.equal(catalog.length, PUBLIC_TEMPLATE_IDS.length);

  for (const id of PUBLIC_TEMPLATE_IDS) {
    const entry = Registry.getCatalogTemplate(id);
    assert.ok(entry, `missing catalog entry for ${id}`);
    assert.equal(entry.engineVersion, 3, `${id} must run on V3`);
    assert.equal(entry.available, true);

    // 1. Creation & dashboard worked-on tracking
    const store = new MemStore();
    const created = Storage.createWebsite(store, id, NOW, { brandName: `${entry.name} Test Studio` });
    assert.equal(created.ok, true, `createWebsite failed for ${id}`);
    assert.equal(Storage.isV3Document(created.doc), true);
    assert.equal(Library.hasBeenWorkedOn(store, created.doc), false, `${id} starts untouched`);

    // 2. Concept preview link & brand personalization
    const preview = Share.previewPath(id, { name: `${entry.name} Concept`, phone: "(555) 201-9900" });
    assert.ok(preview.includes(`/preview/${id}`));
    const personalized = V3.applyBrandValuesToV3Document(created.doc, {
      name: `${entry.name} Concept`,
      phone: "(555) 201-9900",
      email: "hello@concept.example",
    });
    assert.equal(personalized.brand.name, `${entry.name} Concept`);
    assert.equal(personalized.brand.phone, "(555) 201-9900");

    // 3. Pitch Mode bindings & brand fields + undo/redo history
    let history = V3.createV3History(created.doc);
    const bindings = V3.inspectV3PitchBindings(history.present);
    const firstBound = bindings.find((b) => b.status === "bound");
    assert.ok(firstBound, `${id} must expose at least one bound pitch field`);
    history = V3.commitV3History(
      history,
      (d) => {
        const res = V3.updateV3PitchBinding(d, firstBound.key, `${firstBound.value} — Updated`.slice(0, firstBound.maxLength));
        return res.ok ? res.doc : d;
      },
      "pitch:text",
    );
    assert.equal(history.past.length, 1);
    history = V3.commitV3History(
      history,
      (d) => {
        const res = V3.updateV3BrandField(d, "phone", "(555) 890-1234");
        return res.ok ? res.doc : d;
      },
      "pitch:phone",
    );
    assert.equal(history.present.brand.phone, "(555) 890-1234");

    // 4. Build Mode: pages (add, update, duplicate, reorder, remove)
    const pagesBefore = history.present.pages.length;
    history = V3.commitV3History(history, (d) => V3.addPage(d, { slug: "/press-notes", title: "Press Notes" }), "page:add");
    assert.equal(history.present.pages.length, pagesBefore + 1);
    const addedPage = history.present.pages.find((p) => p.slug === "/press-notes");
    assert.ok(addedPage);
    history = V3.commitV3History(
      history,
      (d) => V3.updatePage(d, addedPage.id, { title: "Studio Press Notes" }),
      "page:rename",
    );
    assert.equal(history.present.pages.find((p) => p.id === addedPage.id).title, "Studio Press Notes");

    history = V3.commitV3History(history, (d) => V3.duplicatePage(d, addedPage.id), "page:dup");
    assert.equal(history.present.pages.length, pagesBefore + 2);
    const dupPage = history.present.pages.find((p) => p.slug === "/press-notes-copy");
    assert.ok(dupPage);

    const reorderedIds = [...history.present.pages.filter((p) => p.id !== dupPage.id).map((p) => p.id), dupPage.id];
    history = V3.commitV3History(history, (d) => V3.reorderPages(d, reorderedIds), "page:reorder");
    assert.equal(history.present.pages[history.present.pages.length - 1].id, dupPage.id);

    history = V3.commitV3History(history, (d) => V3.removePage(d, dupPage.id), "page:remove");
    assert.equal(history.present.pages.length, pagesBefore + 1);

    // 5. Build Mode: sections on home page (add, media upload + undo/redo, style, button config, variant swap, duplicate, move, remove)
    const homeId = history.present.homePageId;
    const starterCount = history.present.pages.find((p) => p.id === homeId).sections.length;

    history = V3.commitV3History(
      history,
      (d) => V3.addSection(d, homeId, "core.about", "split-details"),
      "sec:add",
    );
    const homeAfterAdd = history.present.pages.find((p) => p.id === homeId);
    assert.equal(homeAfterAdd.sections.length, starterCount + 1, `${id}: expected section count to increment after adding core.about/split-details`);
    const addedSec = homeAfterAdd.sections[homeAfterAdd.sections.length - 1];

    // Uploaded image data URL + undo/redo round-trip
    const beforeUploadUrl = addedSec.data.media.url;
    history = V3.commitV3History(
      history,
      (d) => V3.updateSectionData(d, homeId, addedSec.id, "media", { url: TEST_PNG_DATA_URL, alt: "Uploaded fixture" }),
      "sec:upload",
    );
    const afterUpload = history.present.pages.find((p) => p.id === homeId).sections.find((s) => s.id === addedSec.id);
    assert.equal(afterUpload.data.media.url, TEST_PNG_DATA_URL);
    history = V3.undoV3History(history);
    assert.equal(
      history.present.pages.find((p) => p.id === homeId).sections.find((s) => s.id === addedSec.id).data.media.url,
      beforeUploadUrl,
      `undo must restore prior media URL on ${id}`,
    );
    history = V3.redoV3History(history);
    assert.equal(
      history.present.pages.find((p) => p.id === homeId).sections.find((s) => s.id === addedSec.id).data.media.url,
      TEST_PNG_DATA_URL,
      `redo must reapply uploaded media URL on ${id}`,
    );

    // Section style, button config, variant swap, duplicate, move, remove
    history = V3.commitV3History(
      history,
      (d) => V3.setSectionStyle(d, homeId, addedSec.id, { tone: "soft", spacing: "roomy" }),
      "sec:style",
    );
    history = V3.commitV3History(
      history,
      (d) =>
        V3.setButtonConfig(d, homeId, addedSec.id, "cta", {
          style: "outline",
          shape: "pill",
          size: "medium",
          color: "accent",
        }),
      "sec:button",
    );
    history = V3.commitV3History(
      history,
      (d) => V3.changeVariant(d, homeId, addedSec.id, "editorial-narrative"),
      "sec:variant",
    );
    const swapped = history.present.pages.find((p) => p.id === homeId).sections.find((s) => s.id === addedSec.id);
    assert.equal(swapped.variant, "editorial-narrative");
    assert.equal(swapped.data.media.url, TEST_PNG_DATA_URL, "variant swap must preserve uploaded image");

    history = V3.commitV3History(history, (d) => V3.duplicateSection(d, homeId, addedSec.id), "sec:dup");
    assert.equal(history.present.pages.find((p) => p.id === homeId).sections.length, starterCount + 2);
    history = V3.commitV3History(history, (d) => V3.moveSection(d, homeId, addedSec.id, -1), "sec:move");
    history = V3.commitV3History(history, (d) => V3.removeSection(d, homeId, addedSec.id), "sec:remove");
    assert.equal(history.present.pages.find((p) => p.id === homeId).sections.length, starterCount + 1);

    // 6. Theme & typography updates + reset
    const starterDesign = structuredClone(created.doc.design);
    history = V3.commitV3History(
      history,
      (d) =>
        V3.updateDesign(d, {
          theme: d.design.theme === "dark" ? "light" : "dark",
          fontPairingId: "editorial-serif",
          headingFont: "sans",
          brandTheme: { preset: "ivory-forest", primary: "#1A4D3E", accent: "#B55D3D" },
        }),
      "design:update",
    );
    assert.equal(history.present.design.fontPairingId, "editorial-serif");
    assert.equal(history.present.design.brandTheme.preset, "ivory-forest");

    history = V3.commitV3History(
      history,
      (d) =>
        V3.updateDesign(d, {
          ...starterDesign,
          brandTheme: starterDesign.brandTheme,
          headingFont: starterDesign.headingFont,
        }),
      "design:reset",
    );
    assert.deepEqual(history.present.design, starterDesign);

    // 7. Save, reopen, worked-on check, and duplicate
    const saved = Storage.saveWebsite(store, created.websiteId, history.present, new Date("2026-12-03T16:00:00.000Z"));
    assert.equal(saved.ok, true);
    const reopened = Storage.loadWebsite(store, created.websiteId);
    assert.equal(reopened.kind, "ok");
    assert.equal(Storage.isV3Document(reopened.doc), true);
    assert.equal(Library.hasBeenWorkedOn(store, reopened.doc), true);

    const dup = Library.duplicateWebsite(store, created.websiteId, new Date("2026-12-03T16:05:00.000Z"));
    assert.equal(dup.ok, true);
    assert.notEqual(dup.websiteId, created.websiteId);
    const dupLoaded = Storage.loadWebsite(store, dup.websiteId);
    assert.equal(dupLoaded.kind, "ok");
    assert.equal(dupLoaded.doc.brand.name, `${entry.name} Test Studio (copy)`);
    assert.equal(Library.hasBeenWorkedOn(store, dupLoaded.doc), true);

    // 8. Snapshot round-trip
    if (Snapshot.snapshotSupported()) {
      const made = await Snapshot.makeSnapshot(reopened.doc, "2026-12-03T16:10:00.000Z");
      assert.equal(made.ok, true, `makeSnapshot failed for ${id}: ${made.ok ? "" : made.reason}`);
      const opened = await Snapshot.openSnapshot(made.fragment);
      assert.equal(opened.ok, true);
      assert.equal(opened.upgradedFromV2, undefined);
      assert.equal(opened.doc.schemaVersion, 3);
      assert.equal(opened.doc.brand.phone, "(555) 890-1234");
    }
  }
});

test("pure-V3 dynamic blueprint works cleanly without any V2 template registry entry", () => {
  const dynamicId = "pure-v3-architecture-sample";
  const base = structuredClone(V3.DEMO_STUDIO_BLUEPRINT);
  const blueprint = {
    ...base,
    id: dynamicId,
    name: "Northline Structural",
    description: "Pure V3 sample blueprint with zero V2 counterpart.",
    industryCategory: "Engineering",
  };
  try {
    const reg = V3.registerV3Blueprint(blueprint, { available: true, styleLabel: "Editorial" });
    assert.equal(reg.valid, true);
    assert.equal(reg.available, true);

    const found = V3.getV3BlueprintEntry(dynamicId);
    assert.ok(found);
    assert.equal(V3.isAvailableV3Blueprint(dynamicId), true);

    const store = new MemStore();
    const created = Storage.createWebsite(store, dynamicId, NOW, { brandName: "Northline West" });
    assert.equal(created.ok, true);
    assert.equal(Storage.isV3Document(created.doc), true);
    assert.equal(created.doc.provenance.blueprintId, dynamicId);

    const dup = Library.duplicateWebsite(store, created.websiteId, NOW);
    assert.equal(dup.ok, true);
  } finally {
    V3.unregisterV3Blueprint(dynamicId);
  }
});
