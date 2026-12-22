const test = require("node:test");
const assert = require("node:assert/strict");
const path = require("node:path");

const OUT = process.env.TEST_OUT;
const v3 = {
  ...require(path.join(OUT, "site/v3/index.js")),
  ...require(path.join(OUT, "site/v3/maisonBlueprint.js")),
  ...require(path.join(OUT, "site/v3/demoBlueprint.js")),
};
const {
  resolveInlineText,
  resolveInlineFieldPath,
  applyInlineText,
  parseInlineTextMessage,
} = require(path.join(OUT, "site/v3/preview/inlineText.js"));

test("inline text: updates scalar heading cleanly and leaves original doc and unrelated fields intact", () => {
  const doc = v3.createMaisonWebsiteDocument();
  const pageId = doc.homePageId;
  const hero = doc.pages.find((p) => p.id === pageId).sections[0];
  const originalHeading = hero.data.heading;
  const originalBody = hero.data.body;

  const target = resolveInlineFieldPath(doc, pageId, hero.id, "heading");
  assert.ok(target);
  assert.equal(target.value, originalHeading);
  assert.equal(target.multiline, true);
  assert.equal(target.maxLength, v3.MAX_TEXT_LENGTH_V3);
  assert.equal(target.variant, hero.variant);

  const next = applyInlineText(doc, {
    ...target,
    previous: target.value,
    value: "Architectural residences in limestone and timber",
  });

  assert.notEqual(next, doc);
  const nextHero = next.pages.find((p) => p.id === pageId).sections[0];
  assert.equal(nextHero.data.heading, "Architectural residences in limestone and timber");
  assert.equal(nextHero.data.body, originalBody);
  assert.equal(doc.pages.find((p) => p.id === pageId).sections[0].data.heading, originalHeading);
  assert.equal(v3.parseWebsiteDocumentV3(next).ok, true);
});

test("inline text: preserves newlines for multiline fields and rejects newlines on single-line fields", () => {
  const doc = v3.createV3TemplateCopyDocument(v3.DEMO_STUDIO_BLUEPRINT);
  const pageId = doc.homePageId;
  const home = doc.pages.find((p) => p.id === pageId);
  const hero = home.sections.find((s) => s.type === "core.hero");
  const about = home.sections.find((s) => s.type === "core.about") ?? home.sections[1];

  const multiTarget = resolveInlineFieldPath(doc, pageId, hero.id, "body");
  assert.ok(multiTarget);
  assert.equal(multiTarget.multiline, true);
  assert.equal(multiTarget.maxLength, v3.MAX_MULTILINE_LENGTH_V3);

  const withCrlf = applyInlineText(doc, {
    ...multiTarget,
    previous: multiTarget.value,
    value: "First paragraph line.\r\nSecond paragraph line.",
  });
  assert.equal(
    withCrlf.pages.find((p) => p.id === pageId).sections.find((s) => s.id === hero.id).data.body,
    "First paragraph line.\nSecond paragraph line.",
  );

  // Prose text heading accepts newlines while keeping MAX_TEXT_LENGTH_V3 (2000) limit
  const proseHeadingTarget = resolveInlineFieldPath(doc, pageId, about.id, "heading");
  assert.ok(proseHeadingTarget);
  assert.equal(proseHeadingTarget.multiline, true);
  assert.equal(proseHeadingTarget.maxLength, v3.MAX_TEXT_LENGTH_V3);

  const proseWithNewline = applyInlineText(doc, {
    ...proseHeadingTarget,
    previous: proseHeadingTarget.value,
    value: "Crafted in stone\r\nBuilt for generations",
  });
  assert.equal(
    proseWithNewline.pages.find((p) => p.id === pageId).sections.find((s) => s.id === about.id).data.heading,
    "Crafted in stone\nBuilt for generations",
  );

  // Single-line compact field (eyebrow) still rejects newlines in both applyInlineText and parseInlineTextMessage
  const singleTarget = resolveInlineFieldPath(doc, pageId, about.id, "eyebrow");
  assert.ok(singleTarget);
  assert.equal(singleTarget.multiline, false);

  const rejectedApply = applyInlineText(doc, {
    ...singleTarget,
    previous: singleTarget.value,
    value: "Line one\nLine two",
  });
  assert.equal(rejectedApply, doc);

  const rejectedMsg = parseInlineTextMessage(
    {
      type: "v3-preview:inline-text",
      pageId,
      sectionId: singleTarget.sectionId,
      field: singleTarget.field,
      variant: singleTarget.variant,
      previous: singleTarget.value,
      value: "Line one\r\nLine two",
    },
    { doc, pageId, selectable: true },
  );
  assert.equal(rejectedMsg, null);
});

