const test = require("node:test");
const assert = require("node:assert/strict");
const path = require("node:path");

const out = process.env.TEST_OUT;
const {
  createCloudWebsite,
  deleteCloudWebsite,
  duplicateCloudWebsite,
  hasBeenWorkedOnCloud,
  listCloudWebsites,
  loadCloudWebsite,
  renameCloudWebsite,
  resolveCloudCompatEntry,
  saveCloudWebsite,
} = require(path.join(out, "site/editor/cloudWebsites.js"));
const { createAsyncAutosaveController } = require(path.join(
  out,
  "site/editor/asyncAutosaveController.js",
));
const { updateBrand } = require(path.join(out, "site/v3/index.js"));

require(path.join(out, "templates/index.js"));

function createMockSupabaseAdapter(initialUserId = "user-a") {
  let sessionUserId = initialUserId;
  let tick = 1000;
  const rows = new Map();

  const nextTime = () => new Date(1700000000000 + tick++ * 1000).toISOString();

  const adapter = {
    async getSessionUserId() {
      return sessionUserId;
    },
    async listRows(ownerId) {
      const list = Array.from(rows.values())
        .filter((r) => r.owner_id === ownerId)
        .map((r) => structuredClone(r));
      return { ok: true, data: list };
    },
    async getRow(ownerId, websiteId) {
      const row = rows.get(websiteId);
      if (!row || row.owner_id !== ownerId) return { ok: true, data: null };
      return { ok: true, data: structuredClone(row) };
    },
    async insertRow(input) {
      const now = nextTime();
      const row = {
        id: input.id,
        owner_id: input.owner_id,
        document: structuredClone(input.document),
        revision: 1,
        creation_fingerprint: input.creation_fingerprint,
        origin: input.origin,
        created_at: now,
        updated_at: now,
      };
      rows.set(input.id, row);
      return { ok: true, data: structuredClone(row) };
    },
    async updateRowWithRevision({ ownerId, websiteId, expectedRevision, document }) {
      const row = rows.get(websiteId);
      if (!row || row.owner_id !== ownerId || Number(row.revision) !== expectedRevision) {
        return { ok: true, data: null };
      }
      const next = {
        ...row,
        document: structuredClone(document),
        revision: Number(row.revision) + 1,
        updated_at: nextTime(),
      };
      rows.set(websiteId, next);
      return { ok: true, data: structuredClone(next) };
    },
    async getRowRevision(ownerId, websiteId) {
      const row = rows.get(websiteId);
      if (!row || row.owner_id !== ownerId) return { ok: true, data: null };
      return {
        ok: true,
        data: { id: row.id, revision: row.revision, updated_at: row.updated_at },
      };
    },
    async deleteRow(ownerId, websiteId) {
      const row = rows.get(websiteId);
      if (!row || row.owner_id !== ownerId) return { ok: true, data: null };
      rows.delete(websiteId);
      return { ok: true, data: { id: websiteId } };
    },
  };

  return {
    adapter,
    rows,
    setSessionUser(id) {
      sessionUserId = id;
    },
  };
}

function fakeTimers() {
  let nextId = 1;
  const tasks = new Map();
  return {
    timers: {
      setTimeout(fn, ms) {
        const id = nextId++;
        tasks.set(id, { fn, ms });
        return id;
      },
      clearTimeout(handle) {
        tasks.delete(handle);
      },
    },
    pendingCount: () => tasks.size,
    runNext() {
      const first = tasks.entries().next();
      if (first.done) return false;
      const [id, task] = first.value;
      tasks.delete(id);
      task.fn();
      return true;
    },
  };
}

