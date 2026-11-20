// Draft snapshots: a website carried in the link. Round trips, tampered and malformed links, limits, and frozen copies.
// Run with: npm test
const test = require("node:test");
const assert = require("node:assert/strict");
const path = require("node:path");

const OUT = process.env.TEST_OUT;
const req = (p) => require(path.join(OUT, p));

req("templates/index.js");
const { makeSnapshot, openSnapshot, SNAPSHOT_PREFIX, SNAPSHOT_MAX_FRAGMENT, SNAPSHOT_MAX_JSON_BYTES } = req("site/snapshot.js");
const { buildDocument, TEMPLATE_IDS, TEMPLATE_COPY_WEBSITE_ID } = req("site/defaults.js");
const { addSection, updateSectionProp } = req("site/document.js");
const { SECTION_REGISTRY } = req("site/registry.js");
const { safeImageUrl } = req("site/urls.js");

const ORIGIN = "https://fastwebs.example";
const NOW = "2026-11-20T09:00:00.000Z";
const clone = (v) => JSON.parse(JSON.stringify(v));

/** A heavily customised website: details, long copy, image addresses, and extra sections. */
function customised(templateId = "smithdental") {
  let doc = buildDocument(templateId, "site_custom");
  doc = { ...doc, brand: { ...doc.brand, name: "Northfield Family & Orthodontic Partners", phone: "(555) 018-2040", email: "hello@northfield.example", instagram: "https://www.instagram.com/northfielddental" } };
  const types = Object.keys(SECTION_REGISTRY);
  for (let i = 0; i < 6; i++) {
    const t = types[(i * 3) % types.length];
    doc = addSection(doc, t, SECTION_REGISTRY[t].variants[0].id);
  }
  const long = "Gentle, unhurried care for every age, with clear pricing and same-week appointments. ".repeat(6);
  const image = "https://images.unsplash.com/photo-1629909613654-28e377c37b09?auto=format&fit=crop&w=1600&q=80&utm_source=fastwebs";
  for (const s of doc.sections) {
    for (const [key, value] of Object.entries(s.props || {})) {
      if (typeof value !== "string") continue;
      doc = updateSectionProp(doc, s.id, key, /image|url|src/i.test(key) ? image : value ? long : value);
    }
  }
  return doc;
}

// ---- Round trips -----------------------------------------------------------------------------------

for (const id of TEMPLATE_IDS) {
  test(`a ${id} template snapshot opens to the same website`, async () => {
    const doc = buildDocument(id, TEMPLATE_COPY_WEBSITE_ID);
    const made = await makeSnapshot(doc, NOW);
    assert.equal(made.ok, true, made.reason);
    const opened = await openSnapshot(made.fragment);
    assert.equal(opened.ok, true, opened.reason);
    assert.deepEqual(clone(opened.doc), clone(doc));
    assert.equal(opened.sharedAt, NOW);
  });
}

test("a heavily customised website opens to the same content, and its link stays small", async (t) => {
  const doc = customised();
  const made = await makeSnapshot(doc, NOW);
  assert.equal(made.ok, true, made.reason);
  const opened = await openSnapshot(made.fragment);
  assert.equal(opened.ok, true, opened.reason);
  assert.deepEqual(clone(opened.doc), clone(doc));
  const url = `${ORIGIN}/draft#${made.fragment}`;
  t.diagnostic(`customised site (${doc.sections.length} sections): JSON ${JSON.stringify(doc).length} chars, full link ${url.length} chars`);
  assert.ok(url.length < 20000, "a customised site stays far below the browser limits");
});

test("making a snapshot never changes the website it was made from", async () => {
  const doc = customised("restaurant");
  const before = clone(doc);
  await makeSnapshot(doc, NOW);
  assert.deepEqual(doc, before);
});

test("a link made earlier keeps the content it was made with, whatever is edited afterwards", async () => {
  const doc = customised();
  const made = await makeSnapshot(doc, NOW);
  assert.equal(made.ok, true, made.reason);
  const target = doc.sections[1];
  const key = Object.keys(target.props).find((k) => typeof target.props[k] === "string" && target.props[k].length > 0);
  const later = updateSectionProp(doc, target.id, key, "A brand new line added after sharing");
  assert.notEqual(JSON.stringify(later), JSON.stringify(doc));
  const opened = await openSnapshot(made.fragment);
  assert.equal(opened.ok, true, opened.reason);
  assert.deepEqual(clone(opened.doc), clone(doc), "the earlier link still shows the earlier content");
});

// ---- Tampered and malformed links -------------------------------------------------------------------

test("a link with a changed character never shows different content (refused, or the same content)", async () => {
  const doc = customised();
  const made = await makeSnapshot(doc, NOW);
  assert.equal(made.ok, true, made.reason);
  const body = made.fragment.slice(SNAPSHOT_PREFIX.length);
  const original = clone(doc);
  let refused = 0;
  for (let at = 0; at < body.length - 2; at += Math.max(1, Math.floor(body.length / 60))) {
    const flipped = body[at] === "A" ? "B" : "A";
    const tampered = body.slice(0, at) + flipped + body.slice(at + 1);
    const opened = await openSnapshot(SNAPSHOT_PREFIX + tampered);
    if (!opened.ok) refused++;
    else assert.deepEqual(clone(opened.doc), original, `changing character ${at} must not change what is shown`);
  }
  assert.ok(refused > 30, "most edits are refused outright (the checksum catches them)");
});

