const test = require("node:test");
const assert = require("node:assert/strict");
const path = require("node:path");
const OUT = process.env.TEST_OUT;
const req = (p) => require(path.join(OUT, p));
req("templates/index.js"); // registers site templates, as the app does in main.tsx
const W = req("site/editor/websiteStorage.js");
const D = req("site/defaults.js");
const { parseSiteDocument, parseLegacySiteDocument } = req("site/document.js");
const { salvageSiteDocument } = req("site/salvage.js");
const { createWebsiteId, isValidWebsiteId } = req("site/websiteId.js");
const { createAutosaveController } = req("site/editor/autosaveController.js");
const { recoverSource, startFreshWebsite, describeRecovery } = req("site/editor/recovery.js");

class MemStore {
  constructor() { this.m = new Map(); this.writes = []; this.failSet = null; this.dropWrites = false; this.failGet = false; }
  getItem(k) { if (this.failGet) throw new Error("disabled"); return this.m.has(k) ? this.m.get(k) : null; }
  setItem(k, v) {
    if (this.failSet) throw this.failSet();
    this.writes.push(k);
    if (this.dropWrites) return;
    this.m.set(k, v);
  }
  keys() { return [...this.m.keys()]; }
}
const quota = () => { const e = new Error("full"); e.name = "QuotaExceededError"; return e; };
const now = () => new Date("2026-11-17T10:00:00.000Z");
const websiteKeys = (s) => s.keys().filter((k) => k.startsWith("fastwebs.website.v1."));

function fakeTimers() {
  let t = 0, id = 0; const pending = new Map();
  return {
    setTimeout(fn, ms) { const h = ++id; pending.set(h, { at: t + ms, fn }); return h; },
    clearTimeout(h) { pending.delete(h); },
    advance(ms) {
      const end = t + ms;
      for (;;) {
        let next = null;
        for (const [h, v] of pending) if (v.at <= end && (!next || v.at < next[1].at)) next = [h, v];
        if (!next) break;
        pending.delete(next[0]); t = next[1].at; next[1].fn();
      }
      t = end;
    },
    count() { return pending.size; },
  };
}

const legacyV1 = () => {
  const v2 = D.buildDocument("smithdental", "x");
  const { websiteId: _websiteId, ...rest } = v2;
  return { ...rest, schemaVersion: 1 };
};

// ---- 1. Website identity -----------------------------------------------------
test("1. new websites get unique, valid IDs", () => {
  const ids = new Set();
  for (let i = 0; i < 2000; i++) ids.add(createWebsiteId());
  assert.equal(ids.size, 2000);
  for (const id of ids) assert.ok(isValidWebsiteId(id));
});

test("2. two websites from the same template coexist independently", () => {
  const s = new MemStore();
  const a = W.createWebsite(s, "smithdental", now());
  const b = W.createWebsite(s, "smithdental", now());
  assert.ok(a.ok && b.ok);
  assert.notEqual(a.websiteId, b.websiteId);
  assert.notEqual(W.websiteKey(a.websiteId), W.websiteKey(b.websiteId));
  const edited = { ...a.doc, brand: { ...a.doc.brand, name: "Green Valley Dental" } };
  assert.ok(W.saveWebsite(s, a.websiteId, edited, now()).ok);
  const loadA = W.loadWebsite(s, a.websiteId);
  const loadB = W.loadWebsite(s, b.websiteId);
  assert.equal(loadA.kind, "ok");
  assert.equal(loadA.doc.brand.name, "Green Valley Dental");
  assert.equal(loadB.kind, "ok");
  assert.equal(loadB.doc.brand.name, "Smith Dental", "editing A must not change B");
  assert.equal(loadB.doc.templateId, "smithdental");
  assert.equal(loadB.doc.websiteId, b.websiteId);
});

test("3. saving refuses a document that belongs to another website", () => {
  const s = new MemStore();
  const a = W.createWebsite(s, "smithdental", now());
  const b = W.createWebsite(s, "smithdental", now());
  const r = W.saveWebsite(s, a.websiteId, b.doc, now());
  assert.equal(r.ok, false);
  assert.equal(r.reason, "wrong-website");
  assert.equal(W.loadWebsite(s, a.websiteId).doc.websiteId, a.websiteId);
});

