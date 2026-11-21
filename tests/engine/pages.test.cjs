// Template pages as the website edits them: stored text, validation, editing, reset, salvage, and what a visitor sees.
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
const { salvageSiteDocument } = req("site/salvage.js");

const clone = (v) => JSON.parse(JSON.stringify(v));
const legal = (id = "site_pages_test") => buildDocument("legal", id);

test("a new website has no stored page text: every page starts as the template's copy", () => {
  const d = legal();
  assert.equal(d.pageCopy, undefined);
  const page = D.websitePage(d, "privacy");
  assert.equal(page.title, getSiteTemplate("legal").pages.privacy.title);
  assert.equal(page.reviewNote, getSiteTemplate("legal").pages.privacy.reviewNote);
  assert.equal(D.websitePage(d, "not-a-page"), undefined);
});

test("editing a page stores only that page, and the review note stays the template's", () => {
  let d = legal();
  d = D.setPageField(d, "privacy", "title", "Our privacy promise");
  assert.equal(d.pageCopy.privacy.title, "Our privacy promise");
  assert.equal(d.pageCopy.terms, undefined, "the other page is not stored");
  const shown = D.websitePage(d, "privacy");
  assert.equal(shown.title, "Our privacy promise");
  assert.equal(shown.reviewNote, getSiteTemplate("legal").pages.privacy.reviewNote, "the review note is never replaced");
  assert.equal(D.websitePage(d, "terms").title, "Terms of Use");
  assert.ok(D.parseSiteDocument(clone(d)).ok);
});

test("section headings and text can be edited, and the number of sections is kept", () => {
  let d = legal();
  const count = getSiteTemplate("legal").pages.privacy.sections.length;
  d = D.setPageSection(d, "privacy", 1, "heading", "Keeping things brief");
  d = D.setPageSection(d, "privacy", 1, "body", "Short and plain.");
  assert.equal(d.pageCopy.privacy.sections[1].heading, "Keeping things brief");
  assert.equal(d.pageCopy.privacy.sections[1].body, "Short and plain.");
  assert.equal(d.pageCopy.privacy.sections.length, count);
  assert.equal(D.setPageSection(d, "privacy", 99, "body", "x"), d, "a section that does not exist changes nothing");
});

test("setting a field to the value it already has changes nothing", () => {
  const d = legal();
  const same = D.setPageField(d, "privacy", "title", getSiteTemplate("legal").pages.privacy.title);
  assert.equal(same, d);
});

test("resetting a page returns it to the template's text and removes the stored copy", () => {
  let d = legal();
  d = D.setPageField(d, "privacy", "intro", "Changed");
  d = D.setPageField(d, "terms", "intro", "Changed too");
  d = D.resetPage(d, "privacy");
  assert.equal(D.websitePage(d, "privacy").intro, getSiteTemplate("legal").pages.privacy.intro);
  assert.equal(d.pageCopy.terms.intro, "Changed too", "the other page keeps its text");
  d = D.resetPage(d, "terms");
  assert.equal(d.pageCopy, undefined, "no empty page store is left behind");
  assert.equal(D.resetPage(d, "privacy"), d, "resetting an untouched page changes nothing");
});

test("edited page text survives a save and reload, and a bad page is refused", () => {
  let d = legal();
  d = D.setPageField(d, "privacy", "title", "Saved title");
  assert.deepEqual(clone(D.parseSiteDocument(clone(d)).doc), clone(d));

  const unknownPage = clone(d);
  unknownPage.pageCopy.menu = clone(d.pageCopy.privacy);
  assert.equal(D.parseSiteDocument(unknownPage).ok, false, "a page the template does not declare is refused");

  const notText = clone(d);
  notText.pageCopy.privacy.title = 42;
  assert.equal(D.parseSiteDocument(notText).ok, false);

  const noSections = clone(d);
  noSections.pageCopy.privacy.sections = [];
  assert.equal(D.parseSiteDocument(noSections).ok, false, "a page keeps at least one section");

  const extraField = clone(d);
  extraField.pageCopy.privacy.reviewNote = "Removed";
  assert.equal(D.parseSiteDocument(extraField).ok, false, "the review note cannot be stored in the document");
});

test("the page store is validated against the template's sections limit", () => {
  const d = legal();
  const many = clone(d);
  many.pageCopy = { privacy: { eyebrow: "a", title: "b", lastUpdated: "c", intro: "d", sections: [] } };
  for (let i = 0; i <= D.MAX_PAGE_SECTIONS; i++) many.pageCopy.privacy.sections.push({ heading: "h", body: "b" });
  assert.equal(D.parseSiteDocument(many).ok, false);
});

test("salvage keeps each valid page and drops only the broken one", () => {
  let d = legal("site_pages_salvage");
  d = D.setPageField(d, "privacy", "title", "Kept");
  d = D.setPageField(d, "terms", "title", "Broken soon");
  const raw = clone(d);
  raw.pageCopy.terms.sections = "not a list";
  const out = salvageSiteDocument(JSON.stringify(raw), "site_pages_salvage");
  assert.ok(out.ok);
  assert.equal(out.doc.pageCopy.privacy.title, "Kept");
  assert.equal(out.doc.pageCopy.terms, undefined, "the broken page falls back to the template's copy");
});

test("Smith Dental and Restaurant websites are unaffected: they carry no page text", () => {
  assert.equal(buildDocument("smithdental", "site_s").pageCopy, undefined);
  assert.equal(buildDocument("restaurant", "site_r").pageCopy, undefined);
});
