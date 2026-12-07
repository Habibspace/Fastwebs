// The dashboard's saved-website helpers: which websites are shown, copying, deleting, and naming copies.
const test = require("node:test");
const assert = require("node:assert/strict");
const path = require("node:path");
const OUT = process.env.TEST_OUT;
const req = (p) => require(path.join(OUT, p));
req("templates/index.js"); // registers site templates, as the app does in main.tsx
const S = req("site/editor/websiteStorage.js");
const L = req("site/editor/websiteLibrary.js");

// An in-memory store with the same surface as localStorage, plus switches to make writes or removals fail.
class MemStore {
  constructor() {
    this.m = new Map();
    this.failSetFor = null; // (key) => true to make that write fail
    this.failRemoveFor = null; // (key) => true to make that removal fail
  }
  getItem(k) { return this.m.has(k) ? this.m.get(k) : null; }
  setItem(k, v) {
    if (this.failSetFor && this.failSetFor(k)) {
      const e = new Error("full");
      e.name = "QuotaExceededError";
      throw e;
    }
    this.m.set(k, v);
  }
  removeItem(k) {
    if (this.failRemoveFor && this.failRemoveFor(k)) throw new Error("locked");
    this.m.delete(k);
  }
  keys() { return [...this.m.keys()]; }
}

const NOW = new Date("2026-11-17T10:00:00.000Z");
const websiteKeys = (s) => s.keys().filter((k) => k.startsWith("fastwebs.website.v1."));

function createSite(store, templateId, brandName) {
  const r = S.createWebsite(store, templateId, NOW, brandName ? { brandName } : {});
  assert.equal(r.ok, true, "test setup: website created");
  return r;
}

// Load a website, change it, and save it the way the editor does.
function editBrand(store, websiteId, phone) {
  const loaded = S.loadWebsite(store, websiteId);
  assert.equal(loaded.kind, "ok", "test setup: website loads");
  const doc = { ...loaded.doc, brand: { ...loaded.doc.brand, phone } };
  const saved = S.saveWebsite(store, websiteId, doc, new Date("2026-11-18T09:00:00.000Z"));
  assert.equal(saved.ok, true, "test setup: edit saved");
}

// Remove the starting-point record, as if the website had been created before records existed.
function forgetOrigin(store, websiteId) {
  store.removeItem(S.originKey(websiteId));
}

function loadDoc(store, websiteId) {
  const r = S.loadWebsite(store, websiteId);
  assert.equal(r.kind, "ok", "test setup: website loads");
  return r.doc;
}

// ---- hasBeenWorkedOn ------------------------------------------------------------

test("a website created from a template and never touched is not shown", () => {
  const store = new MemStore();
  const { websiteId } = createSite(store, "smithdental", "Bright Dental Clinic");
  assert.equal(L.hasBeenWorkedOn(store, loadDoc(store, websiteId)), false);
});

test("a website created from a template is shown once its content changes", () => {
  const store = new MemStore();
  const { websiteId } = createSite(store, "smithdental", "Bright Dental Clinic");
  editBrand(store, websiteId, "555-0199");
  assert.equal(L.hasBeenWorkedOn(store, loadDoc(store, websiteId)), true);
});

test("saving the unchanged website again does not count as work", () => {
  const store = new MemStore();
  const { websiteId } = createSite(store, "smithdental", "Bright Dental Clinic");
  const doc = loadDoc(store, websiteId);
  assert.equal(S.saveWebsite(store, websiteId, doc, NOW).ok, true);
  assert.equal(L.hasBeenWorkedOn(store, loadDoc(store, websiteId)), false);
});

test("a changed name counts as work even though the rest of the content is untouched", () => {
  const store = new MemStore();
  const { websiteId } = createSite(store, "restaurant", "Marigold Oak");
  const loaded = loadDoc(store, websiteId);
  const renamed = { ...loaded, brand: { ...loaded.brand, name: "Marigold & Oak Kitchen" } };
  assert.equal(S.saveWebsite(store, websiteId, renamed, NOW).ok, true);
  assert.equal(L.hasBeenWorkedOn(store, loadDoc(store, websiteId)), true);
});

test("the recorded starting point decides, so a website is not hidden or shown by the current template again", () => {
  const store = new MemStore();
  const { websiteId } = createSite(store, "smithdental", "Bright Dental Clinic");
  // Replace the record with one from a different starting point: the same untouched website now counts as edited.
  store.setItem(S.originKey(websiteId), S.TEMPLATE_ORIGIN + "00000000" + "00000000");
  assert.equal(L.hasBeenWorkedOn(store, loadDoc(store, websiteId)), true);
});

