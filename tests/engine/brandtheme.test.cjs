// Brand & theme presets: contrast rules, validation outcomes, V3 design updates,
// CSS variable resolution, button-role resolution, and independence across templates. Run with: npm test

const test = require("node:test");
const assert = require("node:assert/strict");
const path = require("node:path");

const OUT = process.env.TEST_OUT;
const req = (p) => require(path.join(OUT, p));

req("templates/index.js");
const BT = req("site/brandtheme.js");
const V3 = req("site/v3/index.js");
const { createRestaurantWebsiteDocument } = req("templates/restaurant/v3Blueprint.js");
const { createSmithDentalWebsiteDocument } = req("templates/smithdental/v3Blueprint.js");
const { GLOBAL_THEME_PRESETS, findThemePreset } = req("site/themeCatalogue/index.js");

const clone = (v) => JSON.parse(JSON.stringify(v));
const restaurant = (id = "site_brand_test") => createRestaurantWebsiteDocument({ websiteId: id });
const smith = (id = "site_smith_brand_test") => createSmithDentalWebsiteDocument({ websiteId: id });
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
  assert.equal(BT.evaluateBrandColours(warm, { primary: "#2F7A6E" }).status, "ok");
  assert.equal(BT.evaluateBrandColours(warm, { primary: "#0E5C7A" }).status, "error");
});

test("choosing a brandTheme preset updates design without altering pages, sections, or identity", () => {
  const doc = restaurant();
  const before = clone(doc.pages);
  const customised = V3.updateDesign(doc, {
    brandTheme: { preset: "warm-heritage", primary: "#0E5C7A" },
  });
  assert.equal(customised.design.brandTheme.primary, "#0E5C7A");
  const chosen = V3.updateDesign(customised, {
    brandTheme: { preset: "midnight-luxury" },
  });
  assert.deepEqual(chosen.design.brandTheme, { preset: "midnight-luxury" });
  assert.deepEqual(chosen.pages, before);
  assert.equal(chosen.websiteId, doc.websiteId);
  assert.equal(chosen.provenance.blueprintId, doc.provenance.blueprintId);
});

test("updateDesign ignores malformed brandTheme colours and returns the same document on no-op", () => {
  const doc = V3.updateDesign(restaurant(), { brandTheme: { preset: "warm-heritage" } });
  assert.equal(
    V3.updateDesign(doc, { brandTheme: { preset: "warm-heritage", primary: "red" } }),
    doc,
  );
  const same = V3.updateDesign(doc, {
    brandTheme: { preset: "warm-heritage", primary: "#A94F2C" },
  });
  const again = V3.updateDesign(same, {
    brandTheme: { preset: "warm-heritage", primary: "#A94F2C" },
  });
  assert.equal(again, same);
});

test("clearing brandTheme returns the website to its V3 palette", () => {
  const doc = V3.updateDesign(restaurant(), { brandTheme: { preset: "natural-olive" } });
  const cleared = V3.updateDesign(doc, { brandTheme: undefined });
  assert.equal("brandTheme" in cleared.design, false);
  assert.equal(V3.updateDesign(cleared, { brandTheme: undefined }), cleared);
});

test("brandTheme parses in strict V3 validation and is refused when malformed", () => {
  const doc = V3.updateDesign(restaurant(), {
    brandTheme: { preset: "natural-olive", accent: "#9A5A2A" },
  });
  const ok = V3.parseWebsiteDocumentV3(clone(doc));
  assert.equal(ok.ok, true);
  assert.deepEqual(ok.doc.design.brandTheme, { preset: "natural-olive", accent: "#9A5A2A" });

  const badHex = clone(doc);
  badHex.design.brandTheme = { preset: "natural-olive", primary: "red" };
  assert.equal(V3.parseWebsiteDocumentV3(badHex).ok, false);

  const extraKey = clone(doc);
  extraKey.design.brandTheme = { preset: "natural-olive", font: "serif" };
  assert.equal(V3.parseWebsiteDocumentV3(extraKey).ok, false);

  const notObject = clone(doc);
  notObject.design.brandTheme = "natural-olive";
  assert.equal(V3.parseWebsiteDocumentV3(notObject).ok, false);
});

test("choosing a preset sets V3 design variables across light and dark tones", () => {
  const doc = V3.updateDesign(restaurant(), { brandTheme: { preset: "midnight-luxury" } });
  const lightVars = V3.resolveV3DesignVars(doc.design).vars;
  const darkVars = V3.resolveV3DesignVars({ ...doc.design, theme: "dark" }).vars;
  assert.equal(lightVars["--v3-primary"], preset("midnight-luxury").tokens.light.primary);
  assert.equal(darkVars["--v3-bg"], preset("midnight-luxury").tokens.dark.page);
  assert.equal(lightVars["--v3-on-primary"], "#14111A");
});

test("brandTheme overrides appear in V3 variables for both tones", () => {
  const doc = V3.updateDesign(restaurant(), {
    brandTheme: { preset: "warm-heritage", primary: "#0E5C7A" },
  });
  const lightVars = V3.resolveV3DesignVars(doc.design).vars;
  const darkVars = V3.resolveV3DesignVars({ ...doc.design, theme: "dark" }).vars;
  assert.equal(lightVars["--v3-primary"], "#0E5C7A");
  assert.equal(darkVars["--v3-primary"], "#0E5C7A");
});

test("every template uses the same global themes while preserving its layout and content", () => {
  for (const build of [restaurant, smith]) {
    for (const p of presets()) {
      const base = build();
      const chosen = V3.updateDesign(base, { brandTheme: { preset: p.id } });
      assert.equal(V3.resolveV3DesignVars(chosen.design).vars["--v3-primary"], p.tokens.light.primary);
      assert.deepEqual(chosen.pages, base.pages, "pages untouched");
      assert.equal(chosen.provenance.blueprintId, base.provenance.blueprintId);
      assert.equal(chosen.websiteId, base.websiteId);
      assert.equal("brandTheme" in V3.updateDesign(chosen, { brandTheme: undefined }).design, false);
    }
  }
});

test("resolveV3PrimaryButtonRole reflects actual primary CTA color across templates and button edits", () => {
  const dental = smith();
  assert.equal(V3.resolveV3PrimaryButtonRole(dental, "page-home"), "primary");

  const rest = restaurant();
  assert.equal(V3.resolveV3PrimaryButtonRole(rest, "page-home"), "primary");

  const heroAccent = V3.setButtonConfig(dental, "page-home", "sd-hero", "primary", { color: "accent" });
  assert.equal(V3.resolveV3PrimaryButtonRole(heroAccent, "page-home"), "accent");

  const heroNeutral = V3.setButtonConfig(dental, "page-home", "sd-hero", "primary", { color: "neutral" });
  assert.equal(V3.resolveV3PrimaryButtonRole(heroNeutral, "page-home"), "neutral");

  const noHeroBtnHeaderAccent = V3.setChromeButtonConfig(
    V3.setButtonConfig(dental, "page-home", "sd-hero", "primary", { style: "outline" }),
    "header",
    "cta",
    { color: "accent" },
  );
  assert.equal(V3.resolveV3PrimaryButtonRole(noHeroBtnHeaderAccent, "page-home"), "accent");
});
