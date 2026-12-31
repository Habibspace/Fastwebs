const assert = require("node:assert/strict");
const path = require("node:path");
const test = require("node:test");
const req = p => require(path.join(process.env.TEST_OUT, p));
const { materializeBlueprint } = req("site/v3/blueprint.js");
const { defaultV3Registry } = req("site/v3/starterSchemas.js");
const { AUREL_BLUEPRINT } = req("site/v3/aurelBlueprint.js");
const { FININD_BLUEPRINT } = req("site/v3/finindBlueprint.js");
const { NORTHLINE_BLUEPRINT } = req("site/v3/northlineBlueprint.js");
const { createStudioDocumentForComponent } = req("site/v3/studio/sampleData.js");
const { inspectVariantSwitch, applyInspectedVariantSwitch } = req("site/v3/studio/studioOperations.js");
const { isContextualFieldVisible, isContextualOptionVisible, groupContextualOptions } = req("site/v3/studio/contextualControls.js");
const { setSectionOption, updateListItem, updateChromeHeaderData } = req("site/v3/operations.js");
const { parseWebsiteDocumentV3 } = req("site/v3/validate.js");
const { createV3History, commitV3History, undoV3History, redoV3History } = req("site/v3/editorHistory.js");
const { inspectCrossPageConsistency, inspectDemoReadiness, isExampleContactOrDestination } = req("site/v3/readiness.js");
const { textExceedsBounds, parseContentFitReport } = req("site/v3/preview/contentFit.js");
const { makeSnapshot, openSnapshot } = req("site/snapshot.js");
const first = doc => doc.pages[0].sections[0];

test("A8: depth modes hide only irrelevant controls, retaining settings across toggles and frozen snapshots", async () => {
  const doc = materializeBlueprint(AUREL_BLUEPRINT);
  const original = first(doc);
  assert.equal(original.options.showcaseComposition, true);
  assert.equal(isContextualOptionVisible(original, "framedComposition"), false);
  assert.equal(isContextualOptionVisible(original, "showArrival"), false);
  assert.equal(isContextualOptionVisible(original, "showListingActions"), true);
  assert.equal(isContextualFieldVisible(original, "showcaseTools"), true);
  const dormantFramed = setSectionOption(doc, doc.homePageId, original.id, "framedComposition", true);
  const withoutShowcase = setSectionOption(dormantFramed, doc.homePageId, original.id, "showcaseComposition", false);
  const framed = first(withoutShowcase);
  assert.equal(framed.options.framedComposition, true);
  assert.equal(framed.options.showListingActions, true, "inactive listing setting is not discarded");
  assert.equal(isContextualOptionVisible(framed, "showListingActions"), false);
  assert.equal(isContextualFieldVisible(framed, "showcaseTools"), false);
  assert.equal(isContextualFieldVisible(framed, "metrics"), true);
  assert.equal(isContextualOptionVisible({ ...framed, motion: "fade-up" }, "showArrival"), false);
  const restored = setSectionOption(withoutShowcase, doc.homePageId, original.id, "showcaseComposition", true);
  assert.equal(isContextualFieldVisible(first(restored), "showcaseTools"), true);
  assert.deepEqual(first(restored).data.showcaseTools, original.data.showcaseTools);
  assert.equal(first(restored).options.framedComposition, true);
  const snap = await makeSnapshot(restored, "2026-12-31T00:00:00.000Z");
  assert.equal(snap.ok, true, snap.reason);
  const reopened = await openSnapshot(snap.fragment);
  assert.equal(reopened.ok, true, reopened.reason);
  assert.equal(first(reopened.doc).options.framedComposition, true);
  const variant = defaultV3Registry.getVariant("core.hero", "depth-layer");
  const grouped = groupContextualOptions(variant.options);
  assert.equal(grouped.flatMap(group => group.options).length, variant.options.length);
  assert.equal(new Set(grouped.flatMap(group => group.options.map(option => option.key))).size, variant.options.length);
});

test("Variant review uses actual projection and a retained original copy is one undoable, validated transaction", async () => {
  const { doc, pageId, sectionId } = createStudioDocumentForComponent("core.hero", "depth-layer");
  const preview = inspectVariantSwitch(doc, "body", pageId, sectionId, "immersive");
  assert.ok(preview);
  assert.equal(preview.canKeepCopy, true);
  assert.ok(preview.changed.some(label => /cutout|wordmark/i.test(label)), preview.changed.join(", "));
  assert.equal(first(doc).variant, "depth-layer");
  const initial = createV3History(doc);
  const history = commitV3History(initial, current =>
    applyInspectedVariantSwitch(current, "body", pageId, sectionId, "depth-layer", "immersive", true));
  assert.equal(history.past.length, 1);
  assert.equal(history.present.pages[0].sections.length, 2);
  assert.equal(first(history.present).variant, "immersive");
  const copy = history.present.pages[0].sections[1];
  assert.notEqual(copy.id, sectionId);
  assert.equal(copy.variant, "depth-layer");
  assert.deepEqual(copy.data, first(doc).data);
  assert.equal(parseWebsiteDocumentV3(history.present).ok, true);
  const undone = undoV3History(history);
  assert.deepEqual(undone.present, doc);
  assert.deepEqual(redoV3History(undone).present, history.present);
  // Stale variant confirmations cannot mutate the now-changed section.
  assert.strictEqual(applyInspectedVariantSwitch(history.present, "body", pageId, sectionId, "depth-layer", "immersive", false), history.present);
  const snap = await makeSnapshot(history.present, "2026-12-31T00:00:00.000Z");
  assert.equal(snap.ok, true, snap.reason);
  const reopened = await openSnapshot(snap.fragment);
  assert.equal(reopened.ok, true, reopened.reason);
  assert.equal(reopened.doc.pages[0].sections[1].variant, "depth-layer");
  assert.deepEqual(reopened.doc.pages[0].sections[1].data, copy.data);
});