test("inline text: resolves list items by stable itemId across list reorder", () => {
  const doc = v3.createMaisonWebsiteDocument();
  const pageId = doc.homePageId;
  const services = doc.pages
    .find((p) => p.id === pageId)
    .sections.find((s) => s.id === "sec-maison-disciplines-preview");
  assert.ok(services);

  const targetBeforeMove = resolveInlineFieldPath(doc, pageId, services.id, "items[0].title");
  assert.ok(targetBeforeMove);
  assert.equal(targetBeforeMove.itemId, "svc-maison-arch");
  assert.equal(targetBeforeMove.itemField, "title");

  // Reorder first item down to index 1
  const reordered = v3.moveListItem(doc, pageId, services.id, "items", "svc-maison-arch", 1);
  const reorderedItems = reordered.pages
    .find((p) => p.id === pageId)
    .sections.find((s) => s.id === services.id).data.items;
  assert.equal(reorderedItems[1].id, "svc-maison-arch");

  // Applying with original itemId updates the moved item at index 1 without touching index 0
  const updated = applyInlineText(reordered, {
    ...targetBeforeMove,
    previous: targetBeforeMove.value,
    value: "Coastal Architecture",
  });
  const updatedItems = updated.pages
    .find((p) => p.id === pageId)
    .sections.find((s) => s.id === services.id).data.items;
  assert.equal(updatedItems[0].id, "svc-maison-interiors");
  assert.equal(updatedItems[0].title, "Interior Architecture");
  assert.equal(updatedItems[1].id, "svc-maison-arch");
  assert.equal(updatedItems[1].title, "Coastal Architecture");

  // Resolving via the new DOM path also binds to the same moved itemId
  const targetAfterMove = resolveInlineFieldPath(updated, pageId, services.id, "items[1].title");
  assert.ok(targetAfterMove);
  assert.equal(targetAfterMove.itemId, "svc-maison-arch");
  assert.equal(targetAfterMove.value, "Coastal Architecture");
});

test("inline text: updates global header, footer, and footer quick-link list items", () => {
  let doc = v3.createMaisonWebsiteDocument();
  const pageId = doc.homePageId;
  const headerId = doc.chrome.header.id;
  const footerId = doc.chrome.footer.id;

  const headerTarget = resolveInlineFieldPath(doc, pageId, headerId, "tagline");
  assert.ok(headerTarget);
  doc = applyInlineText(doc, {
    ...headerTarget,
    previous: headerTarget.value,
    value: "Residential Architecture",
  });
  assert.equal(doc.chrome.header.data.tagline, "Residential Architecture");

  const footerTarget = resolveInlineFieldPath(doc, pageId, footerId, "summary");
  assert.ok(footerTarget);
  assert.equal(footerTarget.multiline, true);
  doc = applyInlineText(doc, {
    ...footerTarget,
    previous: footerTarget.value,
    value: "Private residences shaped by daylight.\nSanta Barbara & Lisbon.",
  });
  assert.equal(
    doc.chrome.footer.data.summary,
    "Private residences shaped by daylight.\nSanta Barbara & Lisbon.",
  );

  const quickLinkTarget = resolveInlineFieldPath(doc, pageId, footerId, "quickLinks[0].label");
  assert.ok(quickLinkTarget);
  doc = applyInlineText(doc, {
    ...quickLinkTarget,
    previous: quickLinkTarget.value,
    value: "Overview",
  });
  assert.equal(doc.chrome.footer.data.quickLinks[0].label, "Overview");
  assert.equal(v3.parseWebsiteDocumentV3(doc).ok, true);
});

