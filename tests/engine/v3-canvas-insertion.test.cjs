// E2.1 + E3: Canvas section insertion semantics, single-step undo, chrome invariance,
// and action-bridge validation.

const test = require("node:test");
const assert = require("node:assert/strict");
const path = require("node:path");

const OUT = process.env.TEST_OUT;
const v3 = {
  ...require(path.join(OUT, "site/v3/index.js")),
  ...require(path.join(OUT, "site/v3/demoBlueprint.js")),
};
const bridge = require(path.join(OUT, "site/v3/preview/canvasActions.js"));

function insertSectionAt(doc, pageId, type, variant, anchorId, side) {
  const page = doc.pages.find((p) => p.id === pageId);
  assert.ok(page);
  const index = anchorId === null ? page.sections.length : page.sections.findIndex((s) => s.id === anchorId);
  assert.ok(index >= 0);

  const starterData = v3.buildStarterDataForVariant(type, variant, v3.defaultV3Registry, doc);
  const addedDoc = v3.addSection(doc, pageId, type, variant, {
    starterData,
    registry: v3.defaultV3Registry,
  });
  assert.notEqual(addedDoc, doc);

  const oldIds = new Set(page.sections.map((s) => s.id));
  const added = addedDoc.pages.find((p) => p.id === pageId).sections.find((s) => !oldIds.has(s.id));
  assert.ok(added);

  const destination = anchorId === null ? index : index + (side === "after" ? 1 : 0);
  const next = v3.moveSectionToIndex(addedDoc, pageId, added.id, destination);
  return { next, addedId: added.id };
}

function firstVariant(type) {
  const comp = v3.defaultV3Registry.getComponent(type);
  assert.ok(comp && comp.variants.length > 0);
  return comp.variants[0].id;
}

function makeBaseDoc() {
  let doc = v3.createV3TemplateCopyDocument(v3.DEMO_STUDIO_BLUEPRINT);
  const fillerTypes = ["core.about", "core.services", "core.cta"];
  for (const type of fillerTypes) {
    const home = doc.pages.find((p) => p.id === doc.homePageId);
    if (home && home.sections.length >= 3) break;
    const variant = firstVariant(type);
    doc = v3.addSection(doc, doc.homePageId, type, variant, {
      starterData: v3.buildStarterDataForVariant(type, variant, v3.defaultV3Registry, doc),
      registry: v3.defaultV3Registry,
    });
  }
  return v3.addPage(doc, { id: "page-empty", slug: "/empty", title: "Empty", sections: [] });
}

