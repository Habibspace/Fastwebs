// Landing-page personalization and sharing: the business-name override, the stateless preview link, the client
// message and the catalogue helpers. Run with: npm test

const test = require("node:test");
const assert = require("node:assert/strict");
const path = require("node:path");

const OUT = process.env.TEST_OUT;
const req = (p) => require(path.join(OUT, p));

req("templates/index.js");
const { normalizeBrandName, withBrandName, BRAND_NAME_MAX } = req("site/personalize.js");
const { previewPath, previewUrl, viewerPath, isPrivateOrigin, brandSlug } = req("site/share.js");
const { listIndustries, matchIndustry, searchIndustries, filterByIndustry, cardLabels } = req("site/catalogue.js");
const { buildDocument, TEMPLATE_IDS } = req("site/defaults.js");
const { listSiteTemplates } = req("site/template.js");
const { resolveTokens, parseSiteDocument } = req("site/document.js");
const { createWebsite, loadWebsite } = req("site/editor/websiteStorage.js");

const clone = (v) => JSON.parse(JSON.stringify(v));
const memoryStore = () => {
  const data = new Map();
  return { getItem: (k) => (data.has(k) ? data.get(k) : null), setItem: (k, v) => data.set(k, v) };
};
const metas = () => listSiteTemplates().map((t) => t.meta);

// ---- Name cleanup -------------------------------------------------------------------

test("a business name is trimmed, single-spaced and stripped of control characters", () => {
  assert.equal(normalizeBrandName("  Bright   Dental \n Clinic  "), "Bright Dental Clinic");
  assert.equal(normalizeBrandName("Bright\u0000Dental\u0007"), "Bright Dental");
  assert.equal(normalizeBrandName("\t  "), "");
});

test("a name that is not text, or is longer than the limit, is handled without failing", () => {
  assert.equal(normalizeBrandName(null), "");
  assert.equal(normalizeBrandName(undefined), "");
  assert.equal(normalizeBrandName(42), "");
  const long = "x".repeat(BRAND_NAME_MAX + 50);
  assert.equal(normalizeBrandName(long).length, BRAND_NAME_MAX);
  // Cut by characters, never in the middle of one.
  const emoji = "😀".repeat(BRAND_NAME_MAX + 5);
  assert.equal(Array.from(normalizeBrandName(emoji)).length, BRAND_NAME_MAX);
});

// ---- Live personalization -------------------------------------------------------------

test("personalizing changes only the business name, for every registered template", () => {
  for (const id of TEMPLATE_IDS) {
    const base = buildDocument(id, "site_personalize_test");
    const before = clone(base);
    const named = withBrandName(base, "Bright Dental Clinic");
    assert.equal(named.brand.name, "Bright Dental Clinic");
    assert.deepEqual({ ...named, brand: base.brand }, base, `${id}: nothing but the brand differs`);
    assert.equal(named.brand.phone, base.brand.phone);
    assert.equal(named.brand.email, base.brand.email);
    assert.deepEqual(base, before, `${id}: the document it was given is not modified`);
  }
});

test("clearing or leaving the name empty shows the template as designed", () => {
  const base = buildDocument("smithdental", "site_personalize_test");
  assert.equal(withBrandName(base, ""), base);
  assert.equal(withBrandName(base, "   "), base);
  assert.equal(withBrandName(base, undefined), base);
  assert.equal(withBrandName(base, base.brand.name), base);
  const named = withBrandName(base, "Bright Dental Clinic");
  assert.equal(withBrandName(named, "").brand.name, "Bright Dental Clinic", "empty leaves the document as given; callers pass the template's");
  assert.equal(buildDocument("smithdental", "site_personalize_test").brand.name, base.brand.name, "the template itself is untouched");
});

test("the name reaches every {{name}} placeholder through the existing token mechanism", () => {
  for (const id of TEMPLATE_IDS) {
    const named = withBrandName(buildDocument(id, "site_personalize_test"), "Bright Dental Clinic");
    assert.equal(resolveTokens("Inside {{name}}", named.brand), "Inside Bright Dental Clinic");
  }
});

test("a name containing placeholder text is shown as written, not expanded", () => {
  const named = withBrandName(buildDocument("smithdental", "site_personalize_test"), "{{phone}} Clinic");
  assert.equal(resolveTokens("Welcome to {{name}}", named.brand), "Welcome to {{phone}} Clinic");
});

test("a personalized document is still a valid website document", () => {
  const named = withBrandName(buildDocument("restaurant", "site_personalize_test"), "Bright Dental Clinic");
  assert.equal(parseSiteDocument(clone(named)).ok, true);
});

// ---- Customize: the name becomes the new website's initial name --------------------------

test("a website created with a business name starts with it, and persists it", () => {
  for (const id of TEMPLATE_IDS) {
    const store = memoryStore();
    const created = createWebsite(store, id, new Date(), { brandName: "  Bright Dental Clinic " });
    assert.equal(created.ok, true);
    assert.equal(created.doc.brand.name, "Bright Dental Clinic");
    const loaded = loadWebsite(store, created.websiteId);
    assert.equal(loaded.kind, "ok");
    assert.equal(loaded.doc.brand.name, "Bright Dental Clinic");
    const plain = buildDocument(id, created.websiteId);
    assert.deepEqual({ ...loaded.doc, brand: plain.brand }, plain, `${id}: everything else is the template's`);
  }
});

