// Tests for centralized niche registry, deterministic business-name niche detection,
// template niche mapping, partitioning without duplicates, and landing-page engine decoupling.
// Run with: npm test

const test = require("node:test");
const assert = require("node:assert/strict");
const { PUBLIC_NICHE_BY_TEMPLATE, PUBLIC_TEMPLATE_IDS } = require("./fixtures/public-catalogue.cjs");
const fs = require("node:fs");
const path = require("node:path");

const out = process.env.TEST_OUT;
const req = (p) => require(path.join(out, p));
const ROOT = path.resolve(__dirname, "..", "..");

req("templates/index.js");
const NicheRegistry = req("site/nicheRegistry.js");
const Catalogue = req("site/catalogue.js");
const CatalogMeta = req("templates/catalogMeta.js");
const Registry = req("templates/registry.js");

test("centralized niche registry defines all 65 predefined niches with unique stable IDs", () => {
  const expectedLabels = [
    "Dental", "Healthcare", "Physiotherapy", "Veterinary", "Wellness", "Fitness", "Yoga",
    "Beauty", "Barbershop", "Salon", "Skincare", "Spa", "Restaurant", "Café", "Bakery",
    "Catering", "Hotels", "Resorts", "Real Estate", "Architecture", "Interiors", "Construction",
    "Landscaping", "Plumbing", "Electrical", "Solar", "Roofing", "Cleaning", "HVAC", "Painting",
    "Pest Control", "Renovation", "Legal", "Accounting", "Consulting", "Finance", "Insurance",
    "Recruitment", "Photography", "Videography", "Design", "Marketing", "Agency", "Portfolio",
    "Automotive", "Detailing", "Car Rental", "Education", "Coaching", "Tutoring", "Preschool",
    "Fashion", "Jewelry", "Lighting", "Furniture", "Florist", "Retail", "Opticians", "Events", "Weddings",
    "Travel", "Entertainment", "Nonprofit", "Community", "Religious",
  ];

  assert.equal(NicheRegistry.PREDEFINED_NICHES.length, expectedLabels.length);
  assert.deepEqual(
    NicheRegistry.PREDEFINED_NICHES.map((n) => n.label),
    expectedLabels,
  );

  const ids = NicheRegistry.PREDEFINED_NICHES.map((n) => n.id);
  assert.equal(new Set(ids).size, expectedLabels.length);
  for (const niche of NicheRegistry.PREDEFINED_NICHES) {
    assert.match(niche.id, /^[a-z0-9-]+$/);
    assert.ok(Array.isArray(niche.aliases) && niche.aliases.length >= 1);
  }
});

test("existing templates map cleanly to public niche labels while preserving IDs and blueprint categories", () => {
  assert.deepEqual(CatalogMeta.PUBLIC_TEMPLATE_CATALOG.map(({ id }) => id).sort(), PUBLIC_TEMPLATE_IDS);

  for (const meta of CatalogMeta.PUBLIC_TEMPLATE_CATALOG) {
    assert.equal(Catalogue.getTemplateNicheLabel(meta), PUBLIC_NICHE_BY_TEMPLATE[meta.id]);
    const reg = Registry.getCatalogTemplate(meta.id);
    assert.ok(reg);
    assert.equal(Catalogue.getTemplateNicheLabel(reg), PUBLIC_NICHE_BY_TEMPLATE[meta.id]);
    assert.equal(meta.category, reg.category);
  }

  const available = Catalogue.listAvailableNiches(CatalogMeta.PUBLIC_TEMPLATE_CATALOG);
  assert.deepEqual(
    available.map((n) => n.label),
    [...new Set(Object.values(PUBLIC_NICHE_BY_TEMPLATE))].sort(),
  );
});

test("partitionByNiche orders matching templates first followed by remaining templates with zero duplicates", () => {
  const all = CatalogMeta.PUBLIC_TEMPLATE_CATALOG;

  const dentalPart = Catalogue.partitionByNiche(all, "dental");
  assert.deepEqual(dentalPart.matching.map((t) => t.id), ["smithdental"]);
  assert.equal(dentalPart.remaining.length, all.length - 1);
  assert.equal(dentalPart.remaining.some((t) => t.id === "smithdental"), false);
  assert.equal(
    new Set([...dentalPart.matching, ...dentalPart.remaining].map((t) => t.id)).size,
    all.length,
  );

  const archPart = Catalogue.partitionByNiche(all, "architecture");
  assert.deepEqual(archPart.matching.map((t) => t.id), ["maison-architecture", "axioma", "noctis"]);
  assert.equal(archPart.remaining.length, all.length - archPart.matching.length);
  assert.equal(new Set([...archPart.matching, ...archPart.remaining].map((t) => t.id)).size, all.length);

  const allPart = Catalogue.partitionByNiche(all, "");
  assert.equal(allPart.matching.length, all.length);
  assert.equal(allPart.remaining.length, 0);
});

