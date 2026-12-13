const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const ROOT = path.resolve(__dirname, "../..");
const OUT = process.env.TEST_OUT;
const v3 = {
  ...require(path.join(OUT, "site/v3/index.js")),
  ...require(path.join(OUT, "site/v3/maisonBlueprint.js")),
};
const { makeSnapshot, openSnapshot } = require(path.join(OUT, "site/snapshot.js"));
const {
  getStudioStarterPreset,
  createStudioDocumentForComponent,
} = require(path.join(OUT, "site/v3/studio/sampleData.js"));
const {
  DECORATION_OPTION_KEYS,
  decorationFieldKey,
  parseDecorationFieldKey,
  resolveDecorationTarget,
  parseDecorationActionMessage,
  applyDecorationAction,
} = require(path.join(OUT, "site/v3/preview/decorationControls.js"));
const { canvasUnits, normalizeCanvasScale } = require(path.join(OUT, "site/v3/preview/canvasScale.js"));
const {
  resolveInlineFieldPath,
  applyInlineText,
} = require(path.join(OUT, "site/v3/preview/inlineText.js"));
const {
  globalTextField,
  applyGlobalText,
} = require(path.join(OUT, "site/v3/preview/globalText.js"));

function clone(value) {
  return JSON.parse(JSON.stringify(value));
}

function deepFreeze(value) {
  if (value && typeof value === "object") {
    Object.freeze(value);
    for (const child of Object.values(value)) {
      deepFreeze(child);
    }
  }
  return value;
}

function findContactSection(doc, variantId) {
  for (const page of doc.pages) {
    for (const sec of page.sections) {
      if (sec.type === "core.contact" && (!variantId || sec.variant === variantId)) {
        return { page, section: sec };
      }
    }
  }
  return null;
}

