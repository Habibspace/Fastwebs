// Draft snapshots: a website carried in the link.
// Round trips across all 7 V3 templates, tampered/malformed link rejection, zip-bomb/size limits,
// historical V2 snapshot upgrade/compatibility notice, and URL rendering safety.
// Run with: npm test
const test = require("node:test");
const assert = require("node:assert/strict");
const path = require("node:path");

const OUT = process.env.TEST_OUT;
const req = (p) => require(path.join(OUT, p));

req("templates/index.js");
const { makeSnapshot, openSnapshot, SNAPSHOT_PREFIX, SNAPSHOT_MAX_FRAGMENT, SNAPSHOT_MAX_JSON_BYTES } = req("site/snapshot.js");
const { listCatalogTemplates } = req("templates/registry.js");
const V3 = req("site/v3/index.js");
const { safeImageUrl } = req("site/urls.js");
const { buildLegacyV2Document } = require("./fixtures/legacyV2Fixtures.cjs");

const ORIGIN = "https://fastwebs.example";
const NOW = "2026-11-20T09:00:00.000Z";
const clone = (v) => JSON.parse(JSON.stringify(v));

function starterDoc(templateId = "smithdental") {
  const entry = V3.getV3BlueprintEntry(templateId);
  assert.ok(entry?.blueprint, `Missing blueprint for ${templateId}`);
  return V3.createV3TemplateCopyDocument(entry.blueprint);
}

/** A heavily customised V3 website: details, long copy, image addresses, and extra sections. */
function customised(templateId = "smithdental") {
  let doc = starterDoc(templateId);
  doc = V3.updateBrand(doc, {
    name: "Northfield Family & Orthodontic Partners",
    phone: "(555) 018-2040",
    email: "hello@northfield.example",
    instagram: "https://www.instagram.com/northfielddental",
  });
  const bodyComps = V3.defaultV3Registry.listComponents().filter((c) => c.role === "body");
  for (let i = 0; i < 6; i++) {
    const comp = bodyComps[(i * 3) % bodyComps.length];
    doc = V3.addSection(doc, doc.homePageId, comp.type, comp.variants[0].id);
  }
  const long = "Gentle, unhurried care for every age, with clear pricing and same-week appointments. ".repeat(4);
  const image = "https://images.unsplash.com/photo-1629909613654-28e377c37b09?auto=format&fit=crop&w=1600&q=80&utm_source=fastwebs";
  for (const page of doc.pages) {
    for (const s of page.sections) {
      const variant = V3.defaultV3Registry.getVariant(s.type, s.variant);
      if (!variant) continue;
      for (const field of variant.fields) {
        if (field.kind === "text" && typeof s.data[field.key] === "string" && s.data[field.key].length > 0 && !field.key.toLowerCase().includes("cta")) {
          doc = V3.updateSectionData(doc, page.id, s.id, field.key, long.slice(0, 180));
        } else if (field.kind === "multiline" && typeof s.data[field.key] === "string" && s.data[field.key].length > 0) {
          doc = V3.updateSectionData(doc, page.id, s.id, field.key, long);
        } else if (field.kind === "media" && s.data[field.key]?.url) {
          doc = V3.updateSectionData(doc, page.id, s.id, field.key, {
            url: image,
            alt: "Practice facility",
            focalPoint: { x: 0.5, y: 0.5 },
          });
        }
      }
    }
  }
  return doc;
}

// ---- Round trips -----------------------------------------------------------------------------------