test("detectNicheFromBusinessName uses whole-word/phrase matching and avoids ambiguous or unavailable picks", () => {
  const availableIds = new Set(
    Catalogue.listAvailableNiches(CatalogMeta.PUBLIC_TEMPLATE_CATALOG).map((n) => n.id),
  );

  assert.equal(NicheRegistry.detectNicheFromBusinessName("Royal Dental", availableIds)?.label, "Dental");
  assert.equal(NicheRegistry.detectNicheFromBusinessName("Nova Architects", availableIds)?.label, "Architecture");
  assert.equal(NicheRegistry.detectNicheFromBusinessName("Forma Interiors", availableIds)?.label, "Interiors");
  assert.equal(NicheRegistry.detectNicheFromBusinessName("Nova Interior Design", availableIds)?.label, "Interiors");
  assert.equal(NicheRegistry.detectNicheFromBusinessName("Marigold Bistro", availableIds)?.label, "Restaurant");
  assert.equal(NicheRegistry.detectNicheFromBusinessName("Mercer Law Firm", availableIds)?.label, "Legal");
  assert.equal(NicheRegistry.detectNicheFromBusinessName("Crown Barbers", availableIds)?.label, "Barbershop");
  assert.equal(NicheRegistry.detectNicheFromBusinessName("Serenity Beauty Studio", availableIds)?.label, "Beauty");

  assert.equal(NicheRegistry.detectNicheFromBusinessName("Dayridge Solar", availableIds)?.label, "Solar");

  // Whole-word guard prevents false substring hits.
  assert.equal(NicheRegistry.detectNicheFromBusinessName("Spaulding Ventures"), null);
  assert.equal(NicheRegistry.detectNicheFromBusinessName("Paintsville Co"), null);

  // Ambiguous names must not guess.
  assert.equal(NicheRegistry.detectNicheFromBusinessName("Apex Group", availableIds), null);
  assert.equal(NicheRegistry.detectNicheFromBusinessName("Studio One", availableIds), null);
  assert.equal(NicheRegistry.detectNicheFromBusinessName("Dental & Legal", availableIds), null);

  // Unavailable niches return null when filtered to available niches (no empty results).
  assert.equal(NicheRegistry.detectNicheFromBusinessName("Blue Café")?.label, "Café");
  assert.equal(NicheRegistry.detectNicheFromBusinessName("Blue Café", availableIds), null);
  assert.equal(NicheRegistry.detectNicheFromBusinessName("City Plumbing", availableIds)?.label, "Plumbing");
  assert.equal(NicheRegistry.detectNicheFromBusinessName("Glow Spa", availableIds), null);
});

test("LandingPage stays decoupled from website engine and NicheFilter includes compact Filters menu before All", () => {
  const landingSrc = fs.readFileSync(path.join(ROOT, "src/LandingPage.tsx"), "utf8");
  const filterSrc = fs.readFileSync(path.join(ROOT, "src/pages/landing/NicheFilter.tsx"), "utf8");

  assert.equal(landingSrc.includes("@/site/v3"), false, "LandingPage must not import V3 engine");
  assert.equal(landingSrc.includes("@/templates/registry"), false, "LandingPage must use lightweight catalogMeta");
  assert.equal(landingSrc.includes("Explore other templates"), true);
  assert.equal(landingSrc.includes("detectNicheFromBusinessName"), true);
  assert.equal(landingSrc.includes('manualNiche === "all"'), true);

  assert.equal(filterSrc.includes("FeatherSlidersHorizontal"), true);
  assert.equal(filterSrc.includes("<span>Filters</span>"), true);
  assert.equal(filterSrc.includes('placeholder="Search niches..."'), true);
  assert.ok(filterSrc.indexOf("<span>Filters</span>") < filterSrc.indexOf("options.slice(0, visible)"));
});

test("only video-led or distinctively animated templates display cinematic or motion indicators", () => {
  const experiences = Object.fromEntries(CatalogMeta.PUBLIC_TEMPLATE_CATALOG
    .filter((template) => template.previewExperience)
    .map(({ id, previewExperience }) => [id, previewExperience]));
  assert.deepEqual(experiences, { noctis: "cinematic", northline: "motion" });
});

test("both public catalogue grids share a thumbnail-only card with one navigation target", () => {
  for (const file of ["src/LandingPage.tsx", "src/pages/site/TemplatesPage.tsx"]) {
    const source = fs.readFileSync(path.join(ROOT, file), "utf8");
    assert.match(source, /<CatalogTemplateCard\b/);
  }
  const card = fs.readFileSync(path.join(ROOT, "src/templates/CatalogTemplateCard.tsx"), "utf8");
  assert.match(card, /const href = viewerPath\(id, brand\);/);
  assert.doesNotMatch(card, /\bpreviewPath\b|\breloadDocument\b/);
  assert.match(card, /<TemplateThumbnail\b/);
  assert.equal((card.match(/<Link\b/g) || []).length, 1);
  assert.doesNotMatch(card, /<(button|video|iframe)\b|loadBlueprint|V3WebsiteRenderer|\bprefetch=/);
});

test("viewport-dependent experiences keep the standard viewer toolbar and a true scrolling frame", () => {
  const viewer = fs.readFileSync(path.join(ROOT, "src/pages/TemplateViewerPage.tsx"), "utf8");
  const frame = fs.readFileSync(path.join(ROOT, "src/site/TemplatePreview.tsx"), "utf8");
  const child = fs.readFileSync(path.join(ROOT, "src/site/preview/SiteFramePage.tsx"), "utf8");
  assert.match(viewer, /viewport = Boolean\(template.fullViewportPreview\)/);
  assert.match(viewer, /viewport=\{viewport\}/);
  assert.match(viewer, /Customize/);
  assert.match(viewer, /Share preview/);
  assert.match(frame, /height: viewport \? "100%" : height/);
  assert.match(frame, /win\.scrollTo/);
  assert.match(child, /autoHeight=\{!viewport\}/);
});
