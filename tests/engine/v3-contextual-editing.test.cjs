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
  contextualAnchor,
  rectsOverlap,
} = require(path.join(OUT, "site/v3/preview/contextualGeometry.js"));
const {
  MEDIA_ACTIONS,
  applyMedia,
  focalFromPoint,
  isMediaRemovable,
  mediaAssetsEqual,
  normalizeMediaAsset,
  parseMediaActionMessage,
  resolveMedia,
  resolveMediaPath,
} = require(path.join(OUT, "site/v3/preview/inlineMedia.js"));
const {
  resolveInlineFieldPath,
} = require(path.join(OUT, "site/v3/preview/inlineText.js"));

test("contextual geometry: anchors above when space fits, flips inside near top edge, and avoids overlapping section toolbar", () => {
  const visible = { top: 0, bottom: 900, left: 0, right: 1440 };

  // Plenty of space above -> places above, right-aligned
  const above = contextualAnchor(
    { left: 200, top: 180, right: 800, bottom: 480, width: 600, height: 300 },
    visible,
    1,
    180,
    36,
    { align: "right", gap: 6, pad: 6 },
  );
  assert.ok(above);
  assert.equal(above.placement, "above");
  assert.equal(above.left, 620);
  assert.equal(above.top, 180 - 36 - 6);

  // Target near top of visible area -> flips inside rather than offscreen
  const nearTop = contextualAnchor(
    { left: 100, top: 12, right: 700, bottom: 320, width: 600, height: 308 },
    visible,
    1,
    26,
    26,
    { align: "right", gap: 4, pad: 4 },
  );
  assert.ok(nearTop);
  assert.equal(nearTop.placement, "inside");
  assert.ok(nearTop.top >= 4);

  // Avoid rect overlaps insideTop -> shifts down below avoidRect
  const avoided = contextualAnchor(
    { left: 100, top: 12, right: 700, bottom: 400, width: 600, height: 388 },
    visible,
    1,
    180,
    36,
    {
      align: "right",
      gap: 6,
      pad: 6,
      avoidRect: { left: 500, top: 12, right: 710, bottom: 56, width: 210, height: 44 },
    },
  );
  assert.ok(avoided);
  assert.equal(
    rectsOverlap(
      { left: avoided.left, top: avoided.top, right: avoided.left + 180, bottom: avoided.top + 36, width: 180, height: 36 },
      { left: 500, top: 12, right: 710, bottom: 56, width: 210, height: 44 },
      4,
    ),
    false,
  );

  // Clamps to visible left edge when element is near left edge
  const clampedLeft = contextualAnchor(
    { left: 10, top: 200, right: 60, bottom: 260, width: 50, height: 60 },
    visible,
    1,
    180,
    36,
    { align: "right", gap: 6, pad: 6 },
  );
  assert.ok(clampedLeft);
  assert.equal(clampedLeft.left, 6);
  assert.equal(clampedLeft.flippedLeft, true);

  // Offscreen target returns null
  assert.equal(
    contextualAnchor(
      { left: 100, top: -300, right: 600, bottom: -10, width: 500, height: 290 },
      visible,
      1,
      26,
      26,
    ),
    null,
  );

  // Inverse scale compensation doubles canvas coordinates at 0.5x scale so screen footprint stays constant
  const scaled = contextualAnchor(
    { left: 200, top: 200, right: 800, bottom: 500, width: 600, height: 300 },
    visible,
    0.5,
    26,
    26,
    { align: "right", gap: 4, pad: 4 },
  );
  assert.ok(scaled);
  assert.equal(scaled.left, 800 - 52);
  assert.equal(scaled.top, 200 - 52 - 8);
});

test("prose metadata: hero and section headings allow prose multiline editing with text length caps, while compact UI labels stay single-line", () => {
  const doc = v3.createMaisonWebsiteDocument();
  const pageId = doc.homePageId;
  const hero = doc.pages.find((p) => p.id === pageId).sections[0];

  const heading = resolveInlineFieldPath(doc, pageId, hero.id, "heading");
  assert.ok(heading);
  assert.equal(heading.multiline, true);
  assert.equal(heading.maxLength, v3.MAX_TEXT_LENGTH_V3);

  const primaryCta = resolveInlineFieldPath(doc, pageId, hero.id, "primaryCtaLabel");
  assert.ok(primaryCta);
  assert.equal(primaryCta.multiline, false);

  const headerTagline = resolveInlineFieldPath(doc, pageId, doc.chrome.header.id, "tagline");
  assert.ok(headerTagline);
  assert.equal(headerTagline.multiline, false);

  // Registry validation rejects non-boolean prose flags
  assert.throws(
    () =>
      v3.createV3Registry([
        {
          type: "core.invalid",
          label: "Invalid",
          tier: "core",
          role: "body",
          variants: [
            {
              id: "default",
              label: "Default",
              fields: [
                { key: "heading", label: "Heading", kind: "text", prose: "yes" },
              ],
            },
          ],
        },
      ]),
    /prose/i,
  );
});

