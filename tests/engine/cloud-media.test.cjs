// Cloud media storage unit & contract tests (mocked adapter + real v3 validation/snapshots).
// NOTE: Covers offline/mocked storage adapter flows; live Supabase Storage network I/O
// requires an authenticated browser session against the live `website-media` bucket.
// Run with: npm test

const test = require("node:test");
const assert = require("node:assert/strict");
const { execFileSync } = require("node:child_process");
const fs = require("node:fs");
const path = require("node:path");
const React = require("react");
const ReactDOMServer = require("react-dom/server");

const ROOT = path.resolve(__dirname, "../..");
const OUT = process.env.TEST_OUT;
const req = (p) => require(path.join(OUT, p));

req("templates/index.js");
const v3 = req("site/v3/index.js");
const { safeImageUrl } = req("site/urls.js");
const { makeSnapshot, openSnapshot, SNAPSHOT_MAX_FRAGMENT } = req("site/snapshot.js");
const { createCloudMediaManager } = req("site/editor/cloudMedia.js");
const { blobToSnapshotDataUrl, prepareImageUploadBlob } = req("site/editor/imageUpload.js");
const { duplicateCloudWebsite } = req("site/editor/cloudWebsites.js");

const TINY_PNG_BYTES = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==",
  "base64",
);

function createMockMediaAdapter(initialUserId = "user_alpha") {
  let sessionUserId = initialUserId;
  let seq = 1;
  const objects = new Map();
  const uploads = [];
  const signRequests = [];
  const downloadRequests = [];
  let failNextUpload = null;
  let failNextSign = null;
  let failNextDownload = null;
  let uploadHook = null;
  let signHook = null;

  const adapter = {
    async getSessionUserId() {
      return sessionUserId;
    },
    async uploadObject({ objectPath, blob, contentType, upsert }) {
      uploads.push({ objectPath, size: blob.size, contentType, upsert });
      if (uploadHook) await uploadHook({ objectPath, blob, contentType, upsert });
      if (failNextUpload) {
        const msg = failNextUpload;
        failNextUpload = null;
        return { ok: false, message: msg };
      }
      if (upsert !== false) {
        return { ok: false, message: "upsert must be false" };
      }
      if (objects.has(objectPath)) {
        return { ok: false, message: "Object already exists" };
      }
      objects.set(objectPath, { blob, contentType });
      return { ok: true, path: objectPath };
    },
    async createSignedUrl(objectPath, expiresInSeconds) {
      signRequests.push({ objectPath, expiresInSeconds });
      if (signHook) await signHook({ objectPath, expiresInSeconds });
      if (failNextSign) {
        const msg = failNextSign;
        failNextSign = null;
        return { ok: false, message: msg };
      }
      if (!objects.has(objectPath)) {
        return { ok: false, message: "Object not found" };
      }
      const token = seq++;
      return {
        ok: true,
        signedUrl: `https://storage.supabase.test/object/sign/website-media/${objectPath}?token=tok_${token}&exp=${expiresInSeconds}`,
      };
    },
    async downloadObject(objectPath) {
      downloadRequests.push({ objectPath });
      if (failNextDownload) {
        const msg = failNextDownload;
        failNextDownload = null;
        return { ok: false, message: msg };
      }
      const found = objects.get(objectPath);
      if (!found) {
        return { ok: false, message: "Object not found" };
      }
      return { ok: true, blob: found.blob };
    },
  };

  return {
    adapter,
    objects,
    uploads,
    signRequests,
    downloadRequests,
    setSessionUser(userId) {
      sessionUserId = userId;
    },
    setFailNextUpload(msg) {
      failNextUpload = msg;
    },
    setFailNextSign(msg) {
      failNextSign = msg;
    },
    setFailNextDownload(msg) {
      failNextDownload = msg;
    },
    setUploadHook(fn) {
      uploadHook = fn;
    },
    setSignHook(fn) {
      signHook = fn;
    },
  };
}

