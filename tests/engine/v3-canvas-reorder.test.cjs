const test = require("node:test");
const assert = require("node:assert/strict");
const path = require("node:path");

const OUT = process.env.TEST_OUT;
const v3 = {
  ...require(path.join(OUT, "site/v3/index.js")),
  ...require(path.join(OUT, "site/v3/demoBlueprint.js")),
};
const { canvasDropIndex, validateCanvasReorder } = require(
  path.join(OUT, "site/v3/preview/canvasReorder.js"),
);

const boxes = [
  { id: "a", top: 0, bottom: 100 },
  { id: "b", top: 100, bottom: 200 },
  { id: "c", top: 200, bottom: 300 },
];

test("canvas drop uses final index excluding source", () => {
  assert.equal(canvasDropIndex(boxes, "a", 280), 2);
  assert.equal(canvasDropIndex(boxes, "c", 10), 0);
  assert.equal(canvasDropIndex(boxes, "b", 150), 1);
  assert.equal(canvasDropIndex(boxes, "a", -20), 0);
});

test("canvas reorder validates scope and final index", () => {
  const current = {
    selectable: true,
    pageId: "p",
    selectedSectionId: "a",
    doc: { pages: [{ id: "p", sections: boxes }] },
  };
  const msg = { type: "v3-preview:section-reorder", pageId: "p", sectionId: "a", index: 2 };
  assert.deepEqual(validateCanvasReorder(msg, current), {
    pageId: "p",
    sectionId: "a",
    index: 2,
  });
  for (const patch of [
    { index: -1 },
    { index: 3 },
    { index: 1.5 },
    { index: "1" },
    { pageId: "other" },
    { sectionId: "header" },
    { sectionId: "b" },
  ]) {
    assert.equal(validateCanvasReorder({ ...msg, ...patch }, current), null);
  }
  assert.equal(validateCanvasReorder(msg, { ...current, selectable: false }), null);
});

test("moveSectionToIndex: reorders in one undo step, keeps chrome invariant, and ignores no-op drops", () => {
  let baseDoc = v3.createV3TemplateCopyDocument(v3.DEMO_STUDIO_BLUEPRINT);
  for (const type of ["core.about", "core.services", "core.cta"]) {
    const home = baseDoc.pages.find((p) => p.id === baseDoc.homePageId);
    if (home && home.sections.length >= 3) break;
    const variant = v3.defaultV3Registry.getComponent(type).variants[0].id;
    baseDoc = v3.addSection(baseDoc, baseDoc.homePageId, type, variant, {
      starterData: v3.buildStarterDataForVariant(type, variant, v3.defaultV3Registry, baseDoc),
      registry: v3.defaultV3Registry,
    });
  }

  const homeId = baseDoc.homePageId;
  const originalOrder = baseDoc.pages.find((p) => p.id === homeId).sections.map((s) => s.id);
  assert.ok(originalOrder.length >= 3);
  const chromeSnapshot = JSON.stringify(baseDoc.chrome);

  let history = v3.createV3History(baseDoc);
  const firstId = originalOrder[0];

  // No-op drop to same index creates no history entry
  history = v3.commitV3History(
    history,
    (d) => v3.moveSectionToIndex(d, homeId, firstId, 0),
    null,
  );
  assert.equal(history.past.length, 0);

  // Move first to last -> single undo step and invariant chrome
  const lastIndex = originalOrder.length - 1;
  history = v3.commitV3History(
    history,
    (d) => v3.moveSectionToIndex(d, homeId, firstId, lastIndex),
    null,
  );
  assert.equal(history.past.length, 1);
  assert.deepEqual(
    history.present.pages.find((p) => p.id === homeId).sections.map((s) => s.id),
    [...originalOrder.slice(1), firstId],
  );
  assert.equal(JSON.stringify(history.present.chrome), chromeSnapshot);

  // One undo step restores original order
  history = v3.undoV3History(history);
  assert.equal(history.past.length, 0);
  assert.deepEqual(
    history.present.pages.find((p) => p.id === homeId).sections.map((s) => s.id),
    originalOrder,
  );
});
