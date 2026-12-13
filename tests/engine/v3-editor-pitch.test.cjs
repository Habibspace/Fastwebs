// Fastwebs Milestone 4B: V3 Customer Editor Foundation & Pitch Mode tests.
// Tests pure v3 Pitch binding introspection, brand + bound field mutations,
// undo/redo history coalescing, blueprint non-mutation, invalid binding recovery,
// multi-blueprint reusability (Maison + Alder), and dev-route/v2 isolation.
// Run with: npm test

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const ROOT = path.resolve(__dirname, "../..");
const OUT = process.env.TEST_OUT;
const req = (p) => require(path.join(OUT, p));

const v3 = {
  ...req("site/v3/index.js"),
  ...req("site/v3/maisonBlueprint.js"),
  ...req("site/v3/demoBlueprint.js"),
};

test("v3 Pitch bindings: inspects Maison and Alder dynamically with zero hardcoding", () => {
  const maison = v3.createMaisonWebsiteDocument();
  const maisonFields = v3.inspectV3PitchBindings(maison);

  assert.equal(maisonFields.length, Object.keys(v3.MAISON_BLUEPRINT.pitchBindings).length);
  for (const field of maisonFields) {
    assert.equal(field.status, "bound", `Expected Maison binding "${field.key}" to resolve cleanly`);
    assert.ok(field.label.length > 0);
    assert.ok(field.pageTitle.length > 0);
    assert.ok(field.kind === "text" || field.kind === "multiline");
  }

  const heroBody = maisonFields.find((f) => f.key === "heroBody");
  assert.equal(heroBody.kind, "multiline");
  assert.equal(heroBody.pageId, "page-home");

  const serviceArch = maisonFields.find((f) => f.key === "serviceArchitecture");
  assert.equal(serviceArch.kind, "text");
  assert.equal(serviceArch.value, "Architectural Design");
  assert.ok(serviceArch.itemId);

  // Documents without pitchBindings resolve cleanly to an empty array
  const alder = v3.createDemoStudioDocument();
  const emptyAlderFields = v3.inspectV3PitchBindings(alder);
  assert.equal(emptyAlderFields.length, 0);

  // Non-Maison documents with pitchBindings also resolve and edit seamlessly without template conditionals
  const alderWithBindings = {
    ...alder,
    pitchBindings: {
      alderHeadline: {
        pageId: "page-home",
        sectionId: alder.pages[0].sections[0].id,
        fieldPath: "heading",
        label: "Alder Headline",
      },
      alderFaqQuestion: {
        pageId: "page-about",
        sectionId: "sec-about-faq",
        fieldPath: "items[0].question",
        label: "Lead FAQ Question",
      },
    },
  };
  const alderFields = v3.inspectV3PitchBindings(alderWithBindings);
  assert.equal(alderFields.length, 2);
  assert.ok(alderFields.every((f) => f.status === "bound"));
  const updatedAlder = v3.updateV3PitchBinding(alderWithBindings, "alderHeadline", "Timber & Light Residences");
  assert.equal(updatedAlder.ok, true);
  assert.equal(updatedAlder.doc.pages[0].sections[0].data.heading, "Timber & Light Residences");
});

test("v3 Pitch bindings: invalid or missing bindings degrade gracefully without leaking internals or crashing", () => {
  const base = v3.createMaisonWebsiteDocument();
  const broken = {
    ...base,
    pitchBindings: {
      missingPage: { pageId: "page-ghost", sectionId: "sec-x", fieldPath: "heading", label: "Ghost headline" },
      missingSection: { pageId: "page-home", sectionId: "sec-ghost", fieldPath: "heading", label: "Missing section" },
      badPath: { pageId: "page-home", sectionId: "sec-maison-hero-home", fieldPath: "items..[nope]", label: "Broken path" },
      missingItem: { pageId: "page-home", sectionId: "sec-maison-disciplines-preview", fieldPath: "items[99].title", label: "Missing card" },
      nonTextMedia: { pageId: "page-home", sectionId: "sec-maison-hero-home", fieldPath: "media", label: "Hero image" },
    },
  };

  const inspected = v3.inspectV3PitchBindings(broken);
  assert.equal(inspected.length, 5);
  for (const f of inspected) {
    assert.equal(f.status, "invalid");
    assert.equal(f.value, "");
    assert.ok(f.reason.length > 0);
    assert.equal(f.reason.includes("core."), false);
    assert.equal(f.reason.includes("editorial-mosaic"), false);
  }

  const rejected = v3.updateV3PitchBinding(broken, "missingPage", "Attempted edit");
  assert.equal(rejected.ok, false);
  assert.equal(rejected.doc, broken);
});