test("4. persistence metadata lives in the envelope, not the document", () => {
  const s = new MemStore();
  const a = W.createWebsite(s, "smithdental", now());
  const env = JSON.parse(s.m.get(W.websiteKey(a.websiteId)));
  assert.deepEqual(Object.keys(env).sort(), ["document", "storageVersion", "updatedAt"]);
  assert.equal(env.storageVersion, 1);
  assert.equal("updatedAt" in env.document, false);
  assert.equal(env.document.websiteId, a.websiteId);
  assert.equal(env.document.templateId, "smithdental");
});

// ---- 2. Load results ---------------------------------------------------------
test("5. loadWebsite distinguishes missing, invalid, unsupported and ok", () => {
  const s = new MemStore();
  const id = "site_abc123";
  assert.equal(W.loadWebsite(s, id).kind, "missing");
  s.m.set(W.websiteKey(id), "{not json");
  assert.equal(W.loadWebsite(s, id).kind, "invalid");
  s.m.set(W.websiteKey(id), JSON.stringify({ storageVersion: 99, updatedAt: now().toISOString(), document: {} }));
  assert.equal(W.loadWebsite(s, id).kind, "unsupported-version");
  const future = { ...D.buildDocument("smithdental", id), schemaVersion: 3 };
  s.m.set(W.websiteKey(id), JSON.stringify({ storageVersion: 1, updatedAt: now().toISOString(), document: future }));
  assert.equal(W.loadWebsite(s, id).kind, "unsupported-version");
  const other = D.buildDocument("smithdental", "site_other");
  s.m.set(W.websiteKey(id), JSON.stringify({ storageVersion: 1, updatedAt: now().toISOString(), document: other }));
  assert.equal(W.loadWebsite(s, id).kind, "invalid", "record under the wrong key is invalid");
  assert.equal(W.loadWebsite(s, "site_x").kind, "missing");
});

test("6. loading never writes", () => {
  const s = new MemStore();
  const a = W.createWebsite(s, "smithdental", now());
  s.writes.length = 0;
  W.loadWebsite(s, a.websiteId);
  W.loadWebsite(s, "site_nope");
  assert.equal(s.writes.length, 0);
});

test("7. storage unavailable on load is reported, not treated as missing", () => {
  const s = new MemStore();
  s.failGet = true;
  assert.equal(W.loadWebsite(s, "site_abc").kind, "unavailable");
});

// ---- 3. Save failures --------------------------------------------------------
test("8. invalid records are never overwritten by a save", () => {
  const s = new MemStore();
  const doc = D.buildDocument("smithdental", "site_bad1");
  s.m.set(W.websiteKey("site_bad1"), "garbage that must survive");
  const r = W.saveWebsite(s, "site_bad1", doc, now());
  assert.equal(r.ok, false);
  assert.equal(r.reason, "conflict");
  assert.equal(s.m.get(W.websiteKey("site_bad1")), "garbage that must survive");
});

test("9. newer-schema records are never overwritten", () => {
  const s = new MemStore();
  const id = "site_future";
  const future = JSON.stringify({ storageVersion: 1, updatedAt: now().toISOString(), document: { ...D.buildDocument("smithdental", id), schemaVersion: 3 } });
  s.m.set(W.websiteKey(id), future);
  const r = W.saveWebsite(s, id, D.buildDocument("smithdental", id), now());
  assert.equal(r.ok, false);
  assert.equal(s.m.get(W.websiteKey(id)), future);
});

test("10. quota errors are reported as quota and leave the previous save intact", () => {
  const s = new MemStore();
  const a = W.createWebsite(s, "smithdental", now());
  const before = s.m.get(W.websiteKey(a.websiteId));
  s.failSet = quota;
  const edited = { ...a.doc, brand: { ...a.doc.brand, name: "Changed" } };
  const r = W.saveWebsite(s, a.websiteId, edited, now());
  assert.equal(r.ok, false);
  assert.equal(r.reason, "quota");
  assert.match(r.message, /full/);
  s.failSet = null;
  assert.equal(s.m.get(W.websiteKey(a.websiteId)), before);
});

