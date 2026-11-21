// Site engine contracts: registry, template definitions, Pitch bindings, validation, URL safety,
// and the rule that generic engine code holds no template-specific copy.
// Run with: npm test

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const OUT = process.env.TEST_OUT;
const req = (p) => require(path.join(OUT, p));

// Registration happens on import, exactly as the app does in main.tsx.
req("templates/index.js");
const { getSiteTemplate, listSiteTemplates } = req("site/template.js");
const registry = req("site/registry.js");
const { parseSiteDocument, addSection, removeSection, setPitch, getPitch, getPitchState, duplicateSection, changeVariant } = req("site/document.js");
const { buildDocument } = req("site/defaults.js");
const { safeImageUrl } = req("site/urls.js");

const SRC = path.join(__dirname, "..", "..", "src");
const walk = (dir) =>
  fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? walk(path.join(dir, e.name)) : [path.join(dir, e.name)],
  );

const TEMPLATE = getSiteTemplate("smithdental");
const doc = () => buildDocument("smithdental", "site_contract");
const section = (d, id) => d.sections.find((s) => s.id === id);

// ---- Registry ------------------------------------------------------------------
test("registry: the smithdental template is registered with its metadata", () => {
  const ids = listSiteTemplates().map((t) => t.meta.id);
  assert.deepEqual(ids.sort(), ["forma", "legal", "restaurant", "smithdental"]);
  assert.equal(TEMPLATE.meta.name, "Smith Dental");
  assert.equal(TEMPLATE.meta.category, "Healthcare");
});

test("registry: an unregistered template fails loudly instead of guessing", () => {
  assert.throws(() => getSiteTemplate("nope"), /not registered/);
});

test("registry: the variant table and the section registry list the same variants", () => {
  for (const type of Object.keys(registry.SECTION_VARIANT_IDS)) {
    const declared = [...registry.SECTION_VARIANT_IDS[type]].sort();
    const actual = registry.SECTION_REGISTRY[type].variants.map((v) => v.id).sort();
    assert.deepEqual(actual, declared, `variants for ${type}`);
  }
});

test("registry: prototype names are never treated as section types", () => {
  for (const name of ["constructor", "__proto__", "toString", "hasOwnProperty"]) {
    assert.equal(registry.isKnownSectionType(name), false, name);
    assert.equal(registry.getVariant(name, "x"), undefined, name);
    assert.equal(registry.isKnownVariant(name, "x"), false, name);
  }
});

// ---- Template definitions --------------------------------------------------------
test("template: the starting document validates and keeps the website id", () => {
  const d = TEMPLATE.createDocument("site_abc");
  const result = parseSiteDocument(d);
  assert.equal(result.ok, true, result.ok ? "" : result.reason);
  assert.equal(result.doc.websiteId, "site_abc");
  assert.equal(result.doc.templateId, "smithdental");
});

test("template: Smith Dental's starting content is unchanged by the refactor", () => {
  const d = doc();
  assert.equal(d.brand.name, "Smith Dental");
  assert.deepEqual(d.sections.map((s) => s.id), [
    "header", "hero", "stats", "services", "about", "team", "testimonials", "cta", "location", "footer",
  ]);
  assert.equal(section(d, "header").props.link1, "Services");
  assert.equal(section(d, "hero").props.heading, "Gentle care for your family");
  assert.equal(section(d, "footer").props.copyright, "© 2026 {{name}}. All rights reserved.");
  assert.equal(TEMPLATE.pages.privacy.sections.length, 5);
});

test("template: every pitch binding points at a section that exists and carries that field", () => {
  const d = doc();
  for (const [field, sectionId] of Object.entries(TEMPLATE.pitchBindings)) {
    const s = section(d, sectionId);
    assert.ok(s, `${field} -> ${sectionId} exists in the starting document`);
    const spec = registry.getVariant(s.type, s.variant).props.find((p) => p.pitch === field);
    assert.ok(spec, `${field} is a pitch prop of ${s.variant}`);
  }
});