test("inline media: resolves media scalars and list items, validates replace/alt/focalPoint/reset, and preserves single-step undo", () => {
  const doc = v3.createMaisonWebsiteDocument();
  const pageId = doc.homePageId;
  const hero = doc.pages.find((p) => p.id === pageId).sections[0];

  const target = resolveMediaPath(doc, pageId, hero.id, "media");
  assert.ok(target);
  assert.equal(target.required, true);
  assert.equal(target.removable, false);

  // Unknown or non-media field returns null
  assert.equal(resolveMediaPath(doc, pageId, hero.id, "heading"), null);
  assert.equal(resolveMediaPath(doc, pageId, hero.id, "missing"), null);

  // Replace URL + alt creates 1 history entry
  let history = v3.createV3History(doc);
  history = v3.commitV3History(
    history,
    (d) =>
      applyMedia(d, {
        ...target,
        previous: target.value,
        next: {
          url: "https://example.com/limestone-villa.jpg",
          alt: "Limestone villa facade at dusk",
          focalPoint: { x: 0.25, y: 0.75 },
        },
      }),
    null,
  );
  assert.equal(history.past.length, 1);
  const updatedMedia = history.present.pages.find((p) => p.id === pageId).sections[0].data.media;
  assert.equal(updatedMedia.url, "https://example.com/limestone-villa.jpg");
  assert.equal(updatedMedia.alt, "Limestone villa facade at dusk");
  assert.deepEqual(updatedMedia.focalPoint, { x: 0.25, y: 0.75 });

  // Structural equality (trimmed + center default equivalence) is a no-op -> 0 history entries
  history = v3.commitV3History(
    history,
    (d) =>
      applyMedia(d, {
        ...target,
        previous: updatedMedia,
        next: {
          url: "  https://example.com/limestone-villa.jpg  ",
          alt: "Limestone villa facade at dusk ",
          focalPoint: { x: 0.25, y: 0.75 },
        },
      }),
    null,
  );
  assert.equal(history.past.length, 1);

  // Reset center normalizes focalPoint cleanly
  history = v3.commitV3History(
    history,
    (d) =>
      applyMedia(d, {
        ...target,
        previous: updatedMedia,
        next: {
          ...updatedMedia,
          focalPoint: { x: 0.5, y: 0.5 },
        },
      }),
    null,
  );
  assert.equal(history.past.length, 2);
  const resetMedia = history.present.pages.find((p) => p.id === pageId).sections[0].data.media;
  assert.deepEqual(resetMedia, {
    url: "https://example.com/limestone-villa.jpg",
    alt: "Limestone villa facade at dusk",
  });

  // Resetting an already-centered image is a no-op
  assert.equal(
    mediaAssetsEqual(resetMedia, { ...resetMedia, focalPoint: { x: 0.5, y: 0.5 } }),
    true,
  );
  assert.equal(
    applyMedia(history.present, {
      ...target,
      previous: resetMedia,
      next: { ...resetMedia, focalPoint: { x: 0.5, y: 0.5 } },
    }),
    history.present,
  );

  // Undo restores step by step
  history = v3.undoV3History(history);
  assert.deepEqual(
    history.present.pages.find((p) => p.id === pageId).sections[0].data.media.focalPoint,
    { x: 0.25, y: 0.75 },
  );
});