test("11. a write that doesn't read back is reported as verify-failed", () => {
  const s = new MemStore();
  s.dropWrites = true;
  const r = W.createWebsite(s, "smithdental", now());
  assert.equal(r.ok, false);
  assert.equal(r.reason, "verify-failed");
});

test("12. unavailable storage on save is reported without throwing", () => {
  const s = new MemStore();
  s.failSet = () => new Error("SecurityError");
  const r = W.createWebsite(s, "smithdental", now());
  assert.equal(r.ok, false);
  assert.equal(r.reason, "unavailable");
});

// ---- 4. Legacy migration -----------------------------------------------------
test("13. legacy draft migrates once, keeps the original, and is idempotent", () => {
  const s = new MemStore();
  const legacyKey = W.legacyDraftKey("smithdental");
  const legacyText = JSON.stringify(legacyV1());
  s.m.set(legacyKey, legacyText);
  const first = W.resolveLegacyEntry(s, "smithdental", now());
  assert.equal(first.kind, "website");
  assert.equal(first.websiteId, W.migratedWebsiteId("smithdental"));
  assert.equal(s.m.get(legacyKey), legacyText, "legacy key must be untouched");
  const loaded = W.loadWebsite(s, first.websiteId);
  assert.equal(loaded.kind, "ok");
  assert.equal(loaded.doc.websiteId, first.websiteId);
  assert.equal(loaded.doc.schemaVersion, 2);
  assert.deepEqual(loaded.doc.sections.map((x) => x.id), legacyV1().sections.map((x) => x.id));
  assert.deepEqual(loaded.doc.brand, legacyV1().brand, "Smith Dental content preserved");
  const keysAfterFirst = s.keys().sort();
  const second = W.resolveLegacyEntry(s, "smithdental", now());
  assert.equal(second.kind, "website");
  assert.equal(second.websiteId, first.websiteId);
  assert.deepEqual(s.keys().sort(), keysAfterFirst, "second open must write nothing new");
});

test("14. migration retry after a lost registry write reuses the same website", () => {
  const s = new MemStore();
  s.m.set(W.legacyDraftKey("smithdental"), JSON.stringify(legacyV1()));
  const migrated = parseLegacySiteDocument(legacyV1(), W.migratedWebsiteId("smithdental"));
  assert.ok(migrated.ok);
  W.saveWebsite(s, W.migratedWebsiteId("smithdental"), migrated.doc, now());
  const r = W.resolveLegacyEntry(s, "smithdental", now());
  assert.equal(r.kind, "website");
  assert.equal(r.websiteId, W.migratedWebsiteId("smithdental"));
  assert.equal(websiteKeys(s).length, 1, "no duplicate website created");
});

test("15. invalid legacy draft: raw preserved in recovery, legacy untouched, no silent defaults", () => {
  const s = new MemStore();
  const legacyKey = W.legacyDraftKey("smithdental");
  const bad = '{"schemaVersion":1,"templateId":"smithdental","brand":{"name":1}}';
  s.m.set(legacyKey, bad);
  const r = W.resolveLegacyEntry(s, "smithdental", now());
  assert.equal(r.kind, "unreadable");
  assert.equal(r.unsupported, false);
  assert.equal(s.m.get(legacyKey), bad);
  assert.equal(s.m.get(r.recoveryKey), bad, "raw copy stored under recovery key");
  assert.equal(websiteKeys(s).length, 0, "no website created silently");
  const again = W.resolveLegacyEntry(s, "smithdental", now());
  assert.equal(again.kind, "unreadable");
  assert.equal(again.recoveryKey, r.recoveryKey);
  assert.equal(s.keys().filter((k) => k.startsWith("fastwebs.recovery.v1.")).length, 1, "no duplicate recovery copies");
});

