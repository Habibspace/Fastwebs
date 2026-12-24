const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const req = (p) => require(path.join(process.env.TEST_OUT, p));
const { createStudioDocumentForComponent } = req("site/v3/studio/sampleData.js");
const { parseWebsiteDocumentV3 } = req("site/v3/validate.js");
const { updateSectionData, setSectionOption, setWebsiteMotion, duplicateSection, changeVariant } = req("site/v3/operations.js");
const { depthPairStatus, sameDepthCanvasRatio, DEPTH_BACKGROUND, DEPTH_FOREGROUND } = req("site/v3/depthLayer.js");
const { makeSnapshot, openSnapshot } = req("site/snapshot.js");
const { resolveResponsiveSrcSet } = req("site/v3/responsiveMedia.js");
const get = (doc) => doc.pages[0].sections[0];
const setup = () => createStudioDocumentForComponent("core.hero", "depth-layer");
const custom = (name) => ({ url: "https://example.com/" + name + ".webp", alt: name, focalPoint: { x: 0.5, y: 0.5 } });

test("Depth Layer is registered, materializes real media, and has matching responsive candidates", () => {
  const { doc } = setup();
  assert.equal(parseWebsiteDocumentV3(doc).ok, true);
  assert.equal(get(doc).variant, "depth-layer");
  assert.equal(depthPairStatus(get(doc)), "approved");
  const renderer = fs.readFileSync("src/site/v3/starterRenderers.tsx","utf8");
  assert.match(renderer, /"core\.hero\/depth-layer": V3Hero/);
  for (const url of [DEPTH_BACKGROUND, DEPTH_FOREGROUND]) {
    assert.ok(fs.statSync("public" + url).size < 165_000);
    for (const candidate of resolveResponsiveSrcSet(url).split(", ")) {
      assert.ok(fs.statSync("public" + candidate.split(" ")[0]).size > 0);
    }
  }
});

test("Depth Layer disables mixed, missing or changed pairs and preserves confirmation through crop-only edits", () => {
  const { doc, pageId, sectionId } = setup();
  const replace = (d, key, media) => updateSectionData(d, pageId, sectionId, key, media);
  const confirm = (d) => setSectionOption(d, pageId, sectionId, "confirmDepthPair", true);
  const one = replace(doc, "media", custom("photo"));
  assert.equal(depthPairStatus(get(confirm(one))), "unconfirmed");
  const swapped = replace(replace(doc, "media", { ...custom("stock"), url: DEPTH_FOREGROUND }), "foreground", { ...custom("stock"), url: DEPTH_BACKGROUND });
  assert.equal(depthPairStatus(get(confirm(swapped))), "unconfirmed");
  const both = replace(one, "foreground", custom("cutout"));
  assert.equal(depthPairStatus(get(both)), "unconfirmed");
  const confirmed = confirm(both);
  assert.equal(depthPairStatus(get(confirmed)), "approved");
  const cropped = replace(confirmed, "media", { ...custom("photo"), focalPoint: { x: .65, y: .42 } });
  assert.equal(depthPairStatus(get(cropped)), "approved");
  assert.equal(depthPairStatus(get(replace(cropped, "media", custom("new-photo")))), "unconfirmed");
  assert.equal(depthPairStatus(get(replace(cropped, "foreground", undefined))), "missing");
  assert.equal(sameDepthCanvasRatio(1536/1024,1280/853), true);
  assert.equal(sameDepthCanvasRatio(1536/1024,1200/800), true);
  assert.equal(sameDepthCanvasRatio(1536/1024,1000/1024), false);
});

test("Depth Layer survives duplication, switching, and a frozen Motion Off snapshot", async () => {
  const { doc, pageId, sectionId } = setup();
  const scaled = setSectionOption(doc, pageId, sectionId, "wordScale", "monumental");
  const duplicated = duplicateSection(scaled, pageId, sectionId);
  assert.equal(duplicated.pages[0].sections[1].options.wordScale, "monumental");
  assert.equal(depthPairStatus(duplicated.pages[0].sections[1]), "approved");
  const other = changeVariant(duplicated, pageId, sectionId, "immersive");
  assert.equal(get(other).variant, "immersive");
  assert.equal(get(other).data.foreground, undefined);
  const off = setWebsiteMotion(duplicated, false);
  const frozen = await makeSnapshot(off, "2026-12-24T12:00:00.000Z");
  assert.equal(frozen.ok, true, frozen.reason);
  const reopened = await openSnapshot(frozen.fragment);
  assert.equal(reopened.ok, true, reopened.reason);
  assert.equal(reopened.doc.motion, "off");
  assert.equal(depthPairStatus(get(reopened.doc)), "approved");
});