test("cloud website lifecycle: create, fingerprint filtering, rename, duplicate, and delete", async () => {
  const { adapter, rows } = createMockSupabaseAdapter("user-a");

  const created = await createCloudWebsite(adapter, "user-a", "smithdental", new Date("2026-06-01T00:00:00Z"), {
    brandName: "Bright Smile",
    phone: "555-0140",
  });
  assert.equal(created.ok, true);
  assert.equal(created.site.origin, "template");
  assert.equal(created.site.revision, 1);
  assert.ok(created.site.creationFingerprint);

  // Untouched template site stays hidden from dashboard
  assert.equal(hasBeenWorkedOnCloud(created.site), false);

  // Editing and saving updates revision and reveals site on dashboard
  const editedDoc = updateBrand(created.site.doc, { phone: "555-0199" });
  const saved = await saveCloudWebsite(adapter, "user-a", created.websiteId, editedDoc, 1);
  assert.equal(saved.ok, true);
  assert.equal(saved.revision, 2);

  const listed = await listCloudWebsites(adapter, "user-a");
  assert.equal(listed.ok, true);
  assert.equal(listed.sites.length, 1);
  assert.equal(hasBeenWorkedOnCloud(listed.sites[0]), true);

  // Rename increments revision and updates brand.name
  const renamed = await renameCloudWebsite(adapter, "user-a", created.websiteId, "Brighter Smile", 2);
  assert.equal(renamed.ok, true);
  assert.equal(renamed.site.revision, 3);
  assert.equal(renamed.site.doc.brand.name, "Brighter Smile");

  // Duplicate creates an independent copy row with origin="copy"
  const dup = await duplicateCloudWebsite(adapter, "user-a", created.websiteId, ["Brighter Smile"]);
  assert.equal(dup.ok, true);
  assert.notEqual(dup.websiteId, created.websiteId);
  assert.equal(dup.site.origin, "copy");
  assert.equal(dup.site.doc.brand.name, "Brighter Smile (copy)");
  assert.equal(hasBeenWorkedOnCloud(dup.site), true);

  // Delete removes only the deleted row
  const del = await deleteCloudWebsite(adapter, "user-a", dup.websiteId);
  assert.equal(del.ok, true);
  assert.equal(rows.has(dup.websiteId), false);
  assert.equal(rows.has(created.websiteId), true);
});

test("optimistic concurrency blocks stale revision overwrites and distinguishes deleted records", async () => {
  const { adapter } = createMockSupabaseAdapter("user-a");
  const created = await createCloudWebsite(adapter, "user-a", "smithdental", new Date(), {
    brandName: "Clinic One",
  });
  assert.equal(created.ok, true);

  // Tab 1 saves successfully (revision 1 -> 2)
  const docTab1 = updateBrand(created.site.doc, { name: "Clinic Tab 1" });
  const save1 = await saveCloudWebsite(adapter, "user-a", created.websiteId, docTab1, 1);
  assert.equal(save1.ok, true);
  assert.equal(save1.revision, 2);

  // Tab 2 still thinks revision is 1 and tries to overwrite -> conflict!
  const docTab2 = updateBrand(created.site.doc, { name: "Clinic Tab 2" });
  const save2 = await saveCloudWebsite(adapter, "user-a", created.websiteId, docTab2, 1);
  assert.equal(save2.ok, false);
  assert.equal(save2.reason, "conflict");
  assert.equal(save2.serverRevision, 2);

  // Cloud still holds Tab 1's version untouched
  const reloaded = await loadCloudWebsite(adapter, "user-a", created.websiteId);
  assert.equal(reloaded.kind, "ok");
  assert.equal(reloaded.site.doc.brand.name, "Clinic Tab 1");

  // Deleting the record causes subsequent stale saves to report not-found cleanly
  await deleteCloudWebsite(adapter, "user-a", created.websiteId);
  const saveAfterDelete = await saveCloudWebsite(adapter, "user-a", created.websiteId, docTab2, 2);
  assert.equal(saveAfterDelete.ok, false);
  assert.equal(saveAfterDelete.reason, "not-found");
});