function collectFiles(dir, extFilter) {
  const out = [];
  for (const name of fs.readdirSync(dir)) {
    const full = path.join(dir, name);
    if (fs.statSync(full).isDirectory()) out.push(...collectFiles(full, extFilter));
    else if (extFilter(name)) out.push(full);
  }
  return out;
}

let ssrTmpDir = null;
test.after(() => {
  if (ssrTmpDir && fs.existsSync(ssrTmpDir)) {
    fs.rmSync(ssrTmpDir, { recursive: true, force: true });
  }
});

function loadV3RendererForTest() {
  const tmpBase = path.join(ROOT, "node_modules/.tmp");
  fs.mkdirSync(tmpBase, { recursive: true });
  const tsxOut = fs.mkdtempSync(path.join(tmpBase, "v3-cloud-media-ssr-"));
  ssrTmpDir = tsxOut;

  const v3Files = collectFiles(
    path.join(ROOT, "src/site/v3"),
    (n) => n.endsWith(".ts") || n.endsWith(".tsx"),
  ).filter((full) => !full.includes(`${path.sep}preview${path.sep}`));
  const sharedFiles = collectFiles(
    path.join(ROOT, "src/site"),
    (n) => n.endsWith(".ts") && !n.includes("SiteRenderer") && !n.includes("render"),
  );
  const unique = Array.from(new Set([...v3Files, ...sharedFiles]));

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
      ...unique.map((f) => path.relative(ROOT, f).split(path.sep).join("/")),
    ],
    { cwd: ROOT, shell: true, encoding: "utf8" },
  );

  return require(path.join(tsxOut, "site/v3/V3WebsiteRenderer.js")).V3WebsiteRenderer;
}

// ---- 1. Media reference contract & V3 schema validation ----------------------------------------

test("cloud media reference contract accepts canonical storage URIs and rejects traversal/unsafe schemes", () => {
  const validUri = "storage://website-media/user_alpha/site_test_1/img_01.webp";
  const parsed = v3.parseCloudMediaRef(validUri);
  assert.ok(parsed);
  assert.equal(parsed.bucket, "website-media");
  assert.equal(parsed.ownerId, "user_alpha");
  assert.equal(parsed.websiteId, "site_test_1");
  assert.equal(parsed.fileName, "img_01.webp");
  assert.equal(parsed.objectPath, "user_alpha/site_test_1/img_01.webp");

  // Traversal, wrong bucket, missing segments, queries/fragments, SVG extensions, and control chars are rejected
  for (const bad of [
    "",
    "storage://other-bucket/user_alpha/site_test_1/img_01.webp",
    "storage://website-media/user_alpha/site_test_1/../secret/img_01.png",
    "storage://website-media/user_alpha/site_test_1/img_01.svg",
    "storage://website-media/user_alpha/bad id with spaces/img_01.png",
    "storage://website-media/user_alpha/site_test_1/extra/img_01.png",
    "storage://website-media/user_alpha/site_test_1/img_01.png?download=1",
    "storage://website-media/user_alpha/site_test_1/img_01.png#frag",
    "storage://website-media/user_alpha/site_test_1/img_01.png\u0000",
    "https://example.com/a.jpg",
  ]) {
    assert.equal(v3.parseCloudMediaRef(bad), null, `Expected rejection for ${bad}`);
  }

  // Raw storage:// must NEVER pass safeImageUrl or resolveV3MediaUrl or LinkTargetV3
  assert.equal(safeImageUrl(validUri), "");
  assert.equal(v3.resolveV3MediaUrl({ url: validUri, alt: "Cloud image" }), "");
  assert.equal(v3.hasV3MediaSource({ url: validUri, alt: "Cloud image" }), true);
  assert.equal(v3.parseMediaAssetV3({ url: validUri, alt: "Cloud image" }, true).ok, true);
  assert.equal(v3.parseLinkTargetV3({ type: "url", value: validUri }).ok, false);
});

// ---- 2. Upload behavior, immutable paths, failure preservation & retry ---------------------------

