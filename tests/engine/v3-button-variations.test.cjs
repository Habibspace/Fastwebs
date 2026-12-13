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
  BUTTON_OPEN_TABS,
  BUTTON_VARIATIONS,
  applyButtonAppearance,
  applyVariation,
  buttonSnapshot,
  findMatchingVariation,
  isButtonRemovable,
  parseButtonOpen,
  resetButtonAppearance,
  resolveButtonGroupOrder,
  resolveButtonTarget,
  starterButtonLabel,
  variationSupported,
} = require(path.join(OUT, "site/v3/preview/buttonVariations.js"));

test("buttonVariations: presets match slot capabilities, preserve non-preset properties, and detect active variation", () => {
  const doc = v3.createMaisonWebsiteDocument();
  const pageId = doc.homePageId;
  const hero = doc.pages.find((p) => p.id === pageId).sections.find((s) => s.type === "core.hero");
  assert.ok(hero);

  const primary = resolveButtonTarget(doc, { pageId, sectionId: hero.id, slotId: "primary" });
  assert.ok(primary);

  for (const preset of BUTTON_VARIATIONS) {
    assert.equal(variationSupported(primary.slot, preset), true);
  }

  // Filter out unsupported presets when slot capabilities are narrower
  const restrictedSlot = {
    ...primary.slot,
    supports: ["style", "color", "link"],
  };
  assert.equal(
    variationSupported(restrictedSlot, BUTTON_VARIATIONS.find((p) => p.id === "pill")),
    false,
  );
  assert.equal(
    variationSupported(restrictedSlot, BUTTON_VARIATIONS.find((p) => p.id === "text")),
    true,
  );

  // Applying a preset preserves size, width, icon, and link while dropping incompatible customColor
  const richConfig = {
    style: "solid",
    shape: "square",
    size: "large",
    width: "full",
    color: "custom",
    customColor: "#112233",
    icon: { name: "arrow-right", position: "right" },
    link: { type: "url", value: "https://example.com/book" },
  };
  const pillPreset = BUTTON_VARIATIONS.find((p) => p.id === "pill");
  const appliedPill = applyVariation(richConfig, primary.slot, pillPreset);
  assert.ok(appliedPill);
  assert.equal(appliedPill.style, undefined);
  assert.equal(appliedPill.shape, "pill");
  assert.equal(appliedPill.color, "brand");
  assert.equal(appliedPill.customColor, undefined);
  assert.equal(appliedPill.size, undefined);
  assert.equal(appliedPill.width, "full");
  assert.deepEqual(appliedPill.icon, { name: "arrow-right", position: "right" });
  assert.deepEqual(appliedPill.link, { type: "url", value: "https://example.com/book" });
  assert.equal(findMatchingVariation(appliedPill, primary.slot), "pill");

  // Applying "modern" (rounded shape = DEFAULT_SHAPE) strips shape during normalization yet matches "modern"
  const modernPreset = BUTTON_VARIATIONS.find((p) => p.id === "modern");
  const appliedModern = applyVariation(appliedPill, primary.slot, modernPreset);
  assert.ok(appliedModern);
  assert.equal(appliedModern.shape, undefined);
  assert.equal(findMatchingVariation(appliedModern, primary.slot), "modern");

  // Applying "text" preset drops shape override while keeping link & icon
  const textPreset = BUTTON_VARIATIONS.find((p) => p.id === "text");
  const appliedText = applyVariation(appliedPill, primary.slot, textPreset);
  assert.ok(appliedText);
  assert.equal(appliedText.style, "link");
  assert.equal(appliedText.shape, undefined);
  assert.deepEqual(appliedText.link, { type: "url", value: "https://example.com/book" });
  assert.equal(findMatchingVariation(appliedText, primary.slot), "text");

  // Unsupported preset leaves normalized current config unchanged (solid matches slot default, so it is stripped)
  const unchanged = applyVariation(richConfig, restrictedSlot, pillPreset);
  assert.equal(unchanged?.style, undefined);
  assert.equal(unchanged?.color, "custom");
  assert.deepEqual(unchanged?.link, { type: "url", value: "https://example.com/book" });
});

test("buttonVariations: resetButtonAppearance strips appearance fields and preserves custom link", () => {
  assert.equal(resetButtonAppearance(undefined), null);
  assert.equal(
    resetButtonAppearance({
      style: "outline",
      shape: "pill",
      size: "small",
      color: "custom",
      customColor: "#aa2244",
    }),
    null,
  );
  assert.deepEqual(
    resetButtonAppearance({
      style: "soft",
      shape: "pill",
      size: "large",
      width: "full",
      color: "accent",
      icon: { name: "phone", position: "left" },
      link: { type: "section", value: "sec_contact", pageId: "page_home" },
    }),
    {
      link: { type: "section", value: "sec_contact", pageId: "page_home" },
    },
  );
});

