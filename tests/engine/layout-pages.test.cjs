// Layout pages: a template page built from sections, drawn between the website's own header and footer.
// Run with: npm test (tests/run-engine-tests.mjs picks up every *.test.cjs).

const test = require("node:test");
const assert = require("node:assert/strict");
const path = require("node:path");

const OUT = process.env.TEST_OUT;
const req = (p) => require(path.join(OUT, p));

req("templates/index.js");
const D = req("site/document.js");
const { buildDocument } = req("site/defaults.js");
const { getSiteTemplate } = req("site/template.js");
const { headerLinksFor } = req("site/headerLinks.js");

const clone = (v) => JSON.parse(JSON.stringify(v));

// The legal template is used as a host here. Its own pages are untouched; the layout page is added only to this test
// process, which the test runner gives its own Node process.
const host = getSiteTemplate("legal");
const starter = buildDocument("legal", "site_layout_test");
const body = clone(starter.sections.find((s) => s.type !== "header" && s.type !== "footer"));
body.id = "layout-body";

host.layoutPages = {
  "layout-test": {
    title: "Layout test",
    sections: [body, clone(starter.sections.find((s) => s.type === "footer"))], // a footer in a layout page must be ignored
  },
};
host.headerPages = ["layout-test", undefined, undefined, "not-declared"];

test("a template page is only a layout page when the template declares one", () => {
  const plain = buildDocument("legal", "site_plain");
  assert.equal(D.layoutPage(plain, "privacy"), undefined, "a text page is not a layout page");
  assert.equal(D.layoutPageDocument(plain, "privacy"), undefined);
  assert.equal(D.layoutPageDocument(plain, "missing"), undefined);
});

test("a layout page is the website's header, then the page's own sections, then its footer", () => {
  const doc = buildDocument("legal", "site_layout_a");
  const shown = D.layoutPageDocument(doc, "layout-test");
  const types = shown.sections.map((s) => s.type);
  assert.equal(types[0], "header", "the website's header comes first");
  assert.equal(types[types.length - 1], "footer", "the website's footer comes last");
  assert.deepEqual(shown.sections.filter((s) => s.id === "layout-body").map((s) => s.type), [body.type]);
  assert.equal(shown.sections.filter((s) => s.type === "footer").length, 1, "a footer inside a layout page is ignored");
});

test("the stored website is not changed by drawing a layout page", () => {
  const doc = buildDocument("legal", "site_layout_b");
  const before = JSON.stringify(doc);
  D.layoutPageDocument(doc, "layout-test");
  assert.equal(JSON.stringify(doc), before);
  assert.ok(D.parseSiteDocument(clone(doc)).ok);
});

test("the website's own header and footer are used, not the template's copies", () => {
  const doc = buildDocument("legal", "site_layout_c", { brandName: "Hale Test" });
  const shown = D.layoutPageDocument(doc, "layout-test");
  const header = shown.sections.find((s) => s.type === "header");
  assert.equal(header.props, doc.sections.find((s) => s.type === "header").props);
  assert.deepEqual(
    shown.sections.filter((s) => s.type === "header" || s.type === "footer").map((s) => s.id),
    doc.sections.filter((s) => s.type === "header" || s.type === "footer").map((s) => s.id),
  );
});

test("a text page keeps working next to a layout page", () => {
  const doc = buildDocument("legal", "site_layout_d");
  assert.equal(D.websitePage(doc, "privacy").title, host.pages.privacy.title);
  assert.equal(D.websitePage(doc, "layout-test"), undefined, "a layout page is not a text page");
});

test("header links open a layout page only when the template declares it", () => {
  const doc = buildDocument("legal", "site_layout_e");
  const links = headerLinksFor(doc);
  assert.equal(links[0].page, "layout-test");
  assert.equal(links[0].section, host.headerSectionIds[0], "a page link still carries its section as a fallback");
  assert.equal(links[1].page, undefined, "an undeclared entry stays a section link");
  assert.equal(links[3].page, undefined, "a name the template does not declare is ignored");
});