test("account isolation blocks cross-account reads, stale session writes, and malformed cloud rows", async () => {
  const { adapter, rows, setSessionUser } = createMockSupabaseAdapter("user-a");
  const aSite = await createCloudWebsite(adapter, "user-a", "forma", new Date(), {
    brandName: "Studio A",
  });
  assert.equal(aSite.ok, true);

  // Switch active session to user-b
  setSessionUser("user-b");

  // Requests issued with stale user-a identity fail immediately with auth error
  const staleLoad = await loadCloudWebsite(adapter, "user-a", aSite.websiteId);
  assert.equal(staleLoad.kind, "auth");

  const staleSave = await saveCloudWebsite(
    adapter,
    "user-a",
    aSite.websiteId,
    updateBrand(aSite.site.doc, { name: "Cross Account Write" }),
    1,
  );
  assert.equal(staleSave.ok, false);
  assert.equal(staleSave.reason, "auth");

  // User B sees empty workspace and cannot open or delete User A's site
  const listB = await listCloudWebsites(adapter, "user-b");
  assert.equal(listB.ok, true);
  assert.equal(listB.sites.length, 0);

  const loadB = await loadCloudWebsite(adapter, "user-b", aSite.websiteId);
  assert.equal(loadB.kind, "missing");

  // Session expiry rejects cloud operations cleanly
  setSessionUser(null);
  const expired = await createCloudWebsite(adapter, "user-b", "smithdental");
  assert.equal(expired.ok, false);
  assert.equal(expired.reason, "auth");

  // Malformed cloud document triggers invalid state safely without crashing listCloudWebsites
  setSessionUser("user-a");
  rows.set("site_corrupt", {
    id: "site_corrupt",
    owner_id: "user-a",
    document: { broken: true },
    revision: 1,
    creation_fingerprint: null,
    origin: "import",
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  });
  const listWithCorrupt = await listCloudWebsites(adapter, "user-a");
  assert.equal(listWithCorrupt.ok, true);
  assert.equal(listWithCorrupt.skippedInvalid, 1);

  const compat = await resolveCloudCompatEntry(adapter, "user-a", "forma");
  assert.equal(compat.ok, true);
  assert.equal(compat.websiteId, aSite.websiteId);
});

test("asyncAutosaveController serializes saves, handles failures & retries, halts on conflict, and ignores disposed responses", async () => {
  const { timers, runNext } = fakeTimers();
  let calls = 0;
  let resolveFirst;
  const firstPromise = new Promise((res) => {
    resolveFirst = res;
  });

  const controller = createAsyncAutosaveController({
    initial: { doc: { v: 1 }, savedAt: new Date("2026-01-01T00:00:00Z"), revision: 1 },
    timers,
    debounceMs: 500,
    retryDelaysMs: [100, 200],
    save: async (doc, rev) => {
      calls++;
      if (calls === 1) {
        assert.equal(rev, 1);
        return firstPromise;
      }
      if (calls === 2) {
        assert.equal(rev, 2);
        return { ok: false, reason: "network", message: "Offline" };
      }
      assert.equal(rev, 2);
      return { ok: true, revision: 3, updatedAt: "2026-01-01T00:01:00Z" };
    },
  });

  // Edit 1 starts debounce -> saving
  const doc2 = { v: 2 };
  controller.setLatest(doc2);
  assert.equal(controller.getStatus().kind, "saving");
  assert.equal(controller.hasUnsaved(), true);

  // Trigger debounced save 1
  runNext();
  assert.equal(calls, 1);

  // Edit 2 arrives while save 1 is in flight -> does NOT launch concurrent save 2 yet
  const doc3 = { v: 3 };
  controller.setLatest(doc3);
  assert.equal(calls, 1);

  const drainMicrotasks = () => new Promise((r) => setImmediate(r));

  // Resolve save 1 -> status stays saving (NOT saved) because doc3 is newer!
  resolveFirst({ ok: true, revision: 2, updatedAt: "2026-01-01T00:00:10Z" });
  await drainMicrotasks();
  assert.equal(controller.getStatus().kind, "saving");
  assert.equal(controller.getRevision(), 2);

  // Debounce for doc3 runs -> fails with network error, keeps unsaved edits
  runNext();
  await drainMicrotasks();
  assert.equal(calls, 2);
  assert.equal(controller.getStatus().kind, "error");
  assert.equal(controller.hasUnsaved(), true);

  // Retry succeeds -> updates revision to 3 and confirms saved
  const retried = await controller.retry();
  assert.equal(retried, true);
  assert.equal(controller.getStatus().kind, "saved");
  assert.equal(controller.getRevision(), 3);
  assert.equal(controller.hasUnsaved(), false);

  // Conflict halts automatic retries
  let conflictCalls = 0;
  const conflictController = createAsyncAutosaveController({
    initial: { doc: { v: 1 }, savedAt: new Date("2026-01-01T00:00:00Z"), revision: 1 },
    timers,
    retryDelaysMs: [50],
    save: async () => {
      conflictCalls++;
      return { ok: false, reason: "conflict", serverRevision: 4, message: "Newer revision" };
    },
  });
  conflictController.setLatest({ v: 2 });
  await conflictController.flush();
  assert.equal(conflictController.getStatus().kind, "error");
  assert.equal(conflictController.getStatus().reason, "conflict");
  assert.equal(conflictController.hasUnsaved(), true);
  // No retry timer scheduled for conflict
  assert.equal(runNext(), false);
  assert.equal(conflictCalls, 1);

  // Disposed controller ignores late resolving promises
  let resolveLate;
  const lateController = createAsyncAutosaveController({
    initial: { doc: { v: 1 }, savedAt: new Date("2026-01-01T00:00:00Z"), revision: 1 },
    timers,
    save: () =>
      new Promise((res) => {
        resolveLate = res;
      }),
  });
  let notifications = 0;
  lateController.subscribe(() => {
    notifications++;
  });
  lateController.setLatest({ v: 2 });
  const flushPromise = lateController.flush();
  const countBeforeDispose = notifications;
  lateController.dispose();
  resolveLate({ ok: true, revision: 2, updatedAt: "2026-01-01T00:02:00Z" });
  assert.equal(await flushPromise, false);
  assert.equal(notifications, countBeforeDispose);
});

