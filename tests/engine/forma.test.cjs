// The Forma template: its starting home page and its five layout pages are valid, link only to pages that exist, and
// use only registered section variants. Run with: npm test (tests/run-engine-tests.mjs picks up every *.test.cjs).

const test = require("node:test");
const assert = require("node:assert/strict");
const path = require("node:path");

const OUT = process.env.TEST_OUT;
const req = (p) => require(path.join(OUT, p));

req("templates/index.js");
const D = req("site/document.js");
const registry = req("site/registry.js");
const { buildDocument } = req("site/defaults.js");
const { getSiteTemplate } = req("site/template.js");
const { headerLinksFor } = req("site/headerLinks.js");

const forma = getSiteTemplate("forma");
const PAGE_NAMES = Object.keys(forma.layoutPages);

test("forma: the starting home page is a valid website", () => {
  const doc = buildDocument("forma", "site_forma_home", { brandName: "Forma Studio" });
  assert.ok(D.parseSiteDocument(JSON.parse(JSON.stringify(doc))).ok);
  assert.deepEqual(
    doc.sections.map((s) => s.type),
    ["header", "hero", "facts", "page", "properties", "intro", "cta", "footer"],
  );
});

test("forma: all six pages are declared: home, and five layout pages", () => {
  assert.deepEqual(PAGE_NAMES.sort(), ["casa-sol", "contact", "journal", "residences", "studio"]);
  assert.deepEqual(forma.headerPages, ["studio", "residences", "journal", "contact"]);
});

test("forma: every layout page uses registered variants, unique ids, and no header or footer", () => {
  for (const name of PAGE_NAMES) {
    const page = forma.layoutPages[name];
    const ids = new Set();
    for (const s of page.sections) {
      assert.ok(!ids.has(s.id), `${name}: section id ${s.id} is unique`);
      ids.add(s.id);
      assert.notEqual(s.type, "header", `${name}: no header inside a page`);
      assert.notEqual(s.type, "footer", `${name}: no footer inside a page`);
      const variant = registry.getVariant(s.type, s.variant);
      assert.ok(variant, `${name}: ${s.type}/${s.variant} is a registered variant`);
      const known = new Set(variant.props.map((p) => p.key));
      for (const key of Object.keys(s.props)) {
        assert.ok(known.has(key), `${name}: ${s.type}/${s.variant} has no prop "${key}"`);
      }
    }
  }
});

test("forma: every header link opens a page that exists", () => {
  const links = headerLinksFor(buildDocument("forma", "site_forma_links"));
  for (const link of links) {
    assert.ok(link.page && PAGE_NAMES.includes(link.page), `header link "${link.label}" opens ${link.page}`);
  }
});

test("forma: every property card links to a page that exists", () => {
  const targets = [];
  const home = buildDocument("forma", "site_forma_cards");
  const collect = (sections) => {
    for (const s of sections) {
      if (s.type !== "properties") continue;
      for (const [key, value] of Object.entries(s.props)) if (key.endsWith("Page") && value) targets.push(value);
    }
  };
  collect(home.sections);
  for (const name of PAGE_NAMES) collect(forma.layoutPages[name].sections);
  assert.ok(targets.length > 0, "the template links property cards to pages");
  for (const t of targets) assert.ok(PAGE_NAMES.includes(t), `property link ${t} is a page`);
});

test("forma: a layout page is drawn between the website's own header and footer", () => {
  const doc = buildDocument("forma", "site_forma_draw", { brandName: "Forma Studio" });
  const shown = D.layoutPageDocument(doc, "casa-sol");
  assert.equal(shown.sections[0].type, "header");
  assert.equal(shown.sections[shown.sections.length - 1].type, "footer");
  assert.equal(shown.sections.length, forma.layoutPages["casa-sol"].sections.length + 2);
});

test("forma: the layout pages are not text pages, and the home page has no text pages", () => {
  const doc = buildDocument("forma", "site_forma_text");
  assert.equal(D.websitePage(doc, "studio"), undefined);
  assert.deepEqual(Object.keys(forma.pages), []);
});