test("inline text: rejects unknown, non-text, malformed, stale, and out-of-range edits", () => {
  const doc = v3.createMaisonWebsiteDocument();
  const pageId = doc.homePageId;
  const hero = doc.pages.find((p) => p.id === pageId).sections[0];
  const heroHeading = resolveInlineFieldPath(doc, pageId, hero.id, "heading");
  assert.ok(heroHeading);

  // Unknown field, non-text field (media / link), unknown pageId, unknown sectionId
  assert.equal(resolveInlineFieldPath(doc, pageId, hero.id, "nonExistentField"), null);
  assert.equal(resolveInlineFieldPath(doc, pageId, hero.id, "media"), null);
  assert.equal(resolveInlineFieldPath(doc, "missing-page", hero.id, "heading"), null);
  assert.equal(resolveInlineFieldPath(doc, pageId, "missing-section", "heading"), null);
  assert.equal(
    resolveInlineFieldPath(doc, pageId, doc.chrome.header.id, "ctaLink"),
    null,
  );
  assert.equal(
    resolveInlineText(doc, {
      pageId,
      sectionId: hero.id,
      field: "heading",
      itemId: "unexpected",
      itemField: "title",
    }),
    null,
  );

  // Stale previous value rejected
  assert.equal(
    applyInlineText(doc, {
      ...heroHeading,
      previous: "Different stale value",
      value: "Updated heading",
    }),
    doc,
  );

  // Stale variant rejected
  assert.equal(
    applyInlineText(doc, {
      ...heroHeading,
      variant: "split-photo",
      previous: heroHeading.value,
      value: "Updated heading",
    }),
    doc,
  );

  // Exceeding maxLength rejected in both applyInlineText and parseInlineTextMessage
  const tooLong = "x".repeat(heroHeading.maxLength + 1);
  assert.equal(
    applyInlineText(doc, {
      ...heroHeading,
      previous: heroHeading.value,
      value: tooLong,
    }),
    doc,
  );

  const msgBase = {
    type: "v3-preview:inline-text",
    pageId,
    sectionId: hero.id,
    field: "heading",
    variant: hero.variant,
    previous: heroHeading.value,
    value: "New Studio Title",
  };
  assert.ok(parseInlineTextMessage(msgBase, { doc, pageId, selectable: true }));
  assert.equal(parseInlineTextMessage(msgBase, { doc, pageId, selectable: false }), null);
  assert.equal(
    parseInlineTextMessage({ ...msgBase, pageId: "other-page" }, { doc, pageId, selectable: true }),
    null,
  );
  assert.equal(
    parseInlineTextMessage({ ...msgBase, previous: "stale" }, { doc, pageId, selectable: true }),
    null,
  );
  assert.equal(
    parseInlineTextMessage({ ...msgBase, variant: "centered" }, { doc, pageId, selectable: true }),
    null,
  );
  assert.equal(
    parseInlineTextMessage({ ...msgBase, value: tooLong }, { doc, pageId, selectable: true }),
    null,
  );
  assert.equal(
    parseInlineTextMessage({ ...msgBase, value: 42 }, { doc, pageId, selectable: true }),
    null,
  );
});

