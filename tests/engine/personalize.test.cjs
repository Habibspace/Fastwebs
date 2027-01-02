// Landing-page personalization and sharing: the business-name override, the stateless preview link,
// the client message, and the V3 template catalogue helpers. Run with: npm test

const test = require("node:test");
const assert = require("node:assert/strict");
const { PUBLIC_TEMPLATE_IDS } = require("./fixtures/public-catalogue.cjs");
const path = require("node:path");

const OUT = process.env.TEST_OUT;
const req = (p) => require(path.join(OUT, p));

req("templates/index.js");
const { normalizeBrandName, BRAND_NAME_MAX } = req("site/personalize.js");
const { previewPath, previewUrl, viewerPath, draftPath, draftUrl, isPrivateOrigin, brandSlug, brandNameFromSlug } = req("site/share.js");
const { listIndustries, matchIndustry, searchIndustries, filterByIndustry, cardLabels } = req("site/catalogue.js");
const { listCatalogTemplates } = req("templates/registry.js");
const V3 = req("site/v3/index.js");
const { createWebsite, loadWebsite } = req("site/editor/websiteStorage.js");
const { createSmithDentalWebsiteDocument } = req("templates/smithdental/v3Blueprint.js");
const { createRestaurantWebsiteDocument } = req("templates/restaurant/v3Blueprint.js");
const { createLegalWebsiteDocument } = req("templates/legal/v3Blueprint.js");
const { createFormaWebsiteDocument } = req("templates/forma/v3Blueprint.js");

const clone = (v) => JSON.parse(JSON.stringify(v));
const memoryStore = () => {
  const data = new Map();
  return { getItem: (k) => (data.has(k) ? data.get(k) : null), setItem: (k, v) => data.set(k, v) };
};
const metas = () => listCatalogTemplates();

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
  const emoji = "😀".repeat(BRAND_NAME_MAX + 5);
  assert.equal(Array.from(normalizeBrandName(emoji)).length, BRAND_NAME_MAX);
});

// ---- Live personalization -------------------------------------------------------------

test("applyBrandValuesToV3Document changes only the brand name, for every registered template", () => {
  for (const meta of metas()) {
    const entry = V3.getV3BlueprintEntry(meta.id);
    const base = V3.createV3TemplateCopyDocument(entry.blueprint);
    const before = clone(base);
    const named = V3.applyBrandValuesToV3Document(base, { name: "Bright Dental Clinic" });
    assert.equal(named.brand.name, "Bright Dental Clinic");
    assert.deepEqual({ ...named, brand: base.brand }, base, `${meta.id}: nothing but the brand differs`);
    assert.equal(named.brand.phone, base.brand.phone);
    assert.equal(named.brand.email, base.brand.email);
    assert.deepEqual(base, before, `${meta.id}: the input document is not modified`);
  }
});

test("clearing or leaving the name empty keeps the V3 template brand intact", () => {
  const base = createSmithDentalWebsiteDocument();
  assert.equal(V3.applyBrandValuesToV3Document(base, { name: "" }), base);
  assert.equal(V3.applyBrandValuesToV3Document(base, { name: "   " }), base);
  assert.equal(V3.applyBrandValuesToV3Document(base, { name: undefined }), base);
  assert.equal(V3.applyBrandValuesToV3Document(base, { name: base.brand.name }), base);
  const named = V3.applyBrandValuesToV3Document(base, { name: "Bright Dental Clinic" });
  assert.equal(V3.applyBrandValuesToV3Document(named, { name: "" }).brand.name, "Bright Dental Clinic");
});

test("the name reaches every {{name}} placeholder through interpolateBrandTokens", () => {
  for (const meta of metas()) {
    const entry = V3.getV3BlueprintEntry(meta.id);
    const named = V3.applyBrandValuesToV3Document(V3.createV3TemplateCopyDocument(entry.blueprint), {
      name: "Bright Dental Clinic",
    });
    assert.equal(V3.interpolateBrandTokens("Inside {{name}}", named.brand), "Inside Bright Dental Clinic");
  }
});