for (const meta of listCatalogTemplates()) {
  test(`a ${meta.id} template snapshot opens to the same V3 website`, async () => {
    const doc = starterDoc(meta.id);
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
  const homeCount = doc.pages[0].sections.length;
  t.diagnostic(`customised site (${homeCount} home sections): JSON ${JSON.stringify(doc).length} chars, full link ${url.length} chars`);
  assert.ok(url.length < 25000, "a customised site stays far below browser URL fragment limits");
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
  const target = doc.pages[0].sections[0];
  const later = V3.updateSectionData(doc, doc.homePageId, target.id, "heading", "A brand new line added after sharing");
  assert.notEqual(JSON.stringify(later), JSON.stringify(doc));
  const opened = await openSnapshot(made.fragment);
  assert.equal(opened.ok, true, opened.reason);
  assert.deepEqual(clone(opened.doc), clone(doc), "the earlier link still shows the earlier content");
});

// ---- Historical V2 snapshot handling ---------------------------------------------------------------

test("historical lossless V2 snapshots open upgraded to V3 while unsupported V2 snapshots return a compatibility notice", async () => {
  const losslessV2 = buildLegacyV2Document("smithdental", "site_snap_hist_ok");
  const losslessBytes = new TextEncoder().encode(JSON.stringify({ format: "fastwebs-draft", version: 1, sharedAt: NOW, doc: losslessV2 }));
  const losslessFragment = SNAPSHOT_PREFIX + Buffer.from(await gzipBytes(losslessBytes)).toString("base64url");
  const openedLossless = await openSnapshot(losslessFragment);
  assert.equal(openedLossless.ok, true, openedLossless.reason);
  assert.equal(openedLossless.upgradedFromV2, true);
  assert.equal(openedLossless.doc.schemaVersion, 3);
  assert.equal(openedLossless.doc.brand.name, "Smith Dental");

  const unsupportedV2 = buildLegacyV2Document("legal", "site_snap_hist_bad");
  unsupportedV2.sections.find((s) => s.type === "hero").variant = "split-image";
  const badBytes = new TextEncoder().encode(JSON.stringify({ format: "fastwebs-draft", version: 1, sharedAt: NOW, doc: unsupportedV2 }));
  const badFragment = SNAPSHOT_PREFIX + Buffer.from(await gzipBytes(badBytes)).toString("base64url");
  const openedBad = await openSnapshot(badFragment);
  assert.equal(openedBad.ok, false);
  assert.equal(openedBad.unsupportedLegacy, true);
  assert.ok(Array.isArray(openedBad.limitations) && openedBad.limitations.length > 0);
  assert.match(openedBad.reason, /no longer supported/i);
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

test("a snapshot whose website fails strict validation is refused, and unknown keys are refused", async () => {
  const doc = clone(starterDoc("smithdental"));
  doc.surprise = "not part of the schema";
  const bytes = new TextEncoder().encode(JSON.stringify({ format: "fastwebs-draft", version: 1, sharedAt: NOW, doc }));
  const opened = await openSnapshot(SNAPSHOT_PREFIX + Buffer.from(await gzipBytes(bytes)).toString("base64url"));
  assert.equal(opened.ok, false);
  assert.match(opened.reason, /can't be shown/);
});

test("an envelope with extra fields is refused", async () => {
  const bytes = new TextEncoder().encode(
    JSON.stringify({ format: "fastwebs-draft", version: 1, sharedAt: NOW, doc: starterDoc("smithdental"), extra: 1 }),
  );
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
  const doc = starterDoc("smithdental");
  // Inject a huge uncompressible data URL payload that makes JSON exceed limits
  const noisy = require("node:crypto").randomBytes(160_000).toString("base64");
  const oversized = V3.updateSectionData(doc, "page-home", "sd-hero", "media", {
    url: `data:image/webp;base64,${noisy}`,
    alt: "Large upload",
    focalPoint: { x: 0.5, y: 0.5 },
  });
  const made = await makeSnapshot(oversized, NOW);
  assert.equal(made.ok, false, "an oversized website is not offered as a link");
  assert.equal(typeof made.reason, "string");
});

// ---- Rendering safety -------------------------------------------------------------------------------

test("an unsafe image address in a snapshot is refused by strict validation or sanitized", async () => {
  const doc = clone(starterDoc("smithdental"));
  doc.pages[0].sections[0].data.media.url = "javascript:alert(1)";
  const made = await makeSnapshot(doc, NOW);
  assert.equal(made.ok, false, "javascript: media URL must be refused before sharing");
  assert.equal(safeImageUrl("javascript:alert(1)"), "");
});

// ---- helpers ----------------------------------------------------------------------------------------

async function gzipBytes(bytes) {
  const stream = new Blob([bytes]).stream().pipeThrough(new CompressionStream("gzip"));
  return new Uint8Array(await new Response(stream).arrayBuffer());
}