test("buttonVariations: atomic apply validates label, links, stale snapshots, and produces 1 history entry on change", () => {
  const base = v3.createMaisonWebsiteDocument();
  const pageId = base.homePageId;
  const hero = base.pages.find((p) => p.id === pageId).sections.find((s) => s.type === "core.hero");
  assert.ok(hero);

  const address = { pageId, sectionId: hero.id, slotId: "primary" };
  const snap = buttonSnapshot(base, address);
  assert.ok(snap);

  // Rejects empty label for required primary button
  const emptyPrimary = applyButtonAppearance(base, {
    address,
    previousSnapshot: snap,
    label: "   ",
    config: hero.buttons?.primary ?? null,
    allowRemove: true,
  });
  assert.equal(emptyPrimary.ok, false);
  assert.equal(emptyPrimary.doc, base);

  // Rejects newlines
  const newlineRes = applyButtonAppearance(base, {
    address,
    previousSnapshot: snap,
    label: "Book\nNow",
    config: hero.buttons?.primary ?? null,
  });
  assert.equal(newlineRes.ok, false);
  assert.equal(newlineRes.doc, base);

  // Rejects unsafe / missing links
  const unsafeLink = applyButtonAppearance(base, {
    address,
    previousSnapshot: snap,
    label: "Book Consultation",
    config: { link: { type: "url", value: "javascript:alert(1)" } },
  });
  assert.equal(unsafeLink.ok, false);
  assert.equal(unsafeLink.doc, base);

  const missingSectionLink = applyButtonAppearance(base, {
    address,
    previousSnapshot: snap,
    label: "Book Consultation",
    config: { link: { type: "section", value: "does-not-exist", pageId } },
  });
  assert.equal(missingSectionLink.ok, false);
  assert.equal(missingSectionLink.doc, base);

  // Rejects stale snapshot
  const staleRes = applyButtonAppearance(base, {
    address,
    previousSnapshot: "stale-snapshot",
    label: "Book Consultation",
    config: hero.buttons?.primary ?? null,
  });
  assert.equal(staleRes.ok, false);
  assert.equal(staleRes.doc, base);

  // Identical state produces changed: false and exact same doc reference
  const target = resolveButtonTarget(base, address);
  const unchangedRes = applyButtonAppearance(base, {
    address,
    previousSnapshot: snap,
    label: target.label,
    config: target.config,
  });
  assert.equal(unchangedRes.ok, true);
  assert.equal(unchangedRes.changed, false);
  assert.equal(unchangedRes.doc, base);

  // Valid edit updates label + button config + group layout atomically in 1 history entry
  let history = v3.createV3History(base);
  const groupSpec = target.groupSpecs[0];
  assert.ok(groupSpec);

  const edited = applyButtonAppearance(history.present, {
    address,
    previousSnapshot: snap,
    label: "Reserve Visit",
    config: {
      style: "outline",
      shape: "pill",
      size: "large",
      color: "accent",
      icon: { name: "calendar", position: "left" },
      link: { type: "url", value: "https://example.com/reserve" },
    },
    groups: {
      [groupSpec.id]: {
        align: "center",
        direction: "row",
        gap: "roomy",
        order: ["secondary", "primary"],
      },
    },
  });
  assert.equal(edited.ok, true);
  assert.equal(edited.changed, true);
  assert.equal(v3.parseWebsiteDocumentV3(edited.doc).ok, true);

  history = v3.commitV3History(history, () => edited.doc, null);
  assert.equal(history.past.length, 1);

  const updatedHero = history.present.pages.find((p) => p.id === pageId).sections.find((s) => s.id === hero.id);
  assert.equal(updatedHero.data[target.slot.labelKey], "Reserve Visit");
  assert.equal(updatedHero.buttons.primary.style, "outline");
  assert.equal(updatedHero.buttons.primary.shape, "pill");
  assert.equal(updatedHero.buttons.primary.color, "accent");
  assert.deepEqual(updatedHero.buttons.primary.icon, { name: "calendar", position: "left" });
  assert.deepEqual(updatedHero.buttons.primary.link, { type: "url", value: "https://example.com/reserve" });
  assert.equal(updatedHero.buttonGroups[groupSpec.id].align, "center");
  assert.deepEqual(resolveButtonGroupOrder(groupSpec, updatedHero.buttonGroups[groupSpec.id]), [
    "secondary",
    "primary",
  ]);

  // Undo restores all fields together in 1 step; redo reapplies cleanly
  history = v3.undoV3History(history);
  const undoneHero = history.present.pages.find((p) => p.id === pageId).sections.find((s) => s.id === hero.id);
  assert.equal(undoneHero.data[target.slot.labelKey], target.label);

  history = v3.redoV3History(history);
  const redoneHero = history.present.pages.find((p) => p.id === pageId).sections.find((s) => s.id === hero.id);
  assert.equal(redoneHero.data[target.slot.labelKey], "Reserve Visit");
});