test("a name containing placeholder text is shown as written, without secondary recursive expansion", () => {
  const named = V3.applyBrandValuesToV3Document(createSmithDentalWebsiteDocument(), { name: "{{email}} Clinic" });
  assert.equal(V3.interpolateBrandTokens("Welcome to {{name}}", named.brand), "Welcome to {{email}} Clinic");
});

test("a personalized V3 document passes strict parseWebsiteDocumentV3", () => {
  const named = V3.applyBrandValuesToV3Document(createRestaurantWebsiteDocument(), {
    name: "Bright Hearth Kitchen",
    phone: "+1 (555) 012-3456",
  });
  assert.equal(V3.parseWebsiteDocumentV3(clone(named)).ok, true);
});

// ---- Customize: the name becomes the new website's initial name --------------------------

test("a website created with a business name starts with it, and persists it", () => {
  for (const [id, customName] of [
    ["smithdental", "  Bright Dental Clinic "],
    ["restaurant", "  Harbor Hearth Bistro "],
    ["legal", "  Ashby & Partners "],
    ["forma", "  Studio Forma "],
  ]) {
    const v3Store = memoryStore();
    const createdV3 = createWebsite(v3Store, id, new Date("2026-03-01T12:00:00.000Z"), {
      brandName: customName,
    });
    assert.equal(createdV3.ok, true);
    assert.equal(createdV3.doc.schemaVersion, 3);
    assert.equal(createdV3.doc.brand.name, customName.trim());
    const loadedV3 = loadWebsite(v3Store, createdV3.websiteId);
    assert.equal(loadedV3.kind, "ok");
    assert.equal(loadedV3.doc.brand.name, customName.trim());
  }
});

test("a website created without a name matches its V3 starter factory", () => {
  const store = memoryStore();
  const formaCreated = createWebsite(store, "forma", new Date("2026-03-01T12:00:00.000Z"));
  assert.equal(formaCreated.ok, true);
  assert.deepEqual(
    formaCreated.doc,
    createFormaWebsiteDocument({ websiteId: formaCreated.websiteId, createdAt: "2026-03-01T12:00:00.000Z" }),
  );
  const formaBlank = createWebsite(memoryStore(), "forma", new Date("2026-03-01T12:00:00.000Z"), { brandName: "   " });
  assert.equal(formaBlank.doc.brand.name, "Forma");

  const sdCreated = createWebsite(store, "smithdental", new Date("2026-03-01T12:00:00.000Z"));
  assert.equal(sdCreated.ok, true);
  assert.deepEqual(
    sdCreated.doc,
    createSmithDentalWebsiteDocument({ websiteId: sdCreated.websiteId, createdAt: "2026-03-01T12:00:00.000Z" }),
  );
  const sdBlank = createWebsite(memoryStore(), "smithdental", new Date("2026-03-01T12:00:00.000Z"), { brandName: "   " });
  assert.equal(sdBlank.doc.brand.name, "Smith Dental");

  const restCreated = createWebsite(store, "restaurant", new Date("2026-03-01T12:00:00.000Z"));
  assert.equal(restCreated.ok, true);
  assert.deepEqual(
    restCreated.doc,
    createRestaurantWebsiteDocument({ websiteId: restCreated.websiteId, createdAt: "2026-03-01T12:00:00.000Z" }),
  );
  const restBlank = createWebsite(memoryStore(), "restaurant", new Date("2026-03-01T12:00:00.000Z"), { brandName: "   " });
  assert.equal(restBlank.doc.brand.name, "Marigold & Oak");

  const legalCreated = createWebsite(store, "legal", new Date("2026-03-01T12:00:00.000Z"));
  assert.equal(legalCreated.ok, true);
  assert.deepEqual(
    legalCreated.doc,
    createLegalWebsiteDocument({ websiteId: legalCreated.websiteId, createdAt: "2026-03-01T12:00:00.000Z" }),
  );
  const legalBlank = createWebsite(memoryStore(), "legal", new Date("2026-03-01T12:00:00.000Z"), { brandName: "   " });
  assert.equal(legalBlank.doc.brand.name, "Hale & Mercer");
});

// ---- The shareable link ----------------------------------------------------------------------