test("a duplicated website is always shown, even before anything changes", () => {
  const store = new MemStore();
  const { websiteId } = createSite(store, "smithdental", "Bright Dental Clinic");
  const copy = L.duplicateWebsite(store, websiteId, NOW);
  assert.equal(copy.ok, true);
  assert.equal(L.hasBeenWorkedOn(store, loadDoc(store, copy.websiteId)), true);
});

test("a website from before starting points were recorded: untouched is hidden, edited is shown", () => {
  const store = new MemStore();
  const untouched = createSite(store, "smithdental", "Bright Dental Clinic").websiteId;
  forgetOrigin(store, untouched);
  assert.equal(L.hasBeenWorkedOn(store, loadDoc(store, untouched)), false);

  const edited = createSite(store, "smithdental", "Sunrise Dental").websiteId;
  forgetOrigin(store, edited);
  editBrand(store, edited, "555-0111");
  assert.equal(L.hasBeenWorkedOn(store, loadDoc(store, edited)), true);
});

test("an unreadable starting-point record falls back to the legacy rule rather than hiding a website", () => {
  const store = new MemStore();
  const { websiteId } = createSite(store, "smithdental", "Bright Dental Clinic");
  editBrand(store, websiteId, "555-0122");
  store.setItem(S.originKey(websiteId), "something unexpected");
  assert.equal(L.hasBeenWorkedOn(store, loadDoc(store, websiteId)), true);
});

test("a starting-point record that cannot be read does not hide an edited website", () => {
  const store = new MemStore();
  const { websiteId } = createSite(store, "smithdental", "Bright Dental Clinic");
  editBrand(store, websiteId, "555-0133");
  store.getItem = (k) => {
    if (k === S.originKey(websiteId)) throw new Error("disabled");
    return Map.prototype.get.call(store.m, k) ?? null;
  };
  assert.equal(L.hasBeenWorkedOn(store, loadDoc(store, websiteId)), true);
});

// ---- copyName -------------------------------------------------------------------

test("copyName: the first copy is named '<name> (copy)'", () => {
  assert.equal(L.copyName("Bright Dental", []), "Bright Dental (copy)");
});

test("copyName: later copies count up instead of repeating", () => {
  assert.equal(L.copyName("Bright Dental", ["Bright Dental (copy)"]), "Bright Dental (copy 2)");
  assert.equal(L.copyName("Bright Dental", ["Bright Dental (copy)", "Bright Dental (copy 2)"]), "Bright Dental (copy 3)");
});

test("copyName: a copy of a copy never produces '(copy) (copy)'", () => {
  assert.equal(L.copyName("Bright Dental (copy)", ["Bright Dental (copy)"]), "Bright Dental (copy 2)");
  assert.equal(L.copyName("Bright Dental (copy 2)", ["Bright Dental (copy)", "Bright Dental (copy 2)"]), "Bright Dental (copy 3)");
});

test("copyName: names already in use are skipped whatever their case", () => {
  assert.equal(L.copyName("Bright Dental", ["BRIGHT DENTAL (COPY)"]), "Bright Dental (copy 2)");
});

test("copyName: a '(copy)' in the middle of a name is kept", () => {
  assert.equal(L.copyName("Copy shop", []), "Copy shop (copy)");
  assert.equal(L.copyName("Copy shop (copy)", ["Copy shop (copy)"]), "Copy shop (copy 2)");
});

test("copyName: surrounding spaces are trimmed and an empty name gets a placeholder", () => {
  assert.equal(L.copyName("  Bright Dental  ", []), "Bright Dental (copy)");
  assert.equal(L.copyName("   ", []), "Untitled site (copy)");
});

// ---- duplicateWebsite -----------------------------------------------------------

test("duplicateWebsite: copies the content under a new id and leaves the source as it was", () => {
  const store = new MemStore();
  const { websiteId } = createSite(store, "smithdental", "Bright Dental Clinic");
  editBrand(store, websiteId, "555-0144");
  const sourceText = store.getItem(S.websiteKey(websiteId));

  const result = L.duplicateWebsite(store, websiteId, NOW);
  assert.equal(result.ok, true);
  assert.notEqual(result.websiteId, websiteId);
  assert.equal(store.getItem(S.websiteKey(websiteId)), sourceText, "source record unchanged");

  const copy = loadDoc(store, result.websiteId);
  assert.equal(copy.websiteId, result.websiteId);
  assert.equal(copy.brand.name, "Bright Dental Clinic (copy)");
  assert.equal(copy.brand.phone, "555-0144");
  assert.equal(copy.provenance.blueprintId, "smithdental");
});

test("duplicateWebsite: a copy of a copy is numbered, not stacked", () => {
  const store = new MemStore();
  const { websiteId } = createSite(store, "smithdental", "Bright Dental Clinic");
  const first = L.duplicateWebsite(store, websiteId, NOW);
  const second = L.duplicateWebsite(store, first.websiteId, NOW);
  const third = L.duplicateWebsite(store, websiteId, NOW);
  assert.equal(loadDoc(store, first.websiteId).brand.name, "Bright Dental Clinic (copy)");
  assert.equal(loadDoc(store, second.websiteId).brand.name, "Bright Dental Clinic (copy 2)");
  assert.equal(loadDoc(store, third.websiteId).brand.name, "Bright Dental Clinic (copy 3)");
});