test("inline text: no-op creates zero history entries and a single edit undoes in one step", () => {
  const doc = v3.createMaisonWebsiteDocument();
  const pageId = doc.homePageId;
  const hero = doc.pages.find((p) => p.id === pageId).sections[0];
  const target = resolveInlineFieldPath(doc, pageId, hero.id, "heading");
  assert.ok(target);

  let history = v3.createV3History(doc);

  // No-op edit returns same document reference and adds 0 history entries
  const noopResult = applyInlineText(doc, {
    ...target,
    previous: target.value,
    value: target.value,
  });
  assert.equal(noopResult, doc);
  history = v3.commitV3History(history, (d) => applyInlineText(d, {
    ...target,
    previous: target.value,
    value: target.value,
  }), null);
  assert.equal(history.past.length, 0);

  // One edit commits exactly 1 history entry and 1 undo restores original doc
  history = v3.commitV3History(
    history,
    (d) =>
      applyInlineText(d, {
        ...target,
        previous: target.value,
        value: "Timeless stone residences",
      }),
    null,
  );
  assert.equal(history.past.length, 1);
  assert.equal(
    history.present.pages.find((p) => p.id === pageId).sections[0].data.heading,
    "Timeless stone residences",
  );

  history = v3.undoV3History(history);
  assert.equal(history.past.length, 0);
  assert.equal(
    history.present.pages.find((p) => p.id === pageId).sections[0].data.heading,
    target.value,
  );

  history = v3.redoV3History(history);
  assert.equal(history.past.length, 1);
  assert.equal(
    history.present.pages.find((p) => p.id === pageId).sections[0].data.heading,
    "Timeless stone residences",
  );
});

test("inline menu category rename updates every dish in the group with one undo", () => {
  const { createStudioDocumentForComponent } = require(path.join(OUT, "site/v3/studio/sampleData.js"));
  const studio = createStudioDocumentForComponent("industry.menu", "categories");
  const { pageId, sectionId } = studio;
  const source = [
    { id: "soup", name: "Soup", category: "Starters", price: "10" },
    { id: "cake", name: "Cake", category: "Desserts", price: "14" },
    { id: "salad", name: "Salad", category: " Starters ", price: "12" },
  ];
  const doc = v3.updateSectionData(studio.doc, pageId, sectionId, "items", source);
  const items = (d) => d.pages.find((page) => page.id === pageId).sections.find((section) => section.id === sectionId).data.items;
  const target = resolveInlineFieldPath(doc, pageId, sectionId, "menuCategory.soup");
  assert.ok(target);
  assert.equal(target.value, "Starters");
  assert.equal(target.multiline, false);
  assert.equal(resolveInlineFieldPath(doc, pageId, sectionId, "menuCategory.missing"), null);
  const msg = {
    type: "v3-preview:inline-text", pageId, sectionId,
    field: target.field, variant: target.variant, previous: target.value, value: " Small plates ",
  };
  const state = { doc, pageId, selectable: true };
  const parsed = parseInlineTextMessage(msg, state);
  assert.ok(parsed);
  assert.equal(parseInlineTextMessage({ ...msg, previous: "Old name" }, state), null);
  assert.equal(parseInlineTextMessage({ ...msg, value: "\n" }, state), null);
  assert.equal(parseInlineTextMessage({ ...msg, value: "  " }, state), null);
  assert.equal(applyInlineText(doc, { ...msg, value: "Desserts" }), doc);
  assert.equal(applyInlineText(doc, { ...msg, value: "Starters" }), doc);
  const history = v3.commitV3History(v3.createV3History(doc), (current) => applyInlineText(current, parsed), null);
  assert.equal(history.past.length, 1);
  const expected = items(doc).map((item) => item.id === "cake" ? item : { ...item, category: "Small plates" });
  assert.deepEqual(items(history.present), expected);
  assert.equal(v3.parseWebsiteDocumentV3(history.present).ok, true);
  assert.deepEqual(items(v3.undoV3History(history).present), items(doc));
  assert.deepEqual(items(v3.redoV3History(v3.undoV3History(history)).present), expected);

  const dish = resolveInlineFieldPath(doc, pageId, sectionId, "items[0].category");
  const moved = applyInlineText(doc, { ...dish, previous: dish.value, value: "Desserts" });
  assert.deepEqual(items(moved).map((item) => item.category), ["Desserts", "Desserts", items(doc)[2].category]);
});