test("template: header links point at sections that exist", () => {
  const d = doc();
  assert.equal(TEMPLATE.headerSectionIds.length, 4);
  for (const id of TEMPLATE.headerSectionIds) assert.ok(section(d, id), id);
});

test("template: privacy page carries a review notice", () => {
  assert.match(TEMPLATE.pages.privacy.reviewNote ?? "", /not reviewed/i);
});

test("template: privacy copy uses tokens rather than hard-coded brand names in the intro", () => {
  assert.match(TEMPLATE.pages.privacy.intro, /\{\{name\}\}/);
});

test("engine: generic engine code contains no Smith Dental copy", () => {
  const generic = walk(path.join(SRC, "site")).filter(
    (f) => /\.(ts|tsx)$/.test(f) && !/[\\/](types|defaults)\.ts$/.test(f),
  );
  const forbidden = /Smith|smithdental|Maple Avenue|Dr\. (Sarah|Marcus|Elena)|privacy@|Gentle care|Cleaning|Whitening|Implants|Accepting new patients/i;
  const offenders = generic.filter((f) => forbidden.test(fs.readFileSync(f, "utf8")));
  assert.deepEqual(offenders.map((f) => path.relative(SRC, f)), []);
});

// ---- Pitch Mode bindings -----------------------------------------------------------
test("pitch: values come from the template's bound sections", () => {
  const d = doc();
  assert.equal(getPitch(d, "headline"), "Gentle care for your family");
  assert.equal(getPitch(d, "service1"), "Cleaning");
  assert.equal(getPitch(d, "businessName"), "Smith Dental");
  assert.equal(getPitchState(d, "phone").bound, true);
});

test("pitch: duplicating a section does not move the Pitch binding onto the copy", () => {
  const d = duplicateSection(doc(), "hero");
  const copyId = d.sections[2].id;
  assert.notEqual(copyId, "hero");
  const edited = setPitch(d, "headline", "Edited headline");
  assert.equal(section(edited, "hero").props.heading, "Edited headline");
  assert.equal(section(edited, copyId).props.heading, "Gentle care for your family", "the copy is unchanged");
});

test("pitch: removing a section disables its fields visibly and writes nothing", () => {
  const d = removeSection(doc(), "services");
  const state = getPitchState(d, "service1");
  assert.equal(state.bound, false);
  assert.match(state.reason, /not on the page/);
  assert.equal(setPitch(d, "service1", "Ignored"), d, "no silent change");
  assert.equal(getPitch(d, "service1"), "");
});

test("pitch: re-adding a removed section restores its binding", () => {
  const removed = removeSection(doc(), "services");
  const restored = addSection(removed, "services", "six-cards");
  assert.equal(section(restored, "services") !== undefined, true, "canonical id restored");
  const state = getPitchState(restored, "service1");
  assert.equal(state.bound, true);
  assert.equal(state.value, "Cleaning");
});

test("pitch: adding a second section of a type never steals the bound id", () => {
  const added = addSection(doc(), "services", "split-list");
  const ids = added.sections.filter((s) => s.type === "services").map((s) => s.id);
  assert.equal(ids[0], "services");
  assert.notEqual(ids[1], "services");
  assert.equal(setPitch(added, "service2", "Changed").sections.find((s) => s.id === "services").props.card2Title, "Changed");
});

test("pitch: changing a variant keeps fields bound when the new variant still carries the tag", () => {
  const d = changeVariant(doc(), "hero", "centered");
  const state = getPitchState(d, "headline");
  assert.equal(state.bound, true);
  assert.equal(state.value, "Gentle care for your family");
});

test("pitch: brand fields are always bound", () => {
  const d = removeSection(doc(), "services");
  assert.equal(getPitchState(d, "businessName").bound, true);
  assert.equal(getPitchState(d, "phone").bound, true);
});

// ---- Validation --------------------------------------------------------------------
const base = () => JSON.parse(JSON.stringify(doc()));

test("validation: a valid starting document is accepted", () => {
  assert.equal(parseSiteDocument(base()).ok, true);
});

