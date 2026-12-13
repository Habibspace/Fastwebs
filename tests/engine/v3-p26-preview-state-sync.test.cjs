// Regression tests for P2.6 — Editor Communication Efficiency.
// Covers:
// - All 10 buildPreviewStateMessage diffing & reference-equality cases
// - Receiver handshake ID deduplication (StrictMode replay vs new/reloaded iframe vs legacy)
// - Page resolution & removed active page fallback
// - Height rounding & deduplication
// - Structural protocol invariants in V3PreviewFrame.tsx and V3FrameHost.tsx

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const ROOT = path.resolve(__dirname, "../..");
const OUT = process.env.TEST_OUT;
const req = (p) => require(path.join(OUT, p));

const {
  buildPreviewStateMessage,
  evaluateReadyHandshake,
  resolveIncomingPageId,
  normalizePreviewHeight,
  nextReportedPreviewHeight,
} = req("site/v3/preview/previewStateSync.js");
const { MAISON_BLUEPRINT } = req("site/v3/maisonBlueprint.js");
const { materializeBlueprint } = req("site/v3/blueprint.js");

function makeState(overrides = {}) {
  const doc = overrides.doc ?? materializeBlueprint(MAISON_BLUEPRINT, {
    createdAt: "2026-12-01T00:00:00.000Z",
  });
  return {
    doc,
    pageId: doc.homePageId,
    autoHeight: true,
    selectable: true,
    canvasScale: 0.75,
    selectedSectionId: null,
    selectedFieldKey: null,
    selectedButtonSlotId: null,
    ...overrides,
    doc,
  };
}

test("P2.6 buildPreviewStateMessage: covers all 10 initial, unchanged, view-only, doc-only, and combined cases", () => {
  const docA = materializeBlueprint(MAISON_BLUEPRINT, {
    createdAt: "2026-12-01T00:00:00.000Z",
  });
  const docB = { ...docA };

  // 1. Initial send (previous === null) includes doc
  const s1 = makeState({ doc: docA });
  const m1 = buildPreviewStateMessage(s1, null);
  assert.ok(m1);
  assert.equal(m1.type, "v3-preview:state");
  assert.equal(m1.doc, docA);
  assert.equal(m1.pageId, s1.pageId);

  // 2. Identical current & previous returns null
  const s2 = { ...s1 };
  assert.equal(buildPreviewStateMessage(s2, s1), null);

  // 3. Selection change with same doc omits doc
  const s3 = {
    ...s2,
    selectedSectionId: "sec-hero",
    selectedFieldKey: "headline",
    selectedButtonSlotId: "primary",
  };
  const m3 = buildPreviewStateMessage(s3, s2);
  assert.ok(m3);
  assert.equal("doc" in m3, false);
  assert.equal(m3.selectedSectionId, "sec-hero");
  assert.equal(m3.selectedFieldKey, "headline");
  assert.equal(m3.selectedButtonSlotId, "primary");

  // 4. Page switch with same doc omits doc
  const secondPageId = docA.pages[1]?.id ?? "page-about";
  const s4 = { ...s3, pageId: secondPageId };
  const m4 = buildPreviewStateMessage(s4, s3);
  assert.ok(m4);
  assert.equal("doc" in m4, false);
  assert.equal(m4.pageId, secondPageId);

  // 5. Canvas scale change with same doc omits doc
  const s5 = { ...s4, canvasScale: 0.9 };
  const m5 = buildPreviewStateMessage(s5, s4);
  assert.ok(m5);
  assert.equal("doc" in m5, false);
  assert.equal(m5.canvasScale, 0.9);

  // 6. Selectable (Pitch / Build) switch with same doc omits doc
  const s6 = { ...s5, selectable: false };
  const m6 = buildPreviewStateMessage(s6, s5);
  assert.ok(m6);
  assert.equal("doc" in m6, false);
  assert.equal(m6.selectable, false);

  // 7. autoHeight switch with same doc omits doc
  const s7 = { ...s6, autoHeight: false };
  const m7 = buildPreviewStateMessage(s7, s6);
  assert.ok(m7);
  assert.equal("doc" in m7, false);
  assert.equal(m7.autoHeight, false);

  // 8. Doc reference change with unchanged view fields includes doc
  const s8 = { ...s7, doc: docB };
  const m8 = buildPreviewStateMessage(s8, s7);
  assert.ok(m8);
  assert.equal(m8.doc, docB);
  assert.equal(m8.autoHeight, false);

  // 9. Combined doc + view change includes doc and new view fields
  const docC = { ...docB };
  const s9 = { ...s8, doc: docC, selectable: true, selectedSectionId: null };
  const m9 = buildPreviewStateMessage(s9, s8);
  assert.ok(m9);
  assert.equal(m9.doc, docC);
  assert.equal(m9.selectable, true);
  assert.equal(m9.selectedSectionId, null);

  // 10. Undo/redo fresh doc ref sends doc; identical follow-up sends null; next selection omits doc
  const docUndo = { ...docA };
  const s10a = { ...s9, doc: docUndo };
  const m10a = buildPreviewStateMessage(s10a, s9);
  assert.ok(m10a);
  assert.equal(m10a.doc, docUndo);

  const s10b = { ...s10a };
  assert.equal(buildPreviewStateMessage(s10b, s10a), null);

  const s10c = { ...s10b, selectedSectionId: "sec-footer" };
  const m10c = buildPreviewStateMessage(s10c, s10b);
  assert.ok(m10c);
  assert.equal("doc" in m10c, false);
  assert.equal(m10c.selectedSectionId, "sec-footer");
});