test("buttonVariations: optional buttons can be removed while preserving config/link/group order and cleanly restored", () => {
  const base = v3.createV3TemplateCopyDocument(v3.DEMO_STUDIO_BLUEPRINT);
  const pageId = base.homePageId;
  const page = base.pages.find((p) => p.id === pageId);
  const hero = page.sections.find((s) => s.type === "core.hero");
  const header = base.chrome.header;
  assert.ok(hero && header);

  const primaryAddr = { pageId, sectionId: hero.id, slotId: "primary" };
  const secondaryAddr = { pageId, sectionId: hero.id, slotId: "secondary" };
  const headerCtaAddr = { pageId, sectionId: header.id, slotId: "cta" };

  assert.equal(isButtonRemovable(base, primaryAddr), false);
  assert.equal(isButtonRemovable(base, secondaryAddr), true);
  assert.equal(isButtonRemovable(base, headerCtaAddr), true);

  // Header CTA exposes template ctaLink as fallbackLink without mutating stored button config
  const headerTarget = resolveButtonTarget(base, headerCtaAddr);
  assert.ok(headerTarget);
  assert.ok(headerTarget.fallbackLink);

  // Customize secondary button link & group order, then remove optional secondary button
  const customSecondary = applyButtonAppearance(base, {
    address: secondaryAddr,
    label: "Explore Work",
    config: {
      style: "outline",
      shape: "pill",
      link: { type: "url", value: "https://example.com/work" },
    },
    groups: {
      actions: { order: ["secondary", "primary"] },
    },
  });
  assert.equal(customSecondary.ok, true);

  const removed = applyButtonAppearance(customSecondary.doc, {
    address: secondaryAddr,
    previousSnapshot: buttonSnapshot(customSecondary.doc, secondaryAddr),
    label: "",
    config: resolveButtonTarget(customSecondary.doc, secondaryAddr).config,
    allowRemove: true,
  });
  assert.equal(removed.ok, true);
  assert.equal(removed.changed, true);
  assert.equal(v3.parseWebsiteDocumentV3(removed.doc).ok, true);

  const heroAfterRemove = removed.doc.pages.find((p) => p.id === pageId).sections.find((s) => s.id === hero.id);
  assert.equal(heroAfterRemove.data.secondaryCtaLabel, "");
  assert.deepEqual(heroAfterRemove.buttons.secondary.link, { type: "url", value: "https://example.com/work" });
  assert.deepEqual(heroAfterRemove.buttonGroups.actions.order, ["secondary", "primary"]);

  // Restore secondary button via starterButtonLabel
  const starterLabel = starterButtonLabel(removed.doc, secondaryAddr);
  assert.ok(starterLabel.length > 0);
  const restored = applyButtonAppearance(removed.doc, {
    address: secondaryAddr,
    label: starterLabel,
    config: resolveButtonTarget(removed.doc, secondaryAddr).config,
  });
  assert.equal(restored.ok, true);
  const heroAfterRestore = restored.doc.pages.find((p) => p.id === pageId).sections.find((s) => s.id === hero.id);
  assert.equal(heroAfterRestore.data.secondaryCtaLabel, starterLabel);
  assert.deepEqual(heroAfterRestore.buttons.secondary.link, { type: "url", value: "https://example.com/work" });

  // Header chrome button removal & restoration works across chrome
  const removedHeader = applyButtonAppearance(base, {
    address: headerCtaAddr,
    label: "",
    config: headerTarget.config,
    allowRemove: true,
  });
  assert.equal(removedHeader.ok, true);
  assert.equal(removedHeader.doc.chrome.header.data.ctaLabel, "");
});

test("buttonVariations: parseButtonOpen enforces selectable mode, matching pageId, valid slotId and tab", () => {
  const doc = v3.createMaisonWebsiteDocument();
  const pageId = doc.homePageId;
  const hero = doc.pages.find((p) => p.id === pageId).sections.find((s) => s.type === "core.hero");

  for (const tab of BUTTON_OPEN_TABS) {
    const parsed = parseButtonOpen(
      {
        type: "v3-preview:button-open",
        pageId,
        sectionId: hero.id,
        slotId: "primary",
        tab,
      },
      { doc, pageId, selectable: true },
    );
    assert.deepEqual(parsed, {
      address: { pageId, sectionId: hero.id, slotId: "primary" },
      tab,
    });
  }

  // Rejects Pitch mode (selectable: false)
  assert.equal(
    parseButtonOpen(
      {
        type: "v3-preview:button-open",
        pageId,
        sectionId: hero.id,
        slotId: "primary",
        tab: "design",
      },
      { doc, pageId, selectable: false },
    ),
    null,
  );

  // Rejects wrong pageId, unknown slotId, invalid tab
  assert.equal(
    parseButtonOpen(
      {
        type: "v3-preview:button-open",
        pageId: "wrong-page",
        sectionId: hero.id,
        slotId: "primary",
        tab: "design",
      },
      { doc, pageId, selectable: true },
    ),
    null,
  );
  assert.equal(
    parseButtonOpen(
      {
        type: "v3-preview:button-open",
        pageId,
        sectionId: hero.id,
        slotId: "tertiary",
        tab: "design",
      },
      { doc, pageId, selectable: true },
    ),
    null,
  );
  assert.equal(
    parseButtonOpen(
      {
        type: "v3-preview:button-open",
        pageId,
        sectionId: hero.id,
        slotId: "primary",
        tab: "advanced",
      },
      { doc, pageId, selectable: true },
    ),
    null,
  );
});