test("validation: duplicate section ids are rejected with a reason", () => {
  const raw = base();
  raw.sections.push({ ...raw.sections[1] });
  const r = parseSiteDocument(raw);
  assert.equal(r.ok, false);
  assert.match(r.reason, /Duplicate section id/);
});

test("validation: an unknown section type is rejected without throwing", () => {
  for (const type of ["constructor", "nonsense"]) {
    const raw = base();
    raw.sections[1].type = type;
    const r = parseSiteDocument(raw);
    assert.equal(r.ok, false, type);
  }
});

test("validation: an unsupported variant is rejected with a reason", () => {
  const raw = base();
  raw.sections[1].variant = "hologram";
  const r = parseSiteDocument(raw);
  assert.equal(r.ok, false);
  assert.match(r.reason, /Unknown section/);
});

test("validation: missing required sections are rejected", () => {
  const raw = base();
  raw.sections = raw.sections.filter((s) => s.type !== "hero");
  const r = parseSiteDocument(raw);
  assert.equal(r.ok, false);
  assert.match(r.reason, /Missing hero/);
});

test("validation: a newer schema is flagged unsupported, not merely invalid", () => {
  const raw = base();
  raw.schemaVersion = 3;
  const r = parseSiteDocument(raw);
  assert.equal(r.ok, false);
  assert.equal(r.unsupportedVersion, true);
});

test("validation: a non-text prop value is refused, never silently dropped", () => {
  const raw = base();
  raw.sections[1].props.heading = 42;
  const r = parseSiteDocument(raw);
  assert.equal(r.ok, false);
  assert.match(r.reason, /Non-text value for "heading"/);
});

test("validation: fields the format does not define are refused, so a save cannot erase them", () => {
  const cases = {
    "top-level": (d) => (d.extra = "kept?"),
    "brand": (d) => (d.brand.fax = "555"),
    "section": (d) => (d.sections[1].notes = "x"),
    "props shape": (d) => (d.sections[1].props = ["x"]),
    "theme": (d) => (d.theme = "sepia"),
    "theme null": (d) => (d.theme = null),
  };
  for (const [name, mutate] of Object.entries(cases)) {
    const raw = base();
    mutate(raw);
    assert.equal(parseSiteDocument(raw).ok, false, name);
  }
  const absent = base();
  delete absent.theme;
  assert.equal(parseSiteDocument(absent).ok, true, "an absent theme is still valid");
});

test("validation: a lossy saved record is not overwritten by a save", () => {
  const { saveWebsite, loadWebsite, websiteKey } = req("site/editor/websiteStorage.js");
  const id = "site_" + "a".repeat(24);
  const lossy = buildDocument("smithdental", id);
  lossy.extra = "only in the saved record";
  const original = JSON.stringify({ storageVersion: 1, updatedAt: new Date().toISOString(), document: lossy });
  const data = new Map([[websiteKey(id), original]]);
  const store = { getItem: (k) => (data.has(k) ? data.get(k) : null), setItem: (k, v) => data.set(k, v) };
  assert.equal(loadWebsite(store, id).kind, "invalid");
  const result = saveWebsite(store, id, buildDocument("smithdental", id));
  assert.equal(result.ok, false);
  assert.equal(result.reason, "conflict");
  assert.equal(data.get(websiteKey(id)), original, "the original record is untouched");
});

// ---- URL safety ----------------------------------------------------------------------
test("urls: safe image sources pass through", () => {
  assert.equal(safeImageUrl("https://images.example.com/a.jpg"), "https://images.example.com/a.jpg");
  assert.equal(safeImageUrl("/img/team.png"), "/img/team.png");
  assert.equal(safeImageUrl("data:image/png;base64,iVBORw0KGgo="), "data:image/png;base64,iVBORw0KGgo=");
});

test("urls: script, file, protocol-relative and malformed values are rejected", () => {
  for (const bad of ["javascript:alert(1)", "JaVaScRiPt:alert(1)", "file:///etc/passwd", "//evil.example/x.png", "data:text/html,<script>", "not a url", "  "]) {
    assert.equal(safeImageUrl(bad), "", JSON.stringify(bad));
  }
  assert.equal(safeImageUrl(undefined), "");
});