test("16. newer-schema legacy draft is flagged unsupported and never overwritten", () => {
  const s = new MemStore();
  const raw = JSON.stringify({ ...legacyV1(), schemaVersion: 5 });
  s.m.set(W.legacyDraftKey("smithdental"), raw);
  const r = W.resolveLegacyEntry(s, "smithdental", now());
  assert.equal(r.kind, "unreadable");
  assert.equal(r.unsupported, true);
  assert.equal(s.m.get(W.legacyDraftKey("smithdental")), raw);
});

test("17. compatibility route with no legacy draft reuses its website instead of creating more", () => {
  const s = new MemStore();
  const first = W.resolveLegacyEntry(s, "smithdental", now());
  assert.equal(first.kind, "created");
  const second = W.resolveLegacyEntry(s, "smithdental", now());
  assert.equal(second.kind, "website");
  assert.equal(second.websiteId, first.websiteId);
  assert.equal(websiteKeys(s).length, 1);
});

// ---- 5. Recovery -------------------------------------------------------------
const damagedEnvelope = () => ({
  storageVersion: 1,
  updatedAt: now().toISOString(),
  document: {
    schemaVersion: 2,
    websiteId: "site_damaged",
    templateId: "smithdental",
    brand: { name: "Damaged Dental", phone: "(555) 111", email: "a@b.c" },
    sections: [
      { id: "header", type: "header", variant: "simple", props: { link1: "Kept", ctaLabel: "Book" } },
      { id: "weird", type: "nonsense", variant: "x", props: {} },
      { id: "hero", type: "hero", variant: "split-photo", props: { heading: "Recovered heading" } },
      { id: "footer", type: "footer", variant: "minimal", props: { copyright: "Kept" } },
      { id: "footer2", type: "footer", variant: "minimal", props: {} },
    ],
  },
});

test("18. salvage keeps valid parts, drops invalid ones, and reports what it did", () => {
  const out = salvageSiteDocument(JSON.stringify(damagedEnvelope()), "site_new1");
  assert.equal(out.ok, true);
  assert.equal(out.doc.websiteId, "site_new1");
  assert.equal(out.doc.brand.name, "Damaged Dental");
  assert.equal(out.report.sectionsDropped, 2, "unknown type and duplicate footer dropped");
  assert.ok(out.report.fieldsRefilled > 0, "missing fields refilled from template");
  assert.equal(out.doc.sections[0].type, "header");
  assert.equal(out.doc.sections[0].props.link1, "Kept");
  assert.equal(out.doc.sections[out.doc.sections.length - 1].type, "footer");
  assert.equal(parseSiteDocument(out.doc).ok, true, "salvaged document must pass strict validation");
  assert.match(describeRecovery(out.report), /Check the content before you share it/);
});

test("19. salvage refuses data it cannot use", () => {
  assert.equal(salvageSiteDocument("not json", "site_n").ok, false);
  assert.equal(salvageSiteDocument(JSON.stringify({ templateId: "nope" }), "site_n").ok, false);
  assert.equal(salvageSiteDocument(JSON.stringify({ templateId: "smithdental", sections: [] }), "site_n").ok, false);
});

test("20. recovering a damaged website keeps the original and backs up its raw text", () => {
  const s = new MemStore();
  const raw = JSON.stringify(damagedEnvelope());
  s.m.set(W.websiteKey("site_damaged"), raw);
  const out = recoverSource(s, { kind: "website", websiteId: "site_damaged", raw }, now());
  assert.equal(out.ok, true);
  assert.equal(s.m.get(W.websiteKey("site_damaged")), raw, "damaged record untouched");
  const backups = s.keys().filter((k) => k.startsWith("fastwebs.recovery.v1.site_damaged."));
  assert.equal(backups.length, 1);
  assert.equal(s.m.get(backups[0]), raw);
  assert.equal(W.loadWebsite(s, out.websiteId).kind, "ok");
});

test("21. starting fresh from a damaged website backs it up and creates a separate website", () => {
  const s = new MemStore();
  const raw = "{broken";
  s.m.set(W.websiteKey("site_broken"), raw);
  const out = startFreshWebsite(s, "smithdental", { kind: "website", websiteId: "site_broken", raw }, now());
  assert.equal(out.ok, true);
  assert.notEqual(out.websiteId, "site_broken");
  assert.equal(s.m.get(W.websiteKey("site_broken")), raw);
  assert.equal(W.loadWebsite(s, out.websiteId).kind, "ok");
});