test("cloud media uploads create immutable unique paths with upsert: false and reject invalid files", async () => {
  const mock = createMockMediaAdapter("user_alpha");
  let counter = 1;
  const manager = createCloudMediaManager({
    adapter: mock.adapter,
    generateId: () => `file_${counter++}`,
  });
  manager.syncAccount("user_alpha");

  const smallPng = new Blob([TINY_PNG_BYTES], { type: "image/png" });
  const up1 = await manager.uploadWebsiteImage({
    expectedUserId: "user_alpha",
    websiteId: "site_alpha_1",
    blob: smallPng,
    fileName: "hero.png",
    contentType: "image/png",
  });
  assert.equal(up1.ok, true);
  assert.equal(up1.mediaUrl, "storage://website-media/user_alpha/site_alpha_1/file_1.png");
  assert.ok(up1.signedUrl && up1.signedUrl.includes("user_alpha/site_alpha_1/file_1.png"));

  const up2 = await manager.uploadWebsiteImage({
    expectedUserId: "user_alpha",
    websiteId: "site_alpha_1",
    blob: smallPng,
    fileName: "hero.png",
    contentType: "image/png",
  });
  assert.equal(up2.ok, true);
  assert.notEqual(up1.mediaUrl, up2.mediaUrl);
  assert.equal(up2.mediaUrl, "storage://website-media/user_alpha/site_alpha_1/file_2.png");
  assert.equal(mock.uploads.length, 2);
  assert.equal(mock.uploads[0].upsert, false);
  assert.equal(mock.uploads[1].upsert, false);

  // Oversized (> 5 MB) and disallowed MIME types fail before upload
  const hugeBlob = new Blob([new Uint8Array(5 * 1024 * 1024 + 1)], { type: "image/jpeg" });
  const tooBig = await manager.uploadWebsiteImage({
    expectedUserId: "user_alpha",
    websiteId: "site_alpha_1",
    blob: hugeBlob,
    fileName: "huge.jpg",
    contentType: "image/jpeg",
  });
  assert.equal(tooBig.ok, false);
  assert.equal(tooBig.reason, "validation");

  const badMime = await manager.uploadWebsiteImage({
    expectedUserId: "user_alpha",
    websiteId: "site_alpha_1",
    blob: new Blob(["<svg/>"], { type: "image/svg+xml" }),
    fileName: "icon.svg",
    contentType: "image/svg+xml",
  });
  assert.equal(badMime.ok, false);
  assert.equal(badMime.reason, "validation");

  // Failed upload can be retried cleanly without incrementing mock.objects prematurely
  mock.setFailNextUpload("Temporary storage outage");
  const failed = await manager.uploadWebsiteImage({
    expectedUserId: "user_alpha",
    websiteId: "site_alpha_1",
    blob: smallPng,
    fileName: "retry.png",
    contentType: "image/png",
  });
  assert.equal(failed.ok, false);
  assert.equal(failed.reason, "error");
  assert.match(failed.message, /Temporary storage outage/);

  const retried = await manager.uploadWebsiteImage({
    expectedUserId: "user_alpha",
    websiteId: "site_alpha_1",
    blob: smallPng,
    fileName: "retry.png",
    contentType: "image/png",
  });
  assert.equal(retried.ok, true);

  // prepareImageUploadBlob enforces <= 5 MB and preserves GIF check cleanly
  const prepBad = await prepareImageUploadBlob({ name: "doc.pdf", type: "application/pdf", size: 100 });
  assert.equal(prepBad.ok, false);
  const prepGifBig = await prepareImageUploadBlob({
    name: "anim.gif",
    type: "image/gif",
    size: 5 * 1024 * 1024 + 10,
  });
  assert.equal(prepGifBig.ok, false);
});

// ---- 3. Expiration-aware caching, deduplication & account isolation ------------------------------