test("canvas section insertion: before first, after middle, after last, empty page, single undo & chrome invariant", () => {
  const initialDoc = makeBaseDoc();
  const chromeSnapshot = JSON.stringify(initialDoc.chrome);
  const home = initialDoc.pages.find((p) => p.id === initialDoc.homePageId);
  assert.ok(home && home.sections.length >= 3);
  const originalOrder = home.sections.map((s) => s.id);
  const firstId = originalOrder[0];
  const middleId = originalOrder[1];
  const lastId = originalOrder[originalOrder.length - 1];

  // 1. Insert before first -> index 0, one undo step
  {
    let history = v3.createV3History(initialDoc);
    const { next, addedId } = insertSectionAt(
      history.present,
      home.id,
      "core.cta",
      firstVariant("core.cta"),
      firstId,
      "before",
    );
    history = v3.commitV3History(history, () => next, null);

    const updatedOrder = history.present.pages.find((p) => p.id === home.id).sections.map((s) => s.id);
    assert.deepEqual(updatedOrder, [addedId, ...originalOrder]);
    assert.equal(JSON.stringify(history.present.chrome), chromeSnapshot);

    history = v3.undoV3History(history);
    assert.deepEqual(
      history.present.pages.find((p) => p.id === home.id).sections.map((s) => s.id),
      originalOrder,
    );
  }

  // 2. Insert after middle -> index 2, one undo step
  {
    let history = v3.createV3History(initialDoc);
    const { next, addedId } = insertSectionAt(
      history.present,
      home.id,
      "core.stats",
      firstVariant("core.stats"),
      middleId,
      "after",
    );
    history = v3.commitV3History(history, () => next, null);

    const expected = [...originalOrder.slice(0, 2), addedId, ...originalOrder.slice(2)];
    const updatedOrder = history.present.pages.find((p) => p.id === home.id).sections.map((s) => s.id);
    assert.deepEqual(updatedOrder, expected);
    assert.equal(JSON.stringify(history.present.chrome), chromeSnapshot);

    history = v3.undoV3History(history);
    assert.deepEqual(
      history.present.pages.find((p) => p.id === home.id).sections.map((s) => s.id),
      originalOrder,
    );
  }

  // 3. Insert after last -> appended at end, one undo step
  {
    let history = v3.createV3History(initialDoc);
    const { next, addedId } = insertSectionAt(
      history.present,
      home.id,
      "core.faq",
      firstVariant("core.faq"),
      lastId,
      "after",
    );
    history = v3.commitV3History(history, () => next, null);

    const updatedOrder = history.present.pages.find((p) => p.id === home.id).sections.map((s) => s.id);
    assert.deepEqual(updatedOrder, [...originalOrder, addedId]);
    assert.equal(JSON.stringify(history.present.chrome), chromeSnapshot);

    history = v3.undoV3History(history);
    assert.deepEqual(
      history.present.pages.find((p) => p.id === home.id).sections.map((s) => s.id),
      originalOrder,
    );
  }

  // 4. Insert into empty page (anchorId === null) -> single section, one undo step
  {
    let history = v3.createV3History(initialDoc);
    const { next, addedId } = insertSectionAt(
      history.present,
      "page-empty",
      "core.about",
      firstVariant("core.about"),
      null,
      "after",
    );
    history = v3.commitV3History(history, () => next, null);

    const updatedOrder = history.present.pages.find((p) => p.id === "page-empty").sections.map((s) => s.id);
    assert.deepEqual(updatedOrder, [addedId]);
    assert.equal(JSON.stringify(history.present.chrome), chromeSnapshot);

    history = v3.undoV3History(history);
    assert.deepEqual(
      history.present.pages.find((p) => p.id === "page-empty").sections.map((s) => s.id),
      [],
    );
  }
});

test("canvas action bridge: validates actions and rejects invalid action, page, section, or Pitch state", () => {
  const buildState = { selectable: true, pageId: "page-home", selectedSectionId: "sec-hero" };

  assert.deepEqual(
    bridge.validateCanvasSectionAction(
      { type: "v3-preview:section-action", pageId: "page-home", sectionId: "sec-hero", action: "add-before" },
      buildState,
    ),
    { pageId: "page-home", sectionId: "sec-hero", action: "add-before" },
  );
  assert.deepEqual(
    bridge.validateCanvasSectionAction(
      { type: "v3-preview:section-action", pageId: "page-home", sectionId: "sec-hero", action: "add-after" },
      buildState,
    ),
    { pageId: "page-home", sectionId: "sec-hero", action: "add-after" },
  );

  // Reject Pitch mode (selectable: false)
  assert.equal(
    bridge.validateCanvasSectionAction(
      { type: "v3-preview:section-action", pageId: "page-home", sectionId: "sec-hero", action: "content" },
      { ...buildState, selectable: false },
    ),
    null,
  );

  // Reject unknown/invalid action
  assert.equal(
    bridge.validateCanvasSectionAction(
      { type: "v3-preview:section-action", pageId: "page-home", sectionId: "sec-hero", action: "destroy" },
      buildState,
    ),
    null,
  );

  // Reject mismatched or non-string pageId
  assert.equal(
    bridge.validateCanvasSectionAction(
      { type: "v3-preview:section-action", pageId: "page-other", sectionId: "sec-hero", action: "up" },
      buildState,
    ),
    null,
  );

  // Reject mismatched or unselected sectionId
  assert.equal(
    bridge.validateCanvasSectionAction(
      { type: "v3-preview:section-action", pageId: "page-home", sectionId: "sec-other", action: "up" },
      buildState,
    ),
    null,
  );
  assert.equal(
    bridge.validateCanvasSectionAction(
      { type: "v3-preview:section-action", pageId: "page-home", sectionId: "sec-hero", action: "up" },
      { ...buildState, selectedSectionId: null },
    ),
    null,
  );
});