test("inline media: enforces removability allowlist, rejects unsafe URLs, and ignores spoofed iframe flags", () => {
  const base = v3.createV3TemplateCopyDocument(v3.DEMO_STUDIO_BLUEPRINT);
  const pageId = base.homePageId;
  const page = base.pages.find((p) => p.id === pageId);
  const hero = page.sections.find((s) => s.type === "core.hero");

  // Add an optional-image Team section & Gallery section to test allowlist boundaries
  let doc = v3.addSection(base, pageId, "core.team", "cards", {
    starterData: v3.buildStarterDataForVariant("core.team", "cards", v3.defaultV3Registry, base),
  });
  doc = v3.addSection(doc, pageId, "core.contact", "studio-directory", {
    starterData: v3.buildStarterDataForVariant("core.contact", "studio-directory", v3.defaultV3Registry, doc),
  });

  const updatedPage = doc.pages.find((p) => p.id === pageId);
  const team = updatedPage.sections.find((s) => s.type === "core.team");
  const contact = updatedPage.sections.find((s) => s.type === "core.contact");
  assert.ok(team && contact);

  // Required hero image cannot be removed even with allowClear = true
  const heroMedia = resolveMediaPath(doc, pageId, hero.id, "media");
  assert.ok(heroMedia);
  assert.equal(isMediaRemovable(doc, heroMedia), false);
  assert.equal(
    applyMedia(
      doc,
      { ...heroMedia, previous: heroMedia.value, next: { url: "", alt: "" } },
      true,
    ),
    doc,
  );

  // Optional team item portrait & optional contact studio photo ARE removable
  const teamMedia = resolveMediaPath(doc, pageId, team.id, "items[0].image");
  const contactMedia = resolveMediaPath(doc, pageId, contact.id, "media");
  assert.ok(teamMedia && contactMedia);
  assert.equal(teamMedia.removable, true);
  assert.equal(contactMedia.removable, true);

  // Removing team image clears url cleanly while keeping doc valid
  const clearedTeamDoc = applyMedia(
    doc,
    { ...teamMedia, previous: teamMedia.value, next: { url: "", alt: teamMedia.value.alt } },
    true,
  );
  assert.notEqual(clearedTeamDoc, doc);
  assert.equal(v3.parseWebsiteDocumentV3(clearedTeamDoc).ok, true);
  const clearedTeamItem = clearedTeamDoc.pages
    .find((p) => p.id === pageId)
    .sections.find((s) => s.id === team.id).data.items[0];
  assert.equal(clearedTeamItem.image.url, "");

  // Rejects unsafe URLs
  assert.equal(
    applyMedia(doc, {
      ...heroMedia,
      previous: heroMedia.value,
      next: { url: "javascript:alert(1)", alt: "bad" },
    }),
    doc,
  );
  assert.equal(
    applyMedia(doc, {
      ...heroMedia,
      previous: heroMedia.value,
      next: { url: "//evil.example/a.jpg", alt: "bad" },
    }),
    doc,
  );

  // parseMediaActionMessage enforces removability & state checks on parent
  assert.equal(
    parseMediaActionMessage(
      {
        type: "v3-preview:media-action",
        pageId,
        sectionId: hero.id,
        field: "media",
        variant: hero.variant,
        action: "remove",
        removable: true, // spoofed by iframe
      },
      { doc, pageId, selectable: true },
    ),
    null,
  );

  const validRemoveMsg = parseMediaActionMessage(
    {
      type: "v3-preview:media-action",
      pageId,
      sectionId: contact.id,
      field: "media",
      variant: contact.variant,
      action: "remove",
    },
    { doc, pageId, selectable: true },
  );
  assert.ok(validRemoveMsg);
  assert.equal(validRemoveMsg.action, "remove");
  assert.equal(validRemoveMsg.target.removable, true);

  for (const action of MEDIA_ACTIONS) {
    const parsed = parseMediaActionMessage(
      {
        type: "v3-preview:media-action",
        pageId,
        sectionId: contact.id,
        field: "media",
        variant: contact.variant,
        action,
      },
      { doc, pageId, selectable: true },
    );
    assert.ok(parsed);
  }
});

test("inline media: focalFromPoint clamps pointer coordinates and normalizes assets cleanly", () => {
  const rect = { left: 100, top: 50, width: 400, height: 200 };
  assert.deepEqual(focalFromPoint(300, 150, rect), { x: 0.5, y: 0.5 });
  assert.deepEqual(focalFromPoint(0, -10, rect), { x: 0, y: 0 });
  assert.deepEqual(focalFromPoint(900, 500, rect), { x: 1, y: 1 });
  assert.deepEqual(
    normalizeMediaAsset({
      url: " /images/a.jpg ",
      alt: " Arch ",
      focalPoint: { x: 0.5, y: 0.5 },
    }),
    { url: "/images/a.jpg", alt: "Arch" },
  );
  assert.ok(resolveMedia);
});