test("P2.6 evaluateReadyHandshake: deduplicates same receiverId and resets on new or legacy ready", () => {
  // Initial handshake
  const first = evaluateReadyHandshake("recv-1", null);
  assert.deepEqual(first, {
    shouldResetSync: true,
    nextReceiverId: "recv-1",
    isDuplicate: false,
  });

  // StrictMode / duplicate ready from same mounted receiver
  const dup = evaluateReadyHandshake("recv-1", first.nextReceiverId);
  assert.deepEqual(dup, {
    shouldResetSync: false,
    nextReceiverId: "recv-1",
    isDuplicate: true,
  });

  // Iframe reload / new mounted receiver
  const next = evaluateReadyHandshake("recv-2", dup.nextReceiverId);
  assert.deepEqual(next, {
    shouldResetSync: true,
    nextReceiverId: "recv-2",
    isDuplicate: false,
  });

  // Legacy ready without receiverId resets sync safely
  assert.deepEqual(evaluateReadyHandshake(undefined, "recv-2"), {
    shouldResetSync: true,
    nextReceiverId: null,
    isDuplicate: false,
  });
  assert.deepEqual(evaluateReadyHandshake("   ", "recv-2"), {
    shouldResetSync: true,
    nextReceiverId: null,
    isDuplicate: false,
  });
});

test("P2.6 resolveIncomingPageId: switches valid pages, ignores missing view pages, and falls back when active page is removed", () => {
  const pages = [{ id: "page-home" }, { id: "page-about" }, { id: "page-contact" }];

  // Valid view-only switch
  assert.equal(
    resolveIncomingPageId({
      incomingPageId: "page-about",
      currentPageId: "page-home",
      pages,
      fallbackHomePageId: "page-home",
      docUpdated: false,
    }),
    "page-about",
  );

  // Unknown page in view-only update is ignored
  assert.equal(
    resolveIncomingPageId({
      incomingPageId: "page-deleted",
      currentPageId: "page-home",
      pages,
      fallbackHomePageId: "page-home",
      docUpdated: false,
    }),
    null,
  );

  // Document update removes currently active page -> falls back to homePageId
  assert.equal(
    resolveIncomingPageId({
      incomingPageId: "page-deleted",
      currentPageId: "page-deleted",
      pages: [{ id: "page-home" }, { id: "page-contact" }],
      fallbackHomePageId: "page-home",
      docUpdated: true,
    }),
    "page-home",
  );

  // Document update with stale incoming pageId preserves still-present currentPageId
  assert.equal(
    resolveIncomingPageId({
      incomingPageId: "page-deleted",
      currentPageId: "page-contact",
      pages,
      fallbackHomePageId: "page-home",
      docUpdated: true,
    }),
    "page-contact",
  );
});

test("P2.6 height normalization and deduplication", () => {
  assert.equal(normalizePreviewHeight(120), 400);
  assert.equal(normalizePreviewHeight(812.1), 813);
  assert.equal(normalizePreviewHeight(Number.NaN), 400);

  assert.equal(nextReportedPreviewHeight(900.2, null), 901);
  assert.equal(nextReportedPreviewHeight(900.9, 901), null);
  assert.equal(nextReportedPreviewHeight(901.1, 901), 902);
  assert.equal(nextReportedPreviewHeight(350, 400), null);
});

test("P2.6 source invariants: V3PreviewFrame and V3FrameHost transport & receiver rules", () => {
  const frameSrc = fs.readFileSync(
    path.join(ROOT, "src/site/editor/v3/V3PreviewFrame.tsx"),
    "utf8",
  );
  const hostSrc = fs.readFileSync(
    path.join(ROOT, "src/site/v3/preview/V3FrameHost.tsx"),
    "utf8",
  );

  assert.equal(frameSrc.includes("onLoad={postState}"), false, "onLoad={postState} must be removed");
  assert.match(frameSrc, /if \(frameRef\.current === node\) return/);
  assert.match(frameSrc, /transportReadyRef/);
  assert.match(frameSrc, /lastReceiverIdRef/);
  assert.match(frameSrc, /buildPreviewStateMessage\(nextState, lastSentRef\.current\)/);

  assert.match(hostSrc, /type: "v3-preview:ready", receiverId/);
  assert.match(hostSrc, /if \(!parsed\.ok\) return;/);
  assert.match(hostSrc, /latestPagesRef\.current = parsed\.doc\.pages;/);
  assert.match(hostSrc, /lastReportedHeightRef\.current = null;/);
  assert.match(hostSrc, /nextReportedPreviewHeight\(measured, lastReportedHeightRef\.current\)/);
  assert.match(hostSrc, /\[autoHeight, doc, pageId, topGutter\]/);
});