test("a preview link carries the template and the name, and nothing that needs an account or storage", () => {
  assert.equal(previewPath("smithdental"), "/concept/preview/smithdental");
  assert.equal(
    previewPath("smithdental", "Bright Dental Clinic"),
    "/bright-dental-clinic/preview/smithdental",
  );
  assert.equal(previewPath("smithdental", "  "), "/concept/preview/smithdental");
  assert.equal(previewPath("smithdental", "A & B", "privacy"), "/a-b/preview/smithdental/privacy");
  assert.equal(
    previewUrl("https://fastwebs.example/", "restaurant", "Bright Dental Clinic"),
    "https://fastwebs.example/bright-dental-clinic/preview/restaurant",
  );
});

test("the brand segment of a shared address is a readable slug", () => {
  assert.equal(brandSlug("Smith Dental"), "smith-dental");
  assert.equal(brandSlug("Café Ünï & Co."), "cafe-uni-co");
  assert.equal(brandSlug("  ¿¡  "), "concept");
  assert.equal(brandSlug(undefined), "concept");
  assert.ok(brandSlug("x".repeat(200)).length <= 60);
});

test("shared concept links contain only a readable business slug, never personal contact details", () => {
  const link = previewUrl("https://fastwebs.example", "smithdental", {
    name: "Bright Dental Clinic",
    phone: "+1 (555) 012-3456",
    email: "private@example.com",
    linkedin: "https://linkedin.com/in/private",
    instagram: "@private",
    facebook: "private-profile",
  });
  const url = new URL(link);
  assert.equal(url.pathname, "/bright-dental-clinic/preview/smithdental");
  assert.equal(url.search, "");
  assert.equal(url.hash, "");
  assert.equal(brandNameFromSlug("bright-dental-clinic"), "Bright Dental Clinic");
  assert.equal(brandNameFromSlug("concept"), "");
});

test("the viewer address carries the name too", () => {
  assert.equal(viewerPath("restaurant"), "/templates/restaurant");
  assert.equal(viewerPath("restaurant", "Bright Dental Clinic"), "/templates/restaurant?name=Bright%20Dental%20Clinic");
});

test("temporary draft snapshot URLs are assembled independently by share.ts", () => {
  assert.equal(draftPath("fw1.abc"), "/draft#fw1.abc");
  assert.equal(draftPath("#fw1.abc"), "/draft#fw1.abc");
  assert.equal(draftUrl("https://fastwebs.example/", "fw1.abc"), "https://fastwebs.example/draft#fw1.abc");
});

test("addresses that only work on this computer or network are recognised", () => {
  for (const origin of [
    "http://localhost:5173",
    "http://127.0.0.1:3000",
    "http://192.168.1.20:5173",
    "http://10.0.0.4",
    "http://172.20.1.1",
    "http://[::1]:5173",
    "http://studio.local",
  ]) {
    assert.equal(isPrivateOrigin(origin), true, origin);
  }
  for (const origin of ["https://fastwebs.in", "https://app.fastwebs.example", "http://8.8.8.8", "http://172.32.0.1"]) {
    assert.equal(isPrivateOrigin(origin), false, origin);
  }
  assert.equal(isPrivateOrigin("not an address"), true);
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
  assert.deepEqual(cardLabels(list[2], list), { primary: "Restaurant", secondary: "c name" });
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
  assert.deepEqual(all.map((t) => t.id).sort(), PUBLIC_TEMPLATE_IDS);
});

test("ShareConceptDialog forwards normalized brand name and optional details into the shared concept URL", () => {
  const fs = require("node:fs");
  const path = require("node:path");
  const root = path.resolve(__dirname, "../..");
  const src = fs.readFileSync(path.join(root, "src/pages/ShareConceptDialog.tsx"), "utf8");

  assert.match(src, /previewUrl\s*\(\s*origin\s*,\s*template\.id\s*,\s*brandInput\s*\)/);
  assert.equal(
    previewUrl("https://fastwebs.vercel.app", "smithdental", {
      name: normalizeBrandName("  Royal   Dental "),
      phone: "(555) 123-4567",
    }),
    "https://fastwebs.vercel.app/royal-dental/preview/smithdental?name=Royal%20Dental&phone=(555)%20123-4567",
  );
});