test("duplicateWebsite: an invalid or missing source fails and writes nothing", () => {
  const store = new MemStore();
  createSite(store, "smithdental", "Bright Dental Clinic");
  const before = store.keys().sort();
  assert.equal(L.duplicateWebsite(store, "not a valid id!", NOW).ok, false);
  assert.equal(L.duplicateWebsite(store, "site_doesnotexist000000000000", NOW).ok, false);
  assert.deepEqual(store.keys().sort(), before);
});

test("duplicateWebsite: if the starting-point record cannot be written, nothing is copied", () => {
  const store = new MemStore();
  const { websiteId } = createSite(store, "smithdental", "Bright Dental Clinic");
  const before = store.keys().sort();
  store.failSetFor = (k) => k.startsWith("fastwebs.website-origin.v1.");
  const result = L.duplicateWebsite(store, websiteId, NOW);
  assert.equal(result.ok, false);
  assert.deepEqual(store.keys().sort(), before, "no website or record left behind");
});

test("duplicateWebsite: if the copy cannot be saved, its starting-point record is removed too", () => {
  const store = new MemStore();
  const { websiteId } = createSite(store, "smithdental", "Bright Dental Clinic");
  const before = store.keys().sort();
  store.failSetFor = (k) => k.startsWith("fastwebs.website.v1.") && k !== S.websiteKey(websiteId);
  const result = L.duplicateWebsite(store, websiteId, NOW);
  assert.equal(result.ok, false);
  assert.match(result.message, /full|not/i);
  assert.deepEqual(store.keys().sort(), before, "no copy, no record");
});

test("duplicateWebsite: other saved websites are not changed", () => {
  const store = new MemStore();
  const a = createSite(store, "smithdental", "Bright Dental Clinic").websiteId;
  const b = createSite(store, "restaurant", "Marigold Oak").websiteId;
  const bText = store.getItem(S.websiteKey(b));
  L.duplicateWebsite(store, a, NOW);
  assert.equal(store.getItem(S.websiteKey(b)), bText);
});

// ---- deleteWebsite --------------------------------------------------------------

test("deleteWebsite: removes the website and its starting-point record, and nothing else", () => {
  const store = new MemStore();
  const a = createSite(store, "smithdental", "Bright Dental Clinic").websiteId;
  const b = createSite(store, "restaurant", "Marigold Oak").websiteId;
  const bText = store.getItem(S.websiteKey(b));
  const bOrigin = store.getItem(S.originKey(b));

  assert.equal(L.deleteWebsite(store, a).ok, true);
  assert.equal(store.getItem(S.websiteKey(a)), null);
  assert.equal(store.getItem(S.originKey(a)), null);
  assert.equal(store.getItem(S.websiteKey(b)), bText, "other website kept");
  assert.equal(store.getItem(S.originKey(b)), bOrigin, "other record kept");
});

test("deleteWebsite: an invalid id is refused and nothing is removed", () => {
  const store = new MemStore();
  createSite(store, "smithdental", "Bright Dental Clinic");
  const before = store.keys().sort();
  assert.equal(L.deleteWebsite(store, "../../etc").ok, false);
  assert.deepEqual(store.keys().sort(), before);
});

test("deleteWebsite: deleting a website that is already gone succeeds", () => {
  const store = new MemStore();
  assert.equal(L.deleteWebsite(store, "site_doesnotexist000000000000").ok, true);
});

test("deleteWebsite: if the website cannot be removed, it is kept and the user is told", () => {
  const store = new MemStore();
  const { websiteId } = createSite(store, "smithdental", "Bright Dental Clinic");
  const before = store.keys().sort();
  store.failRemoveFor = (k) => k === S.websiteKey(websiteId);
  const result = L.deleteWebsite(store, websiteId);
  assert.equal(result.ok, false);
  assert.match(result.message, /Nothing was changed/);
  assert.deepEqual(store.keys().sort(), before);
});

test("deleteWebsite: if only the starting-point record cannot be removed, the website is still deleted", () => {
  const store = new MemStore();
  const { websiteId } = createSite(store, "smithdental", "Bright Dental Clinic");
  store.failRemoveFor = (k) => k === S.originKey(websiteId);
  assert.equal(L.deleteWebsite(store, websiteId).ok, true);
  assert.equal(store.getItem(S.websiteKey(websiteId)), null);
});

// ---- storedWebsiteIds -----------------------------------------------------------

