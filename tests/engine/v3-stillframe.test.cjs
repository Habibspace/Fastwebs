const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const req = (p) => require(path.join(process.env.TEST_OUT, p));
const { STILLFRAME_BLUEPRINT } = req("site/v3/stillframeBlueprint.js");
const { materializeBlueprint } = req("site/v3/blueprint.js");
const { parseWebsiteDocumentV3 } = req("site/v3/validate.js");
const { defaultV3Registry } = req("site/v3/starterSchemas.js");
const { duplicateSection, setSectionOption, setWebsiteMotion, updateSectionData } = req("site/v3/operations.js");
const { makeSnapshot, openSnapshot } = req("site/snapshot.js");
const { resolveResponsiveSrcSet } = req("site/v3/responsiveMedia.js");
const { loadTemplateBlueprint } = req("templates/loadBlueprint.js");
const create = () => materializeBlueprint(STILLFRAME_BLUEPRINT);

test("STILLFRAME registers and materializes seven native pages with valid creative links", async () => {
  const entry = await loadTemplateBlueprint("stillframe");
  assert.equal(entry?.id ?? entry?.blueprint?.id, "stillframe");
  const doc = create();
  assert.equal(parseWebsiteDocumentV3(doc).ok, true);
  assert.equal(doc.pages.length, 7);
  assert.equal(doc.pages.filter((p) => p.kind === "detail").length, 3);
  assert.equal(doc.pages[0].chrome.header, "overlay");
  for (const p of doc.pages) for (const section of p.sections) {
    assert.ok(defaultV3Registry.getVariant(section.type, section.variant));
    if (section.data.items) for (const item of section.data.items) {
      if (item.link?.type === "page") assert.ok(doc.pages.some((link) => link.id === item.link.value));
    }
  }
});

test("STILLFRAME uses registered fields for image, layout, copy and pitch bindings", () => {
  const doc = create();
  const hero = doc.pages[0].sections[0];
  const url = hero.data.media.url;
  assert.ok(fs.existsSync(path.join(__dirname, "../../public", url)));
  assert.match(resolveResponsiveSrcSet(url), /480w.*1536w/);
  const change = setSectionOption(doc, "page-home", hero.id, "contentAlign", "center");
  assert.equal(change.pages[0].sections[0].options.contentAlign, "center");
  const rename = updateSectionData(change, "page-home", hero.id, "heading", "A new cinematic portfolio");
  assert.equal(rename.pages[0].sections[0].data.heading, "A new cinematic portfolio");
  assert.notEqual(hero.data.heading, rename.pages[0].sections[0].data.heading);
  assert.equal(doc.pitchBindings.headline.sectionId, hero.id);
});

test("Shared V3 motion stays compatible with duplicate, global Off and frozen snapshots", async () => {
  const doc = create();
  const duplicate = duplicateSection(doc, "page-home", "still-selected");
  const index = duplicate.pages[0].sections.findIndex((section) => section.id === "still-selected");
  assert.equal(duplicate.pages[0].sections[index + 1].motion, "stagger");
  const frozen = await makeSnapshot(setWebsiteMotion(duplicate, false), "2026-12-24T12:00:00.000Z");
  assert.equal(frozen.ok, true, frozen.reason);
  const reopened = await openSnapshot(frozen.fragment);
  assert.equal(reopened.ok, true, reopened.reason);
  assert.equal(reopened.doc.motion, "off");
  assert.equal(reopened.doc.pages[0].sections[index + 1].motion, "stagger");
  assert.deepEqual(reopened.doc.pages[0].sections.find((section) => section.id === "still-about-preview").elementMotion,
    { heading: "fade-up", media: "reveal-right" });
});

test("Shared observer can watch a stagger grid's first card without animating its wrapper or adding observers", () => {
  const { observeV3Entrances } = req("site/v3/entranceMotion.js");
  const anchor = {};
  const attributes = new Map([["data-v3-entrance", "stagger"], ["data-v3-entrance-id", "grid"]]);
  const wrapper = {
    getAttribute: (key) => attributes.get(key),
    querySelector: (selector) => selector === "[data-v3-stagger-observe]" ? anchor : null,
    setAttribute: (key, value) => attributes.set(key, value),
    removeAttribute: (key) => attributes.delete(key),
    contains: () => false,
  };
  let callback;
  let count = 0;
  let removed;
  const root = {
    querySelectorAll: () => [wrapper],
    addEventListener() {}, removeEventListener() {},
    ownerDocument: { defaultView: {
      IntersectionObserver: class {
        constructor(fn) { count++; callback = fn; }
        observe(target) { assert.equal(target, anchor); }
        unobserve(target) { removed = target; }
        disconnect() {}
      },
      matchMedia: () => ({ matches: false }),
    } },
  };
  const seen = new Set();
  const stop = observeV3Entrances(root, seen);
  callback([{ target: anchor, isIntersecting: false }]);
  assert.equal(attributes.has("data-v3-entrance-running"), false);
  callback([{ target: anchor, isIntersecting: true }]);
  assert.equal(attributes.has("data-v3-entrance-running"), true);
  assert.equal(count, 1);
  assert.equal(removed, anchor);
  assert.deepEqual([...seen], ["grid"]);
  stop();
  assert.equal(attributes.has("data-v3-entrance-running"), false);
});