test("22. if a recovery backup cannot be written, recovery changes nothing", () => {
  const s = new MemStore();
  const raw = "{broken";
  s.m.set(W.websiteKey("site_b2"), raw);
  s.failSet = quota;
  const out = recoverSource(s, { kind: "website", websiteId: "site_b2", raw }, now());
  assert.equal(out.ok, false);
  assert.match(out.message, /Nothing was changed/);
  s.failSet = null;
  assert.equal(websiteKeys(s).length, 1);
});

test("23. legacy recovery records the resolution, so the route is stable afterwards", () => {
  const s = new MemStore();
  // Sections are intact; only the brand is damaged, so strict parsing fails but salvage succeeds.
  const bad = JSON.stringify({ ...legacyV1(), brand: { name: 1, phone: "(555) 018-2040", email: "h@x.example" } });
  s.m.set(W.legacyDraftKey("smithdental"), bad);
  const entry = W.resolveLegacyEntry(s, "smithdental", now());
  assert.equal(entry.kind, "unreadable");
  const out = recoverSource(s, { kind: "legacy", templateId: "smithdental", raw: bad, recoveryKey: entry.recoveryKey }, now());
  assert.equal(out.ok, true, out.ok ? "" : out.message);
  const after = W.resolveLegacyEntry(s, "smithdental", now());
  assert.equal(after.kind, "website");
  assert.equal(after.websiteId, out.websiteId);
  assert.equal(s.m.get(W.legacyDraftKey("smithdental")), bad);
});

// ---- 6. Autosave -------------------------------------------------------------
const docA = () => D.buildDocument("smithdental", "site_auto");
const withName = (d, name) => ({ ...d, brand: { ...d.brand, name } });
const okSave = () => ({ ok: true, updatedAt: now().toISOString() });

test("24. nothing is saved on mount or without an edit", () => {
  const calls = [];
  const t = fakeTimers();
  const base = docA();
  const c = createAutosaveController({ save: (d) => { calls.push(d); return okSave(); }, initial: { doc: base, savedAt: now() }, timers: t });
  c.setLatest(base);
  t.advance(10000);
  assert.equal(calls.length, 0);
  assert.equal(c.getStatus().kind, "saved");
  assert.equal(c.hasUnsaved(), false);
});

test("25. an edit saves once after the debounce, with the latest document", () => {
  const calls = [];
  const t = fakeTimers();
  const base = docA();
  const c = createAutosaveController({ save: (d) => { calls.push(d); return okSave(); }, initial: { doc: base, savedAt: now() }, timers: t });
  const e1 = withName(base, "A");
  c.setLatest(e1);
  assert.equal(c.getStatus().kind, "saving");
  t.advance(599);
  assert.equal(calls.length, 0);
  t.advance(1);
  assert.equal(calls.length, 1);
  assert.equal(calls[0], e1);
  assert.equal(c.getStatus().kind, "saved");
});

test("26. rapid edits never lose the latest document", () => {
  const calls = [];
  const t = fakeTimers();
  const base = docA();
  const c = createAutosaveController({ save: (d) => { calls.push(d); return okSave(); }, initial: { doc: base, savedAt: now() }, timers: t });
  for (let i = 0; i < 25; i++) { c.setLatest(withName(base, `Name ${i}`)); t.advance(100); }
  assert.equal(calls.length, 0, "still debouncing while typing");
  t.advance(600);
  assert.equal(calls.length, 1);
  assert.equal(calls[0].brand.name, "Name 24");
});