test("signed URL resolution deduplicates concurrent calls, refreshes expired URLs, and clears cache on sign-out/switch", async () => {
  let clock = 1_700_000_000_000;
  const mock = createMockMediaAdapter("user_alpha");
  let idSeq = 1;
  const manager = createCloudMediaManager({
    adapter: mock.adapter,
    signedUrlTtlSeconds: 120,
    refreshBufferMs: 15_000,
    now: () => clock,
    generateId: () => `img_${idSeq++}`,
  });
  manager.syncAccount("user_alpha");

  let cacheResets = 0;
  const unsub = manager.subscribe(() => {
    cacheResets += 1;
  });

  const mediaObjectPath = "user_alpha/site_alpha_1/img_1.png";
  const mediaUri = `storage://website-media/${mediaObjectPath}`;
  mock.objects.set(mediaObjectPath, {
    blob: new Blob([TINY_PNG_BYTES], { type: "image/png" }),
    contentType: "image/png",
  });

  // Concurrent resolutions coalesce into 1 createSignedUrl network call
  const [url1, url2, url3] = await Promise.all([
    manager.resolveSignedUrl(mediaUri),
    manager.resolveSignedUrl(mediaUri),
    manager.resolveSignedUrl(mediaUri),
  ]);
  assert.ok(url1);
  assert.equal(url1, url2);
  assert.equal(url2, url3);
  assert.equal(mock.signRequests.length, 1);

  // Subsequent read inside TTL window hits cache without calling storage
  clock += 30_000;
  const cached = await manager.resolveSignedUrl(mediaUri);
  assert.equal(cached, url1);
  assert.equal(mock.signRequests.length, 1);

  // Reading within refreshBuffer (120s TTL - 15s buffer = 105s) triggers fresh signed URL
  clock += 80_000; // +110s total
  const refreshed = await manager.resolveSignedUrl(mediaUri);
  assert.ok(refreshed && refreshed !== url1);
  assert.equal(mock.signRequests.length, 2);

  // Account switch clears cache immediately and blocks access to user_alpha's objects
  mock.setSessionUser("user_beta");
  manager.syncAccount("user_beta");
  assert.equal(cacheResets, 1);
  assert.equal(manager.getCachedSignedUrl(mediaUri), null);
  assert.equal(await manager.resolveSignedUrl(mediaUri), null);
  assert.equal(mock.signRequests.length, 2);

  // Sign-out also clears cache cleanly
  manager.syncAccount(null);
  assert.equal(cacheResets, 2);
  unsub();
});

test("in-flight upload or signed URL response is discarded if account switches mid-request", async () => {
  const mock = createMockMediaAdapter("user_alpha");
  const manager = createCloudMediaManager({
    adapter: mock.adapter,
    generateId: () => "inflight_1",
  });
  manager.syncAccount("user_alpha");

  // Switch account mid-upload
  mock.setUploadHook(async () => {
    mock.setSessionUser("user_beta");
    manager.syncAccount("user_beta");
  });

  const staleUpload = await manager.uploadWebsiteImage({
    expectedUserId: "user_alpha",
    websiteId: "site_alpha_1",
    blob: new Blob([TINY_PNG_BYTES], { type: "image/png" }),
    fileName: "stale.png",
    contentType: "image/png",
  });
  assert.equal(staleUpload.ok, false);
  assert.equal(staleUpload.reason, "stale");
  mock.setUploadHook(null);

  // Reset to user_alpha and test in-flight sign switching to user_beta
  mock.setSessionUser("user_alpha");
  manager.syncAccount("user_alpha");
  const pathA = "user_alpha/site_alpha_1/photo.png";
  mock.objects.set(pathA, { blob: new Blob([TINY_PNG_BYTES], { type: "image/png" }), contentType: "image/png" });
  mock.setSignHook(async () => {
    mock.setSessionUser("user_beta");
    manager.syncAccount("user_beta");
  });

  const staleSign = await manager.resolveSignedUrl(`storage://website-media/${pathA}`);
  assert.equal(staleSign, null);
  assert.equal(manager.getCachedSignedUrl(`storage://website-media/${pathA}`, "user_alpha"), null);
});