test("editor teardown drains pending edits once at each acknowledged revision", async () => {
  const { timers, runNext } = fakeTimers();
  const calls = [];
  const controller = createAsyncAutosaveController({
    initial: { doc: "initial", revision: 1, savedAt: new Date(0) },
    timers,
    save: (doc, revision) => new Promise((resolve) => calls.push({ doc, revision, resolve })),
  });
  const detach = controller.attachEditor();
  controller.setLatest("A");
  runNext();
  controller.setLatest("B");
  const overlapping = controller.flush();
  const drained = detach();
  const succeed = (index, revision) => calls[index].resolve({
    ok: true, revision, updatedAt: new Date(0).toISOString(),
  });
  succeed(0, 5);
  await new Promise((resolve) => setImmediate(resolve));
  assert.deepEqual(calls.map(({ doc, revision }) => [doc, revision]), [["A", 1], ["B", 5]]);
  controller.setLatest("C");
  succeed(1, 6);
  await new Promise((resolve) => setImmediate(resolve));
  assert.equal(calls.length, 3);
  assert.equal(calls[2].doc, "C");
  assert.equal(calls[2].revision, 6);
  succeed(2, 7);
  await Promise.all([overlapping, drained]);
  assert.equal(controller.hasUnsaved(), false);
  assert.equal(controller.getRevision(), 7);
  assert.equal(runNext(), false);
  assert.equal(calls.length, 3);
});

test("effect reattachment keeps autosave alive and final save failure stops retries", async () => {
  for (const reason of ["network", "conflict"]) {
    const { timers, runNext } = fakeTimers();
    const calls = [];
    const controller = createAsyncAutosaveController({
      initial: { doc: "initial", revision: 1, savedAt: new Date(0) },
      timers,
      save: async (doc) => {
        calls.push(doc);
        return { ok: false, reason, message: "Save failed" };
      },
    });
    const firstCleanup = controller.attachEditor()();
    const detach = controller.attachEditor();
    await firstCleanup;
    controller.setLatest("B");
    await detach();
    assert.deepEqual(calls, ["B"]);
    assert.equal(controller.hasUnsaved(), true);
    assert.equal(controller.getStatus().reason, reason);
    assert.equal(runNext(), false);
  }
});