test("Cross-page checks flag changed product facts, listing names, and stale catalogue counts without mutating records", () => {
  const doc = materializeBlueprint(FININD_BLUEPRINT);
  const home = doc.pages.find(page => page.id === doc.homePageId);
  const featured = home.sections.find(section => section.variant === "product-catalogue");
  const sameRecord = featured.data.items[0].id;
  assert.ok(!inspectCrossPageConsistency(doc).some(issue => issue.label === featured.data.items[0].title && /price/.test(issue.detail)));
  const edited = updateListItem(doc, home.id, featured.id, "items", sameRecord, { price: "$7,250" });
  const issues = inspectCrossPageConsistency(edited);
  assert.ok(issues.some(issue => issue.code === "repeated-record" && /price/.test(issue.detail)), JSON.stringify(issues));
  assert.notEqual(featured.data.items[0].price, "$7,250");
  const changedCount = updateChromeHeaderData(doc, "primaryLabel", "Catalogue (99)");
  assert.ok(inspectCrossPageConsistency(changedCount).some(issue => /contains 14 pieces/.test(issue.detail)));
  const northline = materializeBlueprint(NORTHLINE_BLUEPRINT);
  const homeList = first(northline); // independently materialized document
  assert.ok(homeList);
  const listing = northline.pages[0].sections.find(section => section.variant === "filter-rail");
  const editedListing = updateListItem(northline, northline.homePageId, listing.id, "items", listing.data.items[0].id, { title: "New listing title" });
  assert.ok(inspectCrossPageConsistency(editedListing).some(issue => /title|listing name/.test(issue.detail)));
});

test("Demo readiness distinguishes broken and reserved actions from unverifiable sample claims", () => {
  const doc = materializeBlueprint(NORTHLINE_BLUEPRINT);
  assert.equal(isExampleContactOrDestination("https://reservations.example/marigold-oak"), true);
  assert.equal(isExampleContactOrDestination("hello@example.com"), true);
  assert.equal(isExampleContactOrDestination("+1 (415) 555-0146"), true);
  assert.equal(isExampleContactOrDestination("https://example.com.ar/properties"), false);
  assert.equal(isExampleContactOrDestination("https://real-business-domain.org"), false);
  const broken = structuredClone(doc);
  broken.chrome.navigation[0].target = { type: "page", value: "missing-page" };
  broken.chrome.navigation[1].target = { type: "url", value: "https://reservations.example/test" };
  const issues = inspectDemoReadiness(broken);
  assert.ok(issues.some(issue => issue.severity === "error" && issue.code === "invalid-action"));
  assert.ok(issues.some(issue => issue.severity === "error" && issue.code === "example-action"));
  assert.ok(issues.some(issue => issue.severity === "warning" && ["sample-content", "review-claims"].includes(issue.code)));
});

test("Editor fit report parser rejects wrong page, unknown section and malformed field keys", () => {
  assert.equal(textExceedsBounds({ left: 15, right: 394 }, { left: 0, right: 390 }), true);
  assert.equal(textExceedsBounds({ left: 15, right: 391 }, { left: 0, right: 390 }), false);
  const ids = new Set(["hero"]);
  const msg = { pageId: "home", issues: [{ sectionId: "hero", fieldKey: "items[0].title" }] };
  assert.deepEqual(parseContentFitReport(msg, "home", ids), msg.issues);
  assert.equal(parseContentFitReport(msg, "other", ids), undefined);
  assert.equal(parseContentFitReport(msg, "home", new Set()), undefined);
  assert.equal(parseContentFitReport({ ...msg, issues: [{ sectionId: "hero", fieldKey: "<img>" }] }, "home", ids), undefined);
});

test("post-library readiness validates historical poster footer link lines", () => {
  const { FININD_BLUEPRINT } = req("site/v3/finindBlueprint.js");
  const { materializeBlueprint } = req("site/v3/blueprint.js");
  const { inspectDemoReadiness } = req("site/v3/readiness.js");
  const doc = materializeBlueprint(FININD_BLUEPRINT, { websiteId: "site_stabilization_footer" });
  doc.chrome.footer.data.col1Links = "Sample destination|https://reservations.example/book\nMissing link|";
  const issues = inspectDemoReadiness(doc);
  assert.ok(issues.some(issue => issue.code === "example-action" && issue.label === "Footer: Sample destination"));
  assert.ok(issues.some(issue => issue.code === "missing-action" && issue.label === "Footer: Missing link"));
});

test("post-library readiness detects independently edited room hotspot prices", () => {
  const { inspectCrossPageConsistency } = req("site/v3/readiness.js");
  const doc = materializeBlueprint(FININD_BLUEPRINT, { websiteId: "site_stabilization_room" });
  const full = doc.pages.flatMap(page => page.sections).find(section => section.variant === "product-catalogue" && section.options?.layout === "grid");
  const row = full.data.items.find(item => item.id === "elara-lounge-chair");
  row.price = "$1,234";
  assert.ok(inspectCrossPageConsistency(doc).some(issue => issue.code === "repeated-record" && issue.detail.includes("room annotation") && issue.label === row.title));
});
