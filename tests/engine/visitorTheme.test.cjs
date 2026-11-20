// The visitor's light/dark choice: where it is stored, what wins, and that it never changes the website or its palette.
// Run with: npm test

const test = require("node:test");
const assert = require("node:assert/strict");
const path = require("node:path");

const OUT = process.env.TEST_OUT;
const req = (p) => require(path.join(OUT, p));

req("templates/index.js");
const {
  VISITOR_THEME_PREFIX,
  visitorScope,
  websiteScope,
  visitorThemeKey,
  readVisitorTheme,
  writeVisitorTheme,
  effectiveTheme,
  withVisitorTheme,
} = req("site/visitorTheme.js");
const { buildDocument, TEMPLATE_IDS } = req("site/defaults.js");
const { getThemeClass, getBrandStyle } = req("site/themes.js");
const { getSiteTemplate } = req("site/template.js");
const { conceptKey } = req("site/editor/siteStatus.js");

const clone = (v) => JSON.parse(JSON.stringify(v));

/** A plain in-memory store with the same two methods the browser store has. */
function memoryStore() {
  const map = new Map();
  return {
    getItem: (key) => (map.has(key) ? map.get(key) : null),
    setItem: (key, value) => map.set(key, String(value)),
    dump: () => Object.fromEntries(map),
  };
}

/** A store that refuses every read and write, like a browser with storage disabled. */
const brokenStore = {
  getItem() {
    throw new Error("storage disabled");
  },
  setItem() {
    throw new Error("storage full");
  },
};

// ---- Storage --------------------------------------------------------------------------------------

test("a visitor's choice is saved under its own key and read back for the same website", () => {
  const store = memoryStore();
  const scope = visitorScope("smithdental", "Bright Dental Clinic");
  assert.equal(readVisitorTheme(store, scope), null, "nothing saved yet");
  assert.equal(writeVisitorTheme(store, scope, "dark"), true);
  assert.equal(readVisitorTheme(store, scope), "dark");
  assert.ok(Object.keys(store.dump()).every((k) => k.startsWith(VISITOR_THEME_PREFIX)), "the key is namespaced");
});

test("each website keeps its own choice", () => {
  const store = memoryStore();
  const first = visitorScope("smithdental", "Bright Dental Clinic");
  const second = visitorScope("smithdental", "Marigold Dental");
  const third = visitorScope("restaurant", "Bright Dental Clinic");
  writeVisitorTheme(store, first, "dark");
  writeVisitorTheme(store, second, "light");
  assert.equal(readVisitorTheme(store, first), "dark");
  assert.equal(readVisitorTheme(store, second), "light");
  assert.equal(readVisitorTheme(store, third), null, "same name, other template: a different website");
});

test("a website is the same website whatever the capitalisation of its name", () => {
  assert.equal(visitorScope("smithdental", "Bright Dental Clinic"), visitorScope("smithdental", "  bright   dental clinic "));
  assert.equal(visitorScope("smithdental", "Bright"), conceptKey("smithdental", "Bright"), "matches the dashboard's concept key");
  assert.notEqual(visitorThemeKey("a/b"), visitorThemeKey("a_b"), "odd characters cannot collide with each other");
});

test("only light or dark is ever read back; anything else is ignored", () => {
  const store = memoryStore();
  const scope = visitorScope("smithdental", "X");
  for (const junk of ["", "DARK", "blue", "null", "true"]) {
    store.setItem(visitorThemeKey(scope), junk);
    assert.equal(readVisitorTheme(store, scope), null, `"${junk}" is not a choice`);
  }
});

test("unavailable storage never throws: the page simply has no saved choice", () => {
  const scope = visitorScope("smithdental", "X");
  assert.equal(readVisitorTheme(brokenStore, scope), null);
  assert.equal(writeVisitorTheme(brokenStore, scope, "dark"), false, "the caller learns the choice was not kept");
});

// ---- Precedence -----------------------------------------------------------------------------------