test("27. failures show error, retry with backoff 2s, 5s, 15s, then recover", () => {
  let attempts = 0;
  const t = fakeTimers();
  const base = docA();
  const c = createAutosaveController({
    save: () => {
      attempts++;
      if (attempts <= 4) return { ok: false, reason: "quota", message: "full" };
      return okSave();
    },
    initial: { doc: base, savedAt: now() },
    timers: t,
  });
  c.setLatest(withName(base, "X"));
  t.advance(600); assert.equal(c.getStatus().kind, "error"); assert.equal(attempts, 1);
  t.advance(1999); assert.equal(attempts, 1);
  t.advance(1); assert.equal(attempts, 2);
  t.advance(5000); assert.equal(attempts, 3);
  t.advance(15000); assert.equal(attempts, 4);
  assert.equal(c.getStatus().kind, "error");
  t.advance(15000); assert.equal(attempts, 5);
  assert.equal(c.getStatus().kind, "saved");
  assert.equal(c.hasUnsaved(), false);
});

test("28. manual retry saves immediately", () => {
  let ok = false;
  const t = fakeTimers();
  const base = docA();
  const c = createAutosaveController({
    save: () => (ok ? okSave() : { ok: false, reason: "unavailable", message: "x" }),
    initial: { doc: base, savedAt: now() },
    timers: t,
  });
  c.setLatest(withName(base, "R"));
  t.advance(600);
  assert.equal(c.getStatus().kind, "error");
  ok = true;
  c.retry();
  assert.equal(c.getStatus().kind, "saved");
});

test("29. flush saves pending changes synchronously and cancels the debounce", () => {
  const calls = [];
  const t = fakeTimers();
  const base = docA();
  const c = createAutosaveController({ save: (d) => { calls.push(d); return okSave(); }, initial: { doc: base, savedAt: now() }, timers: t });
  const e = withName(base, "Flushed");
  c.setLatest(e);
  assert.equal(c.hasUnsaved(), true);
  c.flush();
  assert.equal(calls.length, 1);
  assert.equal(calls[0], e);
  t.advance(20000);
  assert.equal(calls.length, 1, "debounce timer was cancelled by flush");
  c.flush();
  assert.equal(calls.length, 1, "flush with nothing pending does nothing");
});

test("30. reverting to the saved document needs no write", () => {
  const calls = [];
  const t = fakeTimers();
  const base = docA();
  const c = createAutosaveController({ save: (d) => { calls.push(d); return okSave(); }, initial: { doc: base, savedAt: now() }, timers: t });
  c.setLatest(withName(base, "temp"));
  c.setLatest(base);
  t.advance(2000);
  assert.equal(calls.length, 0);
  assert.equal(c.getStatus().kind, "saved");
});

test("31. a failed flush keeps the document unsaved, so unload warns", () => {
  const t = fakeTimers();
  const base = docA();
  const c = createAutosaveController({ save: () => ({ ok: false, reason: "quota", message: "full" }), initial: { doc: base, savedAt: now() }, timers: t });
  c.setLatest(withName(base, "Unsaved"));
  c.flush();
  assert.equal(c.getStatus().kind, "error");
  assert.equal(c.hasUnsaved(), true);
});

test("32. undo and redo produce ordinary saves and never add metadata to the document", () => {
  const calls = [];
  const t = fakeTimers();
  const base = docA();
  const c = createAutosaveController({ save: (d) => { calls.push(d); return okSave(); }, initial: { doc: base, savedAt: now() }, timers: t });
  c.setLatest(withName(base, "Undo me")); t.advance(600);
  c.setLatest(base); t.advance(600);
  assert.equal(calls.length, 2);
  assert.equal(calls[1], base);
  assert.equal("updatedAt" in base, false);
});

test("33. subscribers receive status changes, and unsubscribing stops them", () => {
  const t = fakeTimers();
  const base = docA();
  const c = createAutosaveController({ save: () => okSave(), initial: { doc: base, savedAt: now() }, timers: t });
  let seen = 0;
  const off = c.subscribe(() => seen++);
  c.setLatest(withName(base, "s")); t.advance(600);
  assert.ok(seen >= 2);
  off();
  const before = seen;
  c.setLatest(withName(base, "t")); t.advance(600);
  assert.equal(seen, before);
});

test("34. a legacy document with a duplicate section id is rejected, not silently accepted", () => {
  const bad = legacyV1();
  bad.sections = [...bad.sections, { ...bad.sections[1] }];
  const r = parseLegacySiteDocument(bad, "site_dup");
  assert.equal(r.ok, false);
});