test("a website created without a name is exactly what it was before", () => {
  const store = memoryStore();
  const created = createWebsite(store, "smithdental");
  assert.equal(created.ok, true);
  assert.deepEqual(created.doc, buildDocument("smithdental", created.websiteId));
  const blank = createWebsite(memoryStore(), "smithdental", new Date(), { brandName: "   " });
  assert.equal(blank.doc.brand.name, buildDocument("smithdental", blank.websiteId).brand.name);
});

// ---- The shareable link ----------------------------------------------------------------------

test("a preview link carries the template and the name, and nothing that needs an account or storage", () => {
  assert.equal(previewPath("smithdental"), "/concept/preview/smithdental");
  assert.equal(previewPath("smithdental", "Bright Dental Clinic"), "/bright-dental-clinic/preview/smithdental?name=Bright%20Dental%20Clinic");
  assert.equal(previewPath("smithdental", "  "), "/concept/preview/smithdental");
  assert.equal(previewPath("smithdental", "A & B", "privacy"), "/a-b/preview/smithdental/privacy?name=A%20%26%20B");
  assert.equal(previewUrl("https://fastwebs.example/", "restaurant", "Bright Dental Clinic"), "https://fastwebs.example/bright-dental-clinic/preview/restaurant?name=Bright%20Dental%20Clinic");
});

test("the brand segment of a shared address is a readable slug", () => {
  assert.equal(brandSlug("Smith Dental"), "smith-dental");
  assert.equal(brandSlug("Café Ünï & Co."), "cafe-uni-co");
  assert.equal(brandSlug("  ¿¡  "), "concept");
  assert.equal(brandSlug(undefined), "concept");
  assert.ok(brandSlug("x".repeat(200)).length <= 60);
});

test("the name survives a round trip through a preview link", () => {
  for (const name of ["Bright Dental Clinic", "Café Ünï & Co.", "O'Brien's #1 \"Best\"", "a=b&c=d?e#f"]) {
    const url = new URL(previewUrl("https://fastwebs.example", "smithdental", name));
    assert.equal(normalizeBrandName(url.searchParams.get("name")), name);
  }
});

test("the viewer address carries the name too", () => {
  assert.equal(viewerPath("restaurant"), "/templates/restaurant");
  assert.equal(viewerPath("restaurant", "Bright Dental Clinic"), "/templates/restaurant?name=Bright%20Dental%20Clinic");
});

test("addresses that only work on this computer or network are recognised", () => {
  for (const origin of ["http://localhost:5173", "http://127.0.0.1:3000", "http://192.168.1.20:5173", "http://10.0.0.4", "http://172.20.1.1", "http://[::1]:5173", "http://studio.local"]) {
    assert.equal(isPrivateOrigin(origin), true, origin);
  }
  for (const origin of ["https://fastwebs.in", "https://app.fastwebs.example", "http://8.8.8.8", "http://172.32.0.1"]) {
    assert.equal(isPrivateOrigin(origin), false, origin);
  }
  assert.equal(isPrivateOrigin("not an address"), true, "an address that cannot be read is not offered as shareable");
});

// ---- The catalogue ----------------------------------------------------------------------------

const fake = (id, category, extra = {}) => ({ id, name: `${id} name`, category, sectorLabel: "X", description: "", ...extra });

test("industries are the ones that have templates, once each, in a stable order", () => {
  const list = [fake("a", "Restaurant"), fake("b", "Healthcare"), fake("c", "Restaurant")];
  assert.deepEqual(listIndustries(list), ["Healthcare", "Restaurant"]);
  assert.deepEqual(listIndustries([]), []);
});

test("industry text matches exactly, ignoring case, and searches by prefix first", () => {
  const industries = ["Healthcare", "Real Estate", "Restaurant"];
  assert.equal(matchIndustry(industries, " healthcare "), "Healthcare");
  assert.equal(matchIndustry(industries, "health"), undefined);
  assert.equal(matchIndustry(industries, ""), undefined);
  assert.deepEqual(searchIndustries(industries, ""), industries);
  assert.deepEqual(searchIndustries(industries, "re"), ["Real Estate", "Restaurant", "Healthcare"]);
  assert.deepEqual(searchIndustries(industries, "zzz"), []);
});

test("an empty industry shows every template; a chosen one shows only its own", () => {
  const list = [fake("a", "Restaurant"), fake("b", "Healthcare"), fake("c", "Restaurant")];
  assert.deepEqual(filterByIndustry(list, "").map((t) => t.id), ["a", "b", "c"]);
  assert.deepEqual(filterByIndustry(list, "Restaurant").map((t) => t.id), ["a", "c"]);
  assert.deepEqual(filterByIndustry(list, "Legal"), []);
});

test("a card leads with the industry and adds a style word only where an industry has several templates", () => {
  const list = [fake("a", "Restaurant", { styleLabel: "Warm" }), fake("b", "Healthcare"), fake("c", "Restaurant")];
  assert.deepEqual(cardLabels(list[1], list), { primary: "Healthcare" });
  assert.deepEqual(cardLabels(list[0], list), { primary: "Restaurant", secondary: "Warm" });
  assert.deepEqual(cardLabels(list[2], list), { primary: "Restaurant", secondary: "c name" }, "the template's name is the fallback");
});

test("the registered templates list their industries, and filtering by each finds its template", () => {
  const all = metas();
  const industries = listIndustries(all);
  assert.ok(industries.length >= 2);
  for (const industry of industries) {
    const found = filterByIndustry(all, industry);
    assert.ok(found.length >= 1, `${industry} has a template`);
    for (const t of found) assert.equal(cardLabels(t, all).primary, industry);
  }
  // Internal identity is unchanged by the presentation labels.
  assert.deepEqual(all.map((t) => t.id).sort(), [...TEMPLATE_IDS].sort());
});