test("v3 Pitch mutations: brand + bound field edits stay immutable, validated, and isolated from blueprint", () => {
  const blueprintBefore = JSON.stringify(v3.MAISON_BLUEPRINT);
  const docA = v3.createMaisonWebsiteDocument({ websiteId: "site_maison_a" });
  const docB = v3.createMaisonWebsiteDocument({ websiteId: "site_maison_b" });

  // Edit brand identity on docA
  const brand1 = v3.updateV3BrandField(docA, "name", "Atelier Vesper");
  assert.equal(brand1.ok, true);
  const brand2 = v3.updateV3BrandField(brand1.doc, "phone", "+1 (415) 555-0192");
  assert.equal(brand2.ok, true);
  const brand3 = v3.updateV3BrandField(brand2.doc, "email", "hello@ateliervesper.example");
  assert.equal(brand3.ok, true);
  const brand4 = v3.updateV3BrandField(brand3.doc, "address", "720 Montgomery St\nSan Francisco, CA");
  assert.equal(brand4.ok, true);

  // Edit bound home hero headline, multiline body, list item title, and another page's headline
  const step1 = v3.updateV3PitchBinding(brand4.doc, "headline", "Calm concrete residences overlooking the bay");
  assert.equal(step1.ok, true);
  const step2 = v3.updateV3PitchBinding(step1.doc, "heroBody", "{{name}} designs enduring stone and timber architecture.");
  assert.equal(step2.ok, true);
  const step3 = v3.updateV3PitchBinding(step2.doc, "serviceArchitecture", "Coastal Residential Architecture");
  assert.equal(step3.ok, true);
  const step4 = v3.updateV3PitchBinding(step3.doc, "studioHeadline", "Founded on material clarity in San Francisco");
  assert.equal(step4.ok, true);

  const edited = step4.doc;
  assert.equal(v3.parseWebsiteDocumentV3(edited).ok, true);
  assert.equal(edited.brand.name, "Atelier Vesper");
  assert.equal(edited.brand.phone, "+1 (415) 555-0192");

  const homeFields = v3.inspectV3PitchBindings(edited);
  assert.equal(homeFields.find((f) => f.key === "headline").value, "Calm concrete residences overlooking the bay");
  assert.equal(homeFields.find((f) => f.key === "serviceArchitecture").value, "Coastal Residential Architecture");
  assert.equal(homeFields.find((f) => f.key === "studioHeadline").value, "Founded on material clarity in San Francisco");

  // Reject oversized input without mutating edited doc
  const oversized = v3.updateV3BrandField(edited, "phone", "9".repeat(250));
  assert.equal(oversized.ok, false);
  assert.equal(oversized.doc, edited);

  // Original docA, sibling docB, and static MAISON_BLUEPRINT remain completely untouched
  assert.equal(docA.brand.name, "Maison");
  assert.equal(docB.brand.name, "Maison");
  assert.equal(JSON.stringify(v3.MAISON_BLUEPRINT), blueprintBefore);
});

test("v3 Editor History: coalesces typing, breaks on blur, supports undo/redo, and rejects invalid/no-op commits", () => {
  const initial = v3.createMaisonWebsiteDocument();
  let h = v3.createV3History(initial);
  assert.equal(h.past.length, 0);
  assert.equal(h.future.length, 0);

  // Consecutive typing in the same field coalesces into 1 undo step
  h = v3.commitV3History(
    h,
    (d) => {
      const r = v3.updateV3BrandField(d, "name", "At");
      return r.ok ? r.doc : d;
    },
    "v3brand:name",
  );
  h = v3.commitV3History(
    h,
    (d) => {
      const r = v3.updateV3BrandField(d, "name", "Atelier North");
      return r.ok ? r.doc : d;
    },
    "v3brand:name",
  );
  assert.equal(h.past.length, 1);
  assert.equal(h.present.brand.name, "Atelier North");

  // Blur breaks coalescing so next edit starts a fresh undo step
  h = v3.breakV3Coalescing(h);
  h = v3.commitV3History(
    h,
    (d) => {
      const r = v3.updateV3BrandField(d, "name", "Atelier North LLC");
      return r.ok ? r.doc : d;
    },
    "v3brand:name",
  );
  assert.equal(h.past.length, 2);

  // No-op commit adds nothing
  const beforeNoop = h;
  h = v3.commitV3History(h, (d) => d, "v3brand:name");
  assert.equal(h, beforeNoop);

  // Corrupted document commit is rejected cleanly
  h = v3.commitV3History(h, (d) => ({ ...d, pages: [] }));
  assert.equal(h.past.length, 2);
  assert.equal(v3.parseWebsiteDocumentV3(h.present).ok, true);

  // Undo twice back to Maison, then Redo cleanly
  h = v3.undoV3History(h);
  assert.equal(h.present.brand.name, "Atelier North");
  h = v3.undoV3History(h);
  assert.equal(h.present.brand.name, "Maison");
  assert.equal(h.future.length, 2);

  h = v3.redoV3History(h);
  assert.equal(h.present.brand.name, "Atelier North");
  h = v3.redoV3History(h);
  assert.equal(h.present.brand.name, "Atelier North LLC");
  assert.equal(v3.parseWebsiteDocumentV3(h.present).ok, true);
});

test("Milestone 4B isolation: dev entry route gated by DEV and v3 customer editor keeps clean separation", () => {
  const appSource = fs.readFileSync(path.join(ROOT, "src/App.tsx"), "utf8");
  assert.match(appSource, /ENABLE_DEV_WORKBENCHES\s*&&\s*V3EditorPreviewPage/);
  assert.match(appSource, /\/__v3-editor/);

  // Ensure websiteStorage validates V3 documents strictly and wires lightweight V2->V3 upgrade compatibility
  const storageSource = fs.readFileSync(path.join(ROOT, "src/site/editor/websiteStorage.ts"), "utf8");
  assert.equal(storageSource.includes("parseWebsiteDocumentV3"), true);
  assert.equal(storageSource.includes("convertV2ToV3Document"), true);
  assert.equal(storageSource.includes("isV3Document"), true);

  const pitchSource = fs.readFileSync(path.join(ROOT, "src/site/editor/v3/V3PitchPanel.tsx"), "utf8");
  assert.equal(pitchSource.includes("MAISON"), false);
  assert.equal(pitchSource.includes("sec-maison"), false);
});
