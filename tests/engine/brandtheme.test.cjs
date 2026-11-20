// Brand & theme presets: contrast rules, validation outcomes, document operations, strict parsing,
// rendering hooks, and independence from the Smith Dental template. Run with: npm test

const test = require("node:test");
const assert = require("node:assert/strict");
const path = require("node:path");

const OUT = process.env.TEST_OUT;
const req = (p) => require(path.join(OUT, p));

req("templates/index.js");
const BT = req("site/brandtheme.js");
const D = req("site/document.js");
const { buildDocument } = req("site/defaults.js");
const { getThemeClass, getBrandStyle, getActivePreset } = req("site/themes.js");

const clone = (v) => JSON.parse(JSON.stringify(v));
const restaurant = (id = "site_brand_test") => buildDocument("restaurant", id);
const smith = (id = "site_smith_brand_test") => buildDocument("smithdental", id);
const { GLOBAL_THEME_PRESETS, findThemePreset } = req("site/themeCatalogue/index.js");
const presets = () => GLOBAL_THEME_PRESETS;
const preset = (id) => findThemePreset(id);

test("contrast ratio follows WCAG: black on white is 21:1", () => {
  assert.ok(Math.abs(BT.contrastRatio("#000000", "#FFFFFF") - 21) < 0.01);
  assert.ok(Math.abs(BT.contrastRatio("#FFFFFF", "#000000") - 21) < 0.01);
});

test("on-colour picks white or ink, whichever reads better", () => {
  assert.equal(BT.onColour("#14111A"), "#FFFFFF");
  assert.equal(BT.onColour("#C9A45C"), "#14111A");
});

test("the global theme collection: ids are unique, colours are hex, and no theme fails a required pair in either tone", () => {
  const list = presets();
  assert.equal(new Set(list.map((p) => p.id)).size, list.length, "ids are unique");
  assert.ok(list.length >= 25, `a broad catalogue, got ${list.length}`);
  for (const p of list) {
    for (const tone of ["light", "dark"]) {
      for (const value of Object.values(p.tokens[tone])) assert.ok(BT.isHexColour(value), `${p.id} ${tone} ${value}`);
    }
    const result = BT.evaluateBrandColours(p, {});
    assert.notEqual(result.status, "error", `${p.id}: ${result.message}`);
  }
});

test("every theme has a list category (not Base), a specimen, and each category has at least three themes", () => {
  const { THEME_CATEGORIES } = req("site/themeCatalogue/index.js");
  const groups = THEME_CATEGORIES.filter((c) => c !== "Base");
  for (const p of presets()) {
    assert.ok(THEME_CATEGORIES.includes(p.category), `${p.id} category ${p.category}`);
    assert.ok(["sans", "serif"].includes(p.specimen), `${p.id} specimen`);
  }
  for (const c of groups) {
    assert.ok(presets().filter((p) => p.category === c).length >= 3, `${c} has at least three themes`);
  }
  assert.equal(presets().filter((p) => p.category === "Base").length, 2, "the plain light and dark themes");
  for (const id of ["plain-light", "plain-dark"]) {
    const p = preset(id);
    assert.deepEqual(p.tokens.light, p.tokens.dark, `${id} looks the same in both tones, so the site does not flip`);
  }
});

test("a colour that fails a required pair is an error and names the pair", () => {
  const warm = preset("warm-heritage");
  const pale = BT.evaluateBrandColours(warm, { primary: "#F2E8D5" });
  assert.equal(pale.status, "error");
  assert.match(pale.message, /Primary fill on page/);
  assert.match(pale.message, /needs 3:1/);
});

test("accent that is too light for text is accepted with a warning that names the pair", () => {
  const warm = preset("warm-heritage");
  const result = BT.evaluateBrandColours(warm, { accent: "#C08A3E" });
  assert.equal(result.status, "warning");
  assert.match(result.message, /Accent text on page/);
  assert.match(result.message, /needs 4\.5:1/);
});

test("a custom primary must work in both tones, so a mid-dark teal is accepted and a very dark one is not", () => {
  const warm = preset("warm-heritage");
  // Works as text on the light page and as a fill on the dark page.
  assert.equal(BT.evaluateBrandColours(warm, { primary: "#2F7A6E" }).status, "ok");
  // Too dark to show as a fill on the dark page.
  assert.equal(BT.evaluateBrandColours(warm, { primary: "#0E5C7A" }).status, "error");
});

test("choosing a preset clears overrides and leaves content, layout and order untouched", () => {
  const doc = restaurant();
  const before = clone(doc.sections);
  const customised = D.setBrandColour(doc, "warm-heritage", "primary", "#0E5C7A");
  assert.equal(customised.brandTheme.primary, "#0E5C7A");
  const chosen = D.selectBrandPreset(customised, "midnight-luxury");
  assert.deepEqual(chosen.brandTheme, { preset: "midnight-luxury" });
  assert.deepEqual(chosen.sections, before);
  assert.equal(chosen.websiteId, doc.websiteId);
  assert.equal(chosen.templateId, doc.templateId);
});