test("storedWebsiteIds: an empty store lists nothing", () => {
  assert.deepEqual(L.storedWebsiteIds(new MemStore()), []);
});

test("storedWebsiteIds: lists saved websites only, not their records or other data", () => {
  const store = new MemStore();
  const a = createSite(store, "smithdental", "Bright Dental Clinic").websiteId;
  const b = createSite(store, "restaurant", "Marigold Oak").websiteId;
  store.setItem("fastwebs.recovery.v1.something", "{}");
  store.setItem("fastwebs.site-draft.smithdental", "{}");
  store.setItem("fastwebs.migrations.v1", "{}");
  store.setItem("unrelated", "x");
  assert.deepEqual(L.storedWebsiteIds(store).sort(), [a, b].sort());
});

test("storedWebsiteIds: keys that are not valid website ids are ignored", () => {
  const store = new MemStore();
  const a = createSite(store, "smithdental", "Bright Dental Clinic").websiteId;
  store.setItem("fastwebs.website.v1.not a valid id", "{}");
  store.setItem("fastwebs.website.v1.", "{}");
  assert.deepEqual(L.storedWebsiteIds(store), [a]);
});

test("storedWebsiteIds: a deleted website no longer appears", () => {
  const store = new MemStore();
  const a = createSite(store, "smithdental", "Bright Dental Clinic").websiteId;
  const b = createSite(store, "restaurant", "Marigold Oak").websiteId;
  L.deleteWebsite(store, a);
  assert.deepEqual(L.storedWebsiteIds(store), [b]);
});

test("storedWebsiteIds: works from a store whose key listing is empty", () => {
  assert.deepEqual(L.storedWebsiteIds({ keys: () => [] }), []);
});

// ---- renameWebsite --------------------------------------------------------------

test("renameWebsite: updates website brand.name and keeps edits and other fields intact", () => {
  const store = new MemStore();
  const { websiteId } = createSite(store, "smithdental", "Bright Dental Clinic");
  editBrand(store, websiteId, "555-0199");

  const renamedAt = new Date("2026-11-20T12:00:00.000Z");
  const result = L.renameWebsite(store, websiteId, "  Harbor   Dental Studio  ", renamedAt);
  assert.equal(result.ok, true);
  assert.equal(result.name, "Harbor Dental Studio");

  const loaded = S.loadWebsite(store, websiteId);
  assert.equal(loaded.kind, "ok");
  assert.equal(loaded.doc.brand.name, "Harbor Dental Studio");
  assert.equal(loaded.doc.brand.phone, "555-0199");
  assert.equal(loaded.updatedAt, renamedAt.toISOString());
  assert.equal(L.hasBeenWorkedOn(store, loaded.doc), true);
});

test("renameWebsite: duplicating a sent site and renaming the copy starts the new brand as draft", () => {
  const store = new MemStore();
  const statusMod = req("site/editor/siteStatus.js");
  const { websiteId } = createSite(store, "restaurant", "Marigold & Oak");
  statusMod.markConceptSent(store, "restaurant", "Marigold & Oak", NOW);

  const dup = L.duplicateWebsite(store, websiteId, NOW);
  assert.equal(dup.ok, true);
  const ren = L.renameWebsite(store, dup.websiteId, "Bistro Verde", NOW);
  assert.equal(ren.ok, true);

  assert.equal(loadDoc(store, websiteId).brand.name, "Marigold & Oak", "source untouched");
  assert.equal(loadDoc(store, dup.websiteId).brand.name, "Bistro Verde");
  assert.equal(
    statusMod.siteStatus(store, { id: dup.websiteId, templateId: "restaurant", brandName: "Bistro Verde" }),
    "draft",
  );
});

test("renameWebsite: rejects empty names and invalid ids without modifying storage", () => {
  const store = new MemStore();
  const { websiteId } = createSite(store, "smithdental", "Bright Dental Clinic");
  const before = store.getItem(S.websiteKey(websiteId));

  assert.equal(L.renameWebsite(store, websiteId, "   ", NOW).ok, false);
  assert.equal(L.renameWebsite(store, "not valid!", "Harbor Dental", NOW).ok, false);
  assert.equal(L.renameWebsite(store, "site_doesnotexist000000000000", "Harbor Dental", NOW).ok, false);
  assert.equal(store.getItem(S.websiteKey(websiteId)), before);
});

test("renameWebsite: if storage write fails, original website is kept untouched", () => {
  const store = new MemStore();
  const { websiteId } = createSite(store, "smithdental", "Bright Dental Clinic");
  const before = store.getItem(S.websiteKey(websiteId));

  store.failSetFor = (k) => k === S.websiteKey(websiteId);
  const result = L.renameWebsite(store, websiteId, "Harbor Dental", NOW);
  assert.equal(result.ok, false);
  assert.equal(store.getItem(S.websiteKey(websiteId)), before);
});

