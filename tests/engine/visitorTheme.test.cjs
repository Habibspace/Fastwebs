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
} = req("site/visitorTheme.js");
const V3 = req("site/v3/index.js");
const { conceptKey } = req("site/editor/siteStatus.js");
const { listCatalogTemplates } = req("templates/registry.js");

const clone = (v) => JSON.parse(JSON.stringify(v));

function memoryStore() {
  const map = new Map();
  return {
    getItem: (key) => (map.has(key) ? map.get(key) : null),
    setItem: (key, value) => map.set(key, String(value)),
    dump: () => Object.fromEntries(map),
  };
}

const brokenStore = {
  getItem() {
    throw new Error("storage disabled");
  },
  setItem() {
    throw new Error("storage full");
  },
};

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
  assert.equal(
    visitorScope("smithdental", "Bright Dental Clinic"),
    visitorScope("smithdental", "  bright   dental clinic "),
  );
  assert.equal(visitorScope("smithdental", "Bright"), conceptKey("smithdental", "Bright"));
  assert.notEqual(visitorThemeKey("a/b"), visitorThemeKey("a_b"), "odd characters cannot collide");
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
  assert.equal(writeVisitorTheme(brokenStore, scope, "dark"), false);
});

test("the visitor's choice beats the website's own theme for every registered template", () => {
  for (const meta of listCatalogTemplates()) {
    const entry = V3.getV3BlueprintEntry(meta.id);
    const doc = V3.createV3TemplateCopyDocument(entry.blueprint);
    const docTheme = doc.design.theme;
    assert.equal(effectiveTheme(docTheme, null), docTheme);
    assert.equal(effectiveTheme(docTheme, "dark"), "dark");
    assert.equal(effectiveTheme(docTheme, "light"), "light");
  }
});

test("switching to dark keeps the chosen palette / brandTheme intact and resolves dark scheme vars", () => {
  const entry = V3.getV3BlueprintEntry("smithdental");
  const baseDoc = V3.updateDesign(V3.createV3TemplateCopyDocument(entry.blueprint), {
    brandTheme: { preset: "harbor-blue" },
  });
  const before = clone(baseDoc);

  const lightResolved = V3.resolveV3DesignVars({
    ...baseDoc.design,
    theme: effectiveTheme(baseDoc.design.theme, "light"),
  });
  const darkResolved = V3.resolveV3DesignVars({
    ...baseDoc.design,
    theme: effectiveTheme(baseDoc.design.theme, "dark"),
  });

  assert.equal(lightResolved.scheme, "light");
  assert.equal(darkResolved.scheme, "dark");
  assert.notEqual(lightResolved.vars["--v3-bg"], darkResolved.vars["--v3-bg"]);
  assert.deepEqual(baseDoc, before, "original document is untouched");
});

test("two websites with the same template and name keep separate preferences", () => {
  const store = memoryStore();
  const first = websiteScope("site_first0000000000000001");
  const second = websiteScope("site_second000000000000002");
  writeVisitorTheme(store, first, "dark");
  assert.equal(readVisitorTheme(store, first), "dark");
  assert.equal(readVisitorTheme(store, second), null);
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