test("a truncated link does not open", async () => {
  const made = await makeSnapshot(customised(), NOW);
  assert.equal(made.ok, true, made.reason);
  const opened = await openSnapshot(made.fragment.slice(0, made.fragment.length - 200));
  assert.equal(opened.ok, false);
});

test("text that is not a draft link is refused with a plain reason", async () => {
  for (const junk of ["", "#", "fw1.", "https://example.com", "fw2.abc", "fw1.!!!not-base64!!!", "fw1.AAAA"]) {
    const opened = await openSnapshot(junk);
    assert.equal(opened.ok, false, `"${junk}" must be refused`);
    assert.equal(typeof opened.reason, "string");
    assert.ok(opened.reason.length > 0);
  }
});

test("a valid compressed payload that is not a snapshot is refused", async () => {
  const bytes = new TextEncoder().encode(JSON.stringify({ format: "something-else", version: 1, sharedAt: NOW, doc: {} }));
  const packed = await gzipBytes(bytes);
  const opened = await openSnapshot(SNAPSHOT_PREFIX + Buffer.from(packed).toString("base64url"));
  assert.equal(opened.ok, false);
});

test("a snapshot from a newer version of Fastwebs is refused, saying so", async () => {
  const bytes = new TextEncoder().encode(JSON.stringify({ format: "fastwebs-draft", version: 2, sharedAt: NOW, doc: {} }));
  const opened = await openSnapshot(SNAPSHOT_PREFIX + Buffer.from(await gzipBytes(bytes)).toString("base64url"));
  assert.equal(opened.ok, false);
  assert.match(opened.reason, /newer version/);
});

test("a snapshot whose website fails the strict parser is refused, and unknown keys are refused", async () => {
  const doc = clone(buildDocument("smithdental", "site_bad"));
  doc.surprise = "not part of the schema";
  const bytes = new TextEncoder().encode(JSON.stringify({ format: "fastwebs-draft", version: 1, sharedAt: NOW, doc }));
  const opened = await openSnapshot(SNAPSHOT_PREFIX + Buffer.from(await gzipBytes(bytes)).toString("base64url"));
  assert.equal(opened.ok, false);
  assert.match(opened.reason, /can't be shown/);
});

test("an envelope with extra fields is refused", async () => {
  const bytes = new TextEncoder().encode(JSON.stringify({ format: "fastwebs-draft", version: 1, sharedAt: NOW, doc: buildDocument("smithdental", "site_x"), extra: 1 }));
  const opened = await openSnapshot(SNAPSHOT_PREFIX + Buffer.from(await gzipBytes(bytes)).toString("base64url"));
  assert.equal(opened.ok, false);
});

// ---- Limits -----------------------------------------------------------------------------------------

test("an oversized link is refused before it is decoded", async () => {
  const huge = SNAPSHOT_PREFIX + "A".repeat(SNAPSHOT_MAX_FRAGMENT);
  const opened = await openSnapshot(huge);
  assert.equal(opened.ok, false);
  assert.match(opened.reason, /too long/);
});

test("a small link that expands past the size limit is refused (zip-bomb guard)", async () => {
  const bomb = await gzipBytes(new Uint8Array(SNAPSHOT_MAX_JSON_BYTES + 500_000));
  const fragment = SNAPSHOT_PREFIX + Buffer.from(bomb).toString("base64url");
  assert.ok(fragment.length < SNAPSHOT_MAX_FRAGMENT, "the bomb itself is a small link");
  const opened = await openSnapshot(fragment);
  assert.equal(opened.ok, false);
  assert.match(opened.reason, /too large/);
});

test("a website too large for a link is refused when making one, with a reason", async () => {
  let doc = customised();
  const long = "word ".repeat(SNAPSHOT_MAX_FRAGMENT / 2);
  for (const s of doc.sections) {
    for (const key of Object.keys(s.props || {})) {
      if (typeof s.props[key] === "string" && !/image|url|src/i.test(key)) doc = updateSectionProp(doc, s.id, key, long);
    }
  }
  const made = await makeSnapshot(doc, NOW);
  assert.equal(made.ok, false, "an oversized website is not offered as a link");
  assert.equal(typeof made.reason, "string");
});

// ---- Rendering safety -------------------------------------------------------------------------------

test("an unsafe image address in a snapshot is never used as an image", async () => {
  const doc = customised();
  const hero = doc.sections.find((s) => s.type === "hero") ?? doc.sections[1];
  const key = Object.keys(hero.props).find((k) => /image/i.test(k));
  if (!key) return;
  const unsafe = updateSectionProp(doc, hero.id, key, "javascript:alert(1)");
  const made = await makeSnapshot(unsafe, NOW);
  if (!made.ok) return; // refused outright is also acceptable
  const opened = await openSnapshot(made.fragment);
  assert.equal(opened.ok, true, opened.reason);
  const shown = opened.doc.sections.find((s) => s.id === hero.id).props[key];
  assert.equal(safeImageUrl(shown), "", "the renderer shows nothing for it");
});

// ---- helpers ----------------------------------------------------------------------------------------

async function gzipBytes(bytes) {
  const stream = new Blob([bytes]).stream().pipeThrough(new CompressionStream("gzip"));
  return new Uint8Array(await new Response(stream).arrayBuffer());
}