test("e4.5.1 header gutter & deselection: conditional header gutter, chrome visibility, and Escape/canvas deselection", () => {
  const doc = v3.createMaisonWebsiteDocument();
  const visiblePage = doc.pages.find((p) => v3.resolveEffectivePageChrome(doc, p.id).header !== "hidden");
  assert.ok(visiblePage);

  // Scale-aware 50 screen px gutter calculation matches V3FrameHost logic
  assert.equal(canvasUnits(50, normalizeCanvasScale(1)), 50);
  assert.equal(canvasUnits(50, normalizeCanvasScale(0.5)), 100);
  assert.equal(canvasUnits(50, normalizeCanvasScale(2)), 25);

  // Page chrome override hides header cleanly for selection lifecycle
  const withHiddenHeader = v3.setPageChromeOverride(doc, visiblePage.id, { header: "hidden" });
  assert.equal(v3.resolveEffectivePageChrome(withHiddenHeader, visiblePage.id).header, "hidden");
  assert.equal(v3.parseWebsiteDocumentV3(withHiddenHeader).ok, true);

  // Verify V3FrameHost and V3WebsiteEditor maintain guarded gutter + deselection contracts
  const frameHostSrc = fs.readFileSync(path.join(ROOT, "src/site/v3/preview/V3FrameHost.tsx"), "utf8");
  assert.match(frameHostSrc, /const headerSelected = Boolean\(/);
  assert.match(frameHostSrc, /headerVisible && selectedSectionId === doc\.chrome\.header\.id/);
  assert.match(frameHostSrc, /const topGutter = headerSelected \? canvasUnits\(50, canvasScale\) : 0/);
  assert.match(frameHostSrc, /\[autoHeight, doc, pageId, topGutter\]/);
  assert.match(frameHostSrc, /\[data-v3-decoration-toolbar\]/);
  assert.match(frameHostSrc, /e\.key !== "Escape" \|\| e\.defaultPrevented \|\| isEditing/);
  assert.match(frameHostSrc, /type: "v3-preview:select", sectionId: null, fieldKey: null, buttonSlotId: null/);

  const editorSrc = fs.readFileSync(path.join(ROOT, "src/site/editor/v3/V3WebsiteEditor.tsx"), "utf8");
  assert.match(editorSrc, /activeChromeModes\.header === "hidden"/);
  assert.match(editorSrc, /nextChrome\.header === "hidden" \? null : prevSelected/);
  assert.match(editorSrc, /onDecorationAction/);
});

test("e4.5.1 decorationControls: allowlisted showEyebrowRule validation, target resolution, and 1-step history sync", () => {
  assert.deepEqual([...DECORATION_OPTION_KEYS], ["showEyebrowRule"]);
  assert.equal(parseDecorationFieldKey("decoration.showEyebrowRule"), "showEyebrowRule");
  assert.equal(parseDecorationFieldKey(decorationFieldKey("showEyebrowRule")), "showEyebrowRule");
  for (const bad of ["", null, undefined, "eyebrow", "decoration.showItemNumbers", "decoration.__proto__", "decoration.constructor"]) {
    assert.equal(parseDecorationFieldKey(bad), null);
  }

  const doc = v3.createMaisonWebsiteDocument();
  const home = doc.pages.find((p) => p.id === doc.homePageId);
  const services = home.sections.find((s) => s.type === "core.services") ?? home.sections.find((s) => {
    const def = v3.defaultV3Registry.getVariant(s.type, s.variant);
    return def?.options?.some((o) => o.key === "showEyebrowRule");
  });
  assert.ok(services, "expected a section with showEyebrowRule option");

  // Also ensure core.about/manifesto explicitly defines showEyebrowRule
  const manifestoDef = v3.defaultV3Registry.getVariant("core.about", "manifesto");
  assert.ok(manifestoDef?.options?.some((o) => o.key === "showEyebrowRule" && o.defaultValue === true));

  const target = resolveDecorationTarget(doc, {
    pageId: home.id,
    sectionId: services.id,
    fieldKey: "decoration.showEyebrowRule",
  });
  assert.deepEqual(target, {
    pageId: home.id,
    sectionId: services.id,
    role: "body",
    optionKey: "showEyebrowRule",
    label: "Eyebrow line",
    visible: true,
  });

  // Unsupported section/variant returns null
  assert.equal(
    resolveDecorationTarget(doc, {
      pageId: home.id,
      sectionId: doc.chrome.header.id,
      fieldKey: "decoration.showEyebrowRule",
    }),
    null,
  );

  // Visitor mode / mismatched page or section / unknown option or action rejected
  const validCtx = { selectable: true, pageId: home.id, selectedSectionId: services.id };
  assert.equal(
    parseDecorationActionMessage(
      { type: "v3-preview:decoration-action", pageId: home.id, sectionId: services.id, optionKey: "showEyebrowRule", action: "hide" },
      { ...validCtx, selectable: false },
      doc,
    ),
    null,
  );
  assert.equal(
    parseDecorationActionMessage(
      { type: "v3-preview:decoration-action", pageId: "other-page", sectionId: services.id, optionKey: "showEyebrowRule", action: "hide" },
      validCtx,
      doc,
    ),
    null,
  );
  assert.equal(
    parseDecorationActionMessage(
      { type: "v3-preview:decoration-action", pageId: home.id, sectionId: doc.chrome.footer.id, optionKey: "showEyebrowRule", action: "hide" },
      validCtx,
      doc,
    ),
    null,
  );
  for (const badMsg of [
    { type: "v3-preview:decoration-action", pageId: home.id, sectionId: services.id, optionKey: "showItemNumbers", action: "hide" },
    { type: "v3-preview:decoration-action", pageId: home.id, sectionId: services.id, optionKey: "__proto__", action: "hide" },
    { type: "v3-preview:decoration-action", pageId: home.id, sectionId: services.id, optionKey: "showEyebrowRule", action: "delete" },
    { type: "other:type", pageId: home.id, sectionId: services.id, optionKey: "showEyebrowRule", action: "hide" },
  ]) {
    assert.equal(parseDecorationActionMessage(badMsg, validCtx, doc), null);
  }

  const parsedMsg = parseDecorationActionMessage(
    { type: "v3-preview:decoration-action", pageId: home.id, sectionId: services.id, optionKey: "showEyebrowRule", action: "hide" },
    validCtx,
    doc,
  );
  assert.ok(parsedMsg);

  // Single history entry + undo/redo synchronization with Layout option state
  let history = v3.createV3History(doc);
  history = v3.commitV3History(history, (d) => applyDecorationAction(d, parsedMsg));
  assert.equal(history.past.length, 1);

  const afterHide = history.present;
  const hiddenSec = afterHide.pages.find((p) => p.id === home.id).sections.find((s) => s.id === services.id);
  assert.equal(hiddenSec.options?.showEyebrowRule, false);
  assert.equal(
    resolveDecorationTarget(afterHide, { pageId: home.id, sectionId: services.id, fieldKey: "decoration.showEyebrowRule" })?.visible,
    false,
  );
  assert.equal(v3.parseWebsiteDocumentV3(afterHide).ok, true);

  history = v3.undoV3History(history);
  assert.equal(history.past.length, 0);
  assert.equal(history.future.length, 1);
  assert.equal(
    resolveDecorationTarget(history.present, { pageId: home.id, sectionId: services.id, fieldKey: "decoration.showEyebrowRule" })?.visible,
    true,
  );

  history = v3.redoV3History(history);
  assert.equal(
    resolveDecorationTarget(history.present, { pageId: home.id, sectionId: services.id, fieldKey: "decoration.showEyebrowRule" })?.visible,
    false,
  );

  // All 15 body section components mark their eyebrow rules with data-v3-decoration="showEyebrowRule"
  const ruleFiles = [
    "V3About.tsx",
    "V3Articles.tsx",
    "V3Contact.tsx",
    "V3Cta.tsx",
    "V3Faq.tsx",
    "V3Gallery.tsx",
    "V3Hero.tsx",
    "V3HeroCreative.tsx",
    "V3Legal.tsx",
    "V3Menu.tsx",
    "V3Services.tsx",
    "V3ServicesEditorial.tsx",
    "V3Stats.tsx",
    "V3Team.tsx",
    "V3Testimonials.tsx",
  ];
  for (const file of ruleFiles) {
    const src = fs.readFileSync(path.join(ROOT, "src/site/v3/components", file), "utf8");
    assert.match(src, /data-v3-decoration="showEyebrowRule"/, `${file} should tag eyebrow rule with data-v3-decoration`);
    assert.match(src, /showEyebrowRule/, `${file} should gate eyebrow rule on showEyebrowRule`);
  }
});

test("e4.5.1 contactRows migration: materializes studio-directory & editorial-enquiry legacy data without mutating frozen docs or losing explicit []", () => {
  const baseDoc = clone(v3.createMaisonWebsiteDocument());
  const contactFound = findContactSection(baseDoc, "studio-directory");
  assert.ok(contactFound);

  // Build legacy pre-contactRows frozen studio-directory document
  const legacyStudioDoc = clone(baseDoc);
  const sPage = legacyStudioDoc.pages.find((p) => p.id === contactFound.page.id);
  const sSec = sPage.sections.find((s) => s.id === contactFound.section.id);
  delete sSec.data.contactRows;
  sSec.data.addressLabel = "";
  sSec.data.telephoneLabel = "Studio Phone";
  sSec.options = { ...(sSec.options ?? {}), showHours: false };
  deepFreeze(legacyStudioDoc);

  const parsedStudio = v3.parseWebsiteDocumentV3(legacyStudioDoc);
  assert.equal(parsedStudio.ok, true);
  assert.equal(parsedStudio.doc.schemaVersion, 3);
  const migratedSec = parsedStudio.doc.pages.find((p) => p.id === contactFound.page.id).sections.find((s) => s.id === contactFound.section.id);
  assert.deepEqual(
    migratedSec.data.contactRows.map((r) => ({ source: r.source, label: r.label })),
    [
      { source: "address", label: "" }, // explicit empty label preserved
      { source: "phone", label: "Studio Phone" },
      { source: "email", label: undefined }, // omitted label falls back to default "Email"
      // hours skipped because showHours: false
    ],
  );
  assert.equal(v3.resolveContactRow(migratedSec.data.contactRows[0], parsedStudio.doc).label, "");
  assert.equal(v3.resolveContactRow(migratedSec.data.contactRows[2], parsedStudio.doc).label, "Email");

  // Legacy editorial-enquiry order: email, phone, address
  const enquiryDoc = clone(v3.changeVariant(baseDoc, contactFound.page.id, contactFound.section.id, "editorial-enquiry"));
  const eqSec = enquiryDoc.pages.find((p) => p.id === contactFound.page.id).sections.find((s) => s.id === contactFound.section.id);
  delete eqSec.data.contactRows;
  eqSec.options = { ...(eqSec.options ?? {}), showPhone: false };
  deepFreeze(enquiryDoc);

  const parsedEnquiry = v3.parseWebsiteDocumentV3(enquiryDoc);
  assert.equal(parsedEnquiry.ok, true);
  const migratedEq = parsedEnquiry.doc.pages.find((p) => p.id === contactFound.page.id).sections.find((s) => s.id === contactFound.section.id);
  assert.deepEqual(
    migratedEq.data.contactRows.map((r) => r.source),
    ["email", "address"],
  );

  // Explicit empty array [] must NEVER be re-populated on read or parse
  const emptyDoc = clone(parsedStudio.doc);
  emptyDoc.pages.find((p) => p.id === contactFound.page.id).sections.find((s) => s.id === contactFound.section.id).data.contactRows = [];
  const parsedEmpty = v3.parseWebsiteDocumentV3(emptyDoc);
  assert.equal(parsedEmpty.ok, true);
  const emptySec = parsedEmpty.doc.pages.find((p) => p.id === contactFound.page.id).sections.find((s) => s.id === contactFound.section.id);
  assert.deepEqual(emptySec.data.contactRows, []);
  assert.deepEqual(v3.readContactRows(emptySec), []);
});

test("e4.5.1 contactRows schema, presets, inline editing, brand binding & snapshot roundtrip", async () => {
  let doc = v3.createMaisonWebsiteDocument();
  const { page, section } = findContactSection(doc, "studio-directory");

  // Schema minItems: 0, maxItems: 16
  const clearedDoc = v3.updateSectionData(doc, page.id, section.id, "contactRows", []);
  assert.equal(v3.parseWebsiteDocumentV3(clearedDoc).ok, true);
  assert.deepEqual(
    v3.readContactRows(clearedDoc.pages.find((p) => p.id === page.id).sections.find((s) => s.id === section.id)),
    [],
  );

  // Removing a bound row never deletes brand fields
  const originalEmail = doc.brand.email;
  const emailRow = section.data.contactRows.find((r) => r.source === "email");
  assert.ok(emailRow);
  const withoutEmail = v3.removeListItem(doc, page.id, section.id, "contactRows", emailRow.id);
  assert.equal(withoutEmail.brand.email, originalEmail);
  assert.equal(
    withoutEmail.pages.find((p) => p.id === page.id).sections.find((s) => s.id === section.id).data.contactRows.some((r) => r.id === emailRow.id),
    false,
  );

  // Editing doc.brand via applyGlobalText reflects dynamically in resolved contactRows without duplicating rows
  const rowCountBefore = section.data.contactRows.length;
  const afterBrandEdit = applyGlobalText(doc, {
    field: "email",
    previous: doc.brand.email,
    value: "concierge@maison-updated.example",
  });
  const secAfterBrand = afterBrandEdit.pages.find((p) => p.id === page.id).sections.find((s) => s.id === section.id);
  assert.equal(secAfterBrand.data.contactRows.length, rowCountBefore);
  const resolvedEmail = v3.resolveContactRow(emailRow, afterBrandEdit, page.id);
  assert.equal(resolvedEmail.value, "concierge@maison-updated.example");
  assert.deepEqual(resolvedEmail.link, { type: "email", value: "concierge@maison-updated.example" });

  // Social brand keys stay outside globalTextField inline editing
  for (const socialKey of ["brand.linkedin", "brand.instagram", "brand.facebook"]) {
    assert.equal(globalTextField(socialKey), null);
  }

  // Add preset rows: website preset creates custom row with no invented URL
  const websitePreset = v3.buildContactRowPreset("website");
  assert.equal(websitePreset.source, "custom");
  assert.equal(websitePreset.label, "Website");
  assert.equal(websitePreset.value, "");
  assert.equal(websitePreset.link, undefined);

  doc = v3.addListItem(doc, page.id, section.id, "contactRows", websitePreset);
  const withCustom = findContactSection(doc, "studio-directory").section;
  const customIdx = withCustom.data.contactRows.length - 1;
  const customItem = withCustom.data.contactRows[customIdx];

  // Inline text edits work on both contactRows[idx].label (including default fallback) and custom contactRows[idx].value
  const labelTarget = resolveInlineFieldPath(doc, page.id, section.id, "contactRows[0].label");
  assert.ok(labelTarget);
  doc = applyInlineText(doc, { ...labelTarget, previous: labelTarget.value, value: "Visit Studio" });
  const valueTarget = resolveInlineFieldPath(doc, page.id, section.id, `contactRows[${customIdx}].value`);
  assert.ok(valueTarget);
  doc = applyInlineText(doc, { ...valueTarget, previous: valueTarget.value, value: "journal.maison.example" });
  const updatedCustomSec = findContactSection(doc, "studio-directory").section;
  assert.equal(updatedCustomSec.data.contactRows[0].label, "Visit Studio");
  assert.equal(updatedCustomSec.data.contactRows[customIdx].value, "journal.maison.example");

  // Reordering rows preserves IDs and custom values
  doc = v3.moveListItem(doc, page.id, section.id, "contactRows", customItem.id, -1);
  const movedSec = findContactSection(doc, "studio-directory").section;
  assert.equal(movedSec.data.contactRows[customIdx - 1].id, customItem.id);

  // Max 16 allowed, 17 rejected
  let sixteenDoc = v3.updateSectionData(doc, page.id, section.id, "contactRows", []);
  for (let i = 0; i < 16; i++) {
    sixteenDoc = v3.addListItem(sixteenDoc, page.id, section.id, "contactRows", {
      source: "custom",
      label: `Line ${i + 1}`,
      value: `Value ${i + 1}`,
    });
  }
  assert.equal(findContactSection(sixteenDoc, "studio-directory").section.data.contactRows.length, 16);
  assert.equal(v3.parseWebsiteDocumentV3(sixteenDoc).ok, true);
  const seventeenAttempt = v3.addListItem(sixteenDoc, page.id, section.id, "contactRows", {
    source: "custom",
    label: "Overflow",
    value: "Too many",
  });
  assert.equal(seventeenAttempt, sixteenDoc);
  const badDoc17 = clone(sixteenDoc);
  badDoc17.pages.find((p) => p.id === page.id).sections.find((s) => s.id === section.id).data.contactRows.push({
    id: "overflow-17",
    source: "custom",
    label: "Overflow",
    value: "17",
  });
  assert.equal(v3.parseWebsiteDocumentV3(badDoc17).ok, false);

  // Social derivation & unsafe URL rejection
  assert.deepEqual(v3.deriveSocialLinkTarget("instagram", "@alderstudio"), {
    type: "url",
    value: "https://www.instagram.com/alderstudio",
  });
  assert.deepEqual(v3.deriveSocialLinkTarget("linkedin", "company/alder-arch"), {
    type: "url",
    value: "https://www.linkedin.com/company/alder-arch",
  });
  assert.equal(v3.deriveSocialLinkTarget("facebook", "   "), undefined);
  for (const unsafe of ["javascript:alert(1)", "data:text/html,<script>", "vbscript:x", "//evil.test/x", "bad handle with spaces"]) {
    assert.equal(v3.deriveSocialLinkTarget("instagram", unsafe), undefined);
  }

  // Variant swap preserves contactRows across studio-directory <-> editorial-enquiry and re-seeds via multi-office
  const swappedToEnquiry = v3.changeVariant(doc, page.id, section.id, "editorial-enquiry");
  const eqSec = swappedToEnquiry.pages.find((p) => p.id === page.id).sections.find((s) => s.id === section.id);
  assert.ok(eqSec.data.contactRows.some((r) => r.id === customItem.id));

  const swappedToMulti = v3.changeVariant(swappedToEnquiry, page.id, section.id, "multi-office");
  const swappedBack = v3.changeVariant(swappedToMulti, page.id, section.id, "studio-directory");
  const backSec = swappedBack.pages.find((p) => p.id === page.id).sections.find((s) => s.id === section.id);
  assert.ok(Array.isArray(backSec.data.contactRows) && backSec.data.contactRows.length > 0);

  // Adding fresh contact section seeds contactRows immediately and snapshot round-trips identically
  const addedDoc = v3.addSection(doc, doc.homePageId, "core.contact", "editorial-enquiry");
  const addedSec = addedDoc.pages.find((p) => p.id === addedDoc.homePageId).sections.at(-1);
  assert.ok(Array.isArray(addedSec.data.contactRows) && addedSec.data.contactRows.length > 0);
  const made = await makeSnapshot(addedDoc, "2026-12-01T12:00:00.000Z");
  assert.equal(made.ok, true);
  const opened = await openSnapshot(made.fragment);
  assert.equal(opened.ok, true);
  assert.deepEqual(clone(opened.doc), clone(addedDoc));
});

test("e4.5.1 studio presets and inspector integration preserve legacy compatibility and contactRows UX", () => {
  // Studio presets for both contactRows variants validate cleanly
  for (const variantId of ["studio-directory", "editorial-enquiry"]) {
    const variantDef = v3.defaultV3Registry.getVariant("core.contact", variantId);
    assert.ok(variantDef);
    const preset = getStudioStarterPreset("core.contact", variantDef);
    assert.ok(preset, `expected studio preset for core.contact/${variantId}`);
    assert.ok(Array.isArray(preset.data.contactRows));
    const bundle = createStudioDocumentForComponent("core.contact", variantId);
    assert.equal(v3.parseWebsiteDocumentV3(bundle.doc).ok, true);
  }

  const controlsSrc = fs.readFileSync(path.join(ROOT, "src/site/v3/studio/SchemaSectionControls.tsx"), "utf8");
  assert.match(controlsSrc, /ContactRowsEditor/);
  assert.match(controlsSrc, /BoundContactBrandValueInput/);
  assert.match(controlsSrc, /LEGACY_CONTACT_ROW_FIELD_KEYS/);
  assert.match(controlsSrc, /LEGACY_CONTACT_ROW_OPTION_KEYS/);
  assert.match(controlsSrc, /updateV3BrandField/);
});