test("the visitor's choice beats the website's own theme, which beats the template default", () => {
  const doc = buildDocument("smithdental", "site_precedence");
  const templateDefault = getSiteTemplate("smithdental").defaultTheme;
  assert.equal(effectiveTheme(doc, null), doc.theme ?? templateDefault, "no choice: the website's theme");

  const explicitDark = { ...doc, theme: "dark" };
  assert.equal(effectiveTheme(explicitDark, null), "dark", "an explicit website theme is used");
  assert.equal(effectiveTheme(explicitDark, "light"), "light", "the visitor's choice wins over it");
  assert.equal(effectiveTheme({ templateId: "restaurant", theme: undefined }, null), getSiteTemplate("restaurant").defaultTheme, "no website theme: the template default");
});

test("a website with no explicit theme falls back to its template default, in every template", () => {
  for (const id of TEMPLATE_IDS) {
    const doc = { templateId: id, theme: undefined };
    assert.equal(effectiveTheme(doc, null), getSiteTemplate(id).defaultTheme, id);
    assert.equal(effectiveTheme(doc, "dark"), "dark", id);
  }
});

// ---- Rendering copy -------------------------------------------------------------------------------

test("showing a visitor mode returns a copy; the website itself is never changed", () => {
  const doc = buildDocument("restaurant", "site_copy");
  const before = clone(doc);
  const shown = withVisitorTheme(doc, "dark");
  assert.notEqual(shown, doc, "a new object for rendering");
  assert.equal(shown.theme, "dark");
  assert.deepEqual(doc, before, "the original document is untouched");
  assert.equal(shown.sections, doc.sections, "sections are shared, not copied, so nothing else can differ");
});

test("without a visitor choice the same document comes back, so visitors who never toggled see no change", () => {
  const doc = buildDocument("smithdental", "site_same");
  assert.equal(withVisitorTheme(doc, null), doc);
  assert.equal(withVisitorTheme(doc, doc.theme ?? getSiteTemplate("smithdental").defaultTheme), doc, "already that mode");
});

// ---- The colour palette is untouched by light and dark ---------------------------------------------

test("switching to dark keeps the chosen colour preset and only changes its scheme", () => {
  const doc = { ...buildDocument("smithdental", "site_preset"), brandTheme: { preset: "harbor-blue" } };
  const light = withVisitorTheme(doc, "light");
  const dark = withVisitorTheme(doc, "dark");

  assert.deepEqual(getBrandStyle(dark), getBrandStyle(doc), "the preset's CSS variables (both halves) are identical");
  assert.deepEqual(getBrandStyle(light), getBrandStyle(doc));
  assert.ok(getThemeClass(dark).includes("theme-dark") && getThemeClass(dark).includes("brand-theme"));
  assert.ok(getThemeClass(light).includes("theme-light") && getThemeClass(light).includes("brand-theme"));
  assert.deepEqual(dark.brandTheme, doc.brandTheme, "the chosen preset is not changed");
});

test("a template palette follows the visitor's mode, so its dark half is used", () => {
  const doc = buildDocument("restaurant", "site_palette");
  const { palette } = getSiteTemplate("restaurant");
  assert.ok(palette, "the restaurant template has its own palette");
  assert.ok(getThemeClass(withVisitorTheme(doc, "dark")).includes(palette.dark));
  assert.ok(getThemeClass(withVisitorTheme(doc, "light")).includes(palette.light));
});

// ---- Website identity -----------------------------------------------------------------------------

test("two websites with the same template and name keep separate preferences", () => {
  const store = memoryStore();
  const first = websiteScope("site_first0000000000000001");
  const second = websiteScope("site_second000000000000002");
  writeVisitorTheme(store, first, "dark");
  assert.equal(readVisitorTheme(store, first), "dark");
  assert.equal(readVisitorTheme(store, second), null, "another website with the same name is not affected");
});

test("a website's scope never collides with a concept scope", () => {
  assert.notEqual(websiteScope("smithdental"), visitorScope("smithdental", "smithdental"));
  assert.notEqual(websiteScope("site_a"), visitorScope("site_a", ""));
});

test("the same saved website gets the same preference wherever it is shown", () => {
  const store = memoryStore();
  writeVisitorTheme(store, websiteScope("site_same00000000000000003"), "light");
  assert.equal(readVisitorTheme(store, websiteScope("site_same00000000000000003")), "light");
});