test("setBrandColour ignores invalid hex and returns the same document when nothing changes", () => {
  const doc = D.selectBrandPreset(restaurant(), "warm-heritage");
  assert.equal(D.setBrandColour(doc, "warm-heritage", "primary", "red"), doc);
  const same = D.setBrandColour(doc, "warm-heritage", "primary", "#A94F2C");
  const again = D.setBrandColour(same, "warm-heritage", "primary", "#A94F2C");
  assert.equal(again, same);
});

test("clearBrandTheme returns the website to the template palette", () => {
  const doc = D.selectBrandPreset(restaurant(), "natural-olive");
  const cleared = D.clearBrandTheme(doc);
  assert.equal("brandTheme" in cleared, false);
  assert.equal(D.clearBrandTheme(cleared), cleared);
});

test("brandTheme parses when valid and is refused when malformed", () => {
  const doc = D.selectBrandPreset(restaurant(), "natural-olive");
  const ok = D.parseSiteDocument(clone(D.setBrandColour(doc, "natural-olive", "accent", "#9A5A2A")));
  assert.equal(ok.ok, true);
  assert.deepEqual(ok.doc.brandTheme, { preset: "natural-olive", accent: "#9A5A2A" });

  const badHex = clone(doc);
  badHex.brandTheme = { preset: "natural-olive", primary: "red" };
  assert.equal(D.parseSiteDocument(badHex).ok, false);

  const extraKey = clone(doc);
  extraKey.brandTheme = { preset: "natural-olive", font: "serif" };
  assert.equal(D.parseSiteDocument(extraKey).ok, false);

  const notObject = clone(doc);
  notObject.brandTheme = "natural-olive";
  assert.equal(D.parseSiteDocument(notObject).ok, false);
});

test("a website with no brandTheme keeps the template palette class, exactly as before", () => {
  const doc = restaurant();
  assert.match(getThemeClass(doc), /palette-ember-light/);
  assert.equal(getBrandStyle(doc), undefined);
  assert.equal(getActivePreset(doc), undefined);
});

test("a chosen preset replaces the palette class with the brand scope and sets its variables", () => {
  const doc = D.selectBrandPreset(restaurant(), "midnight-luxury");
  const cls = getThemeClass(doc);
  assert.match(cls, /brand-theme/);
  assert.doesNotMatch(cls, /palette-ember/);
  const vars = getBrandStyle(doc);
  assert.equal(vars["--brand-light-primary"], preset("midnight-luxury").tokens.light.primary);
  assert.equal(vars["--brand-dark-page"], preset("midnight-luxury").tokens.dark.page);
  assert.equal(vars["--brand-light-on-primary"], "#14111A");
});

test("overrides appear in the variables for both tones", () => {
  const doc = D.setBrandColour(D.selectBrandPreset(restaurant(), "warm-heritage"), "warm-heritage", "primary", "#0E5C7A");
  const vars = getBrandStyle(doc);
  assert.equal(vars["--brand-light-primary"], "#0E5C7A");
  assert.equal(vars["--brand-dark-primary"], "#0E5C7A");
});

test("an unknown preset id falls back to the template palette, so nothing breaks", () => {
  const doc = restaurant();
  doc.brandTheme = { preset: "retired-preset" };
  assert.match(getThemeClass(doc), /palette-ember-light/);
  assert.equal(getBrandStyle(doc), undefined);
});

test("Smith Dental keeps its neutral palette until a global theme is chosen", () => {
  const doc = smith();
  assert.equal(getBrandStyle(doc), undefined);
  assert.doesNotMatch(getThemeClass(doc), /brand-theme/);
});

test("every template uses the same global themes, and each keeps its own layout and content", () => {
  for (const build of [restaurant, smith]) {
    for (const p of presets()) {
      const base = build();
      const chosen = D.selectBrandPreset(base, p.id);
      assert.match(getThemeClass(chosen), /brand-theme/, `${base.templateId} ${p.id}`);
      assert.equal(getBrandStyle(chosen)["--brand-light-primary"], p.tokens.light.primary);
      assert.deepEqual(chosen.sections, base.sections, "sections untouched");
      assert.equal(chosen.templateId, base.templateId);
      assert.equal(chosen.websiteId, base.websiteId);
      assert.equal("brandTheme" in D.clearBrandTheme(chosen), false, "original palette restores");
    }
  }
});

test("a chosen theme survives save and reload", () => {
  const doc = D.setBrandColour(D.selectBrandPreset(smith(), "natural-olive"), "natural-olive", "accent", "#9A5A2A");
  const parsed = D.parseSiteDocument(clone(doc));
  assert.equal(parsed.ok, true);
  assert.deepEqual(parsed.doc.brandTheme, { preset: "natural-olive", accent: "#9A5A2A" });
});