// ---- 4. Duplication, Snapshot Sharing & Unauthenticated SSR Preview -----------------------------

test("snapshot sharing embeds cloud media into a snapshot-only copy without mutating original doc, and renders unauthenticated", async () => {
  const V3WebsiteRenderer = loadV3RendererForTest();
  const mock = createMockMediaAdapter("user_alpha");
  let seq = 1;
  const manager = createCloudMediaManager({
    adapter: mock.adapter,
    generateId: () => `asset_${seq++}`,
  });
  manager.syncAccount("user_alpha");

  const entry = v3.getV3BlueprintEntry("maison-architecture");
  assert.ok(entry && entry.valid && entry.blueprint);
  let doc = v3.materializeBlueprint(entry.blueprint, {
    websiteId: "site_cloud_share",
    createdAt: "2026-12-01T10:00:00.000Z",
  });

  const pngBlob = new Blob([TINY_PNG_BYTES], { type: "image/png" });
  const heroUpload = await manager.uploadWebsiteImage({
    expectedUserId: "user_alpha",
    websiteId: doc.websiteId,
    blob: pngBlob,
    fileName: "hero.png",
    contentType: "image/png",
  });
  assert.equal(heroUpload.ok, true);

  const galleryUpload = await manager.uploadWebsiteImage({
    expectedUserId: "user_alpha",
    websiteId: doc.websiteId,
    blob: pngBlob,
    fileName: "gallery.png",
    contentType: "image/png",
  });
  assert.equal(galleryUpload.ok, true);

  // Set cloud URL on hero media and on a gallery list item
  const home = doc.pages.find((p) => p.id === doc.homePageId);
  const heroSection = home.sections[0];
  doc = v3.updateSectionData(doc, doc.homePageId, heroSection.id, "media", {
    url: heroUpload.mediaUrl,
    alt: "Uploaded cloud hero",
    focalPoint: { x: 0.5, y: 0.5 },
  });

  const gallerySection = home.sections.find((s) => Array.isArray(s.data.items) && s.data.items.some((it) => it && typeof it.image === "object"));
  assert.ok(gallerySection, "Expected a gallery/list section with item.image");
  const updatedItems = gallerySection.data.items.map((item, i) =>
    i === 0 ? { ...item, image: { url: galleryUpload.mediaUrl, alt: "Uploaded gallery tile" } } : item,
  );
  doc = v3.updateSectionData(doc, doc.homePageId, gallerySection.id, "items", updatedItems);

  // Validate document containing cloud media URIs passes strict parser
  const parsedDoc = v3.parseWebsiteDocumentV3(doc);
  assert.equal(parsedDoc.ok, true, parsedDoc.reason);

  // Raw doc with unresolved storage:// URI is blocked from raw makeSnapshot
  const rawSnap = await makeSnapshot(doc, "2026-12-01T11:00:00.000Z");
  assert.equal(rawSnap.ok, false);

  // Package into snapshot copy without mutating original doc
  const prepared = await manager.prepareSnapshotDoc(doc, blobToSnapshotDataUrl, "user_alpha");
  assert.equal(prepared.ok, true, prepared.message);
  assert.equal(v3.collectCloudMediaUris(doc).length, 2, "Original cloud document must keep storage:// URIs");
  assert.equal(v3.collectCloudMediaUris(prepared.doc).length, 0, "Snapshot copy must contain no storage:// URIs");

  const made = await makeSnapshot(prepared.doc, "2026-12-01T11:00:00.000Z");
  assert.equal(made.ok, true, made.reason);
  assert.ok(made.fragment.length <= SNAPSHOT_MAX_FRAGMENT);

  const opened = await openSnapshot(made.fragment);
  assert.equal(opened.ok, true, opened.reason);

  // Render opened snapshot unauthenticated (no V3MediaProvider mounted -> null context)
  const html = ReactDOMServer.renderToStaticMarkup(
    React.createElement(V3WebsiteRenderer, {
      doc: opened.doc,
      pageId: opened.doc.homePageId,
      interactive: false,
    }),
  );
  assert.match(html, /data:image\/png;base64,/);
  assert.doesNotMatch(html, /storage:\/\/website-media\//);

  // Duplicate website scenario: new websiteId references original storage:// URIs without copying objects
  const dupAdapterState = new Map();
  let revTick = 1;
  const fakeDb = {
    async getSessionUserId() {
      return "user_alpha";
    },
    async listRows(ownerId) {
      return { ok: true, data: [...dupAdapterState.values()].filter((r) => r.owner_id === ownerId) };
    },
    async getRow(ownerId, id) {
      const r = dupAdapterState.get(id);
      return { ok: true, data: r && r.owner_id === ownerId ? structuredClone(r) : null };
    },
    async insertRow(input) {
      const row = {
        ...input,
        revision: revTick++,
        created_at: "2026-12-01T11:05:00.000Z",
        updated_at: "2026-12-01T11:05:00.000Z",
      };
      dupAdapterState.set(input.id, row);
      return { ok: true, data: structuredClone(row) };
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

  await fakeDb.insertRow({
    id: doc.websiteId,
    owner_id: "user_alpha",
    document: doc,
    creation_fingerprint: null,
    origin: "template",
  });

  const duplicated = await duplicateCloudWebsite(fakeDb, "user_alpha", doc.websiteId);
  assert.equal(duplicated.ok, true, duplicated.reason);
  assert.notEqual(duplicated.site.id, doc.websiteId);
  assert.deepEqual(v3.collectCloudMediaUris(duplicated.site.doc), v3.collectCloudMediaUris(doc));

  // Owner still resolves the original storage:// URI even from the duplicated website context
  const resolvedDupUrl = await manager.resolveSignedUrl(heroUpload.mediaUrl, {
    expectedUserId: "user_alpha",
  });
  assert.ok(resolvedDupUrl);
});

test("snapshot packaging enforces size limits and fails cleanly on inaccessible private media", async () => {
  const mock = createMockMediaAdapter("user_alpha");
  const manager = createCloudMediaManager({ adapter: mock.adapter });
  manager.syncAccount("user_alpha");

  const entry = v3.getV3BlueprintEntry("crown-blade");
  let doc = v3.materializeBlueprint(entry.blueprint, {
    websiteId: "site_size_limit",
    createdAt: "2026-12-01T12:00:00.000Z",
  });

  const incompressibleBytes = require("node:crypto").randomBytes(140_000);
  const largePng = new Blob([incompressibleBytes], { type: "image/png" });
  const up = await manager.uploadWebsiteImage({
    expectedUserId: "user_alpha",
    websiteId: doc.websiteId,
    blob: largePng,
    fileName: "heavy.png",
    contentType: "image/png",
  });
  assert.equal(up.ok, true);

  const home = doc.pages.find((p) => p.id === doc.homePageId);
  doc = v3.updateSectionData(doc, doc.homePageId, home.sections[0].id, "media", {
    url: up.mediaUrl,
    alt: "Large snapshot image",
  });

  // Download failure shows clear message and does not alter doc
  mock.setFailNextDownload("Storage unreachable");
  const dlFailed = await manager.prepareSnapshotDoc(doc, blobToSnapshotDataUrl, "user_alpha");
  assert.equal(dlFailed.ok, false);
  assert.match(dlFailed.message, /Could not download/);

  // Successful embed that exceeds 120 KB compressed fragment is rejected by makeSnapshot
  const packaged = await manager.prepareSnapshotDoc(doc, blobToSnapshotDataUrl, "user_alpha");
  assert.equal(packaged.ok, true, packaged.message);
  const made = await makeSnapshot(packaged.doc, "2026-12-01T12:00:00.000Z");
  assert.equal(made.ok, false);
  assert.match(made.reason, /too large to share/i);
  // Original document stays unmutated with cloud storage URI
  assert.deepEqual(v3.collectCloudMediaUris(doc), [up.mediaUrl]);
});
