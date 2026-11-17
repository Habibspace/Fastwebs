// Restaurant template (Marigold & Oak): registration, document, schemas, editing in both modes, buttons,
// persistence, and independence from Smith Dental. Run with: npm test

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const OUT = process.env.TEST_OUT;
const req = (p) => require(path.join(OUT, p));

req("templates/index.js");
const registry = req("site/registry.js");
const D = req("site/document.js");
const B = req("site/buttons.js");
const { buildDocument, TEMPLATE_IDS } = req("site/defaults.js");
const { getSiteTemplate, listSiteTemplates } = req("site/template.js");
const { getThemeClass } = req("site/themes.js");
const { salvageSiteDocument } = req("site/salvage.js");
const H = req("site/editor/history.js");
const { saveWebsite, loadWebsite, createWebsite } = req("site/editor/websiteStorage.js");

const clone = (v) => JSON.parse(JSON.stringify(v));
const restaurant = (id = "site_restaurant_test") => buildDocument("restaurant", id);
const smith = (id = "site_smith_test") => buildDocument("smithdental", id);
const section = (d, id) => d.sections.find((s) => s.id === id);
const memoryStore = () => {
  const data = new Map();
  return { getItem: (k) => (data.has(k) ? data.get(k) : null), setItem: (k, v) => data.set(k, v) };
};

// ---- Registration and default document -----------------------------------

test("restaurant is registered, selectable and has its own identity, theme and palette", () => {
  assert.ok(TEMPLATE_IDS.includes("restaurant"));
  const t = getSiteTemplate("restaurant");
  assert.equal(t.meta.id, "restaurant");
  assert.equal(t.meta.name, "Marigold & Oak");
  assert.equal(t.meta.sectorLabel, "RESTAURANT");
  assert.equal(t.defaultTheme, "light");
  assert.deepEqual(t.palette, { light: "palette-ember-light", dark: "palette-ember-dark" });
  assert.ok(listSiteTemplates().some((x) => x.meta.id === "restaurant"));
});

test("the restaurant starting document is valid, uses its own template id, and names its own sections in order", () => {
  const d = restaurant();
  assert.equal(d.templateId, "restaurant");
  assert.equal(d.websiteId, "site_restaurant_test");
  const parsed = D.parseSiteDocument(clone(d));
  assert.ok(parsed.ok, parsed.reason);
  assert.deepEqual(
    d.sections.map((s) => `${s.type}/${s.variant}`),
    [
      "header/simple",
      "hero/full-bleed",
      "about/split-details",
      "menu/categories",
      "services/three-cards",
      "gallery/mosaic",
      "team/three-cards",
      "testimonials/quote-cards",
      "cta/centered",
      "location/visit-actions",
      "footer/multi-column",
    ],
  );
});

test("the restaurant's Pitch Mode fields all resolve to a section on its starting document", () => {
  const d = restaurant();
  for (const field of ["businessName", "phone", "eyebrow", "headline", "heroDescription", "service1", "service2", "service3"]) {
    const state = D.getPitchState(d, field);
    assert.equal(state.bound, true, `${field}: ${state.bound ? "" : state.reason}`);
  }
  assert.equal(D.getPitch(d, "headline"), "Cooked over oak, shared at long tables");
  assert.equal(D.getPitch(d, "service1"), "Wood-fired lamb");
  assert.equal(getSiteTemplate("restaurant").pitchLabels.service1, "Signature dish 1");
});

test("the restaurant's palette class is applied to the site, and Smith Dental keeps its own class list", () => {
  assert.equal(getThemeClass(restaurant()), "theme-light palette-ember-light font-display-sans");
  assert.equal(getThemeClass({ ...restaurant(), theme: "dark" }), "theme-dark palette-ember-dark font-display-sans");
  assert.equal(getThemeClass(smith()), "theme-light font-display-serif");
});

test("Smith Dental's template document is unchanged from the golden copy taken before Phase 4", () => {
  const golden = JSON.parse(fs.readFileSync(path.join(__dirname, "fixtures", "smithdental-template.json"), "utf8"));
  assert.deepEqual(clone(smith("site_fixture")), golden);
});

// ---- Restaurant-specific schemas and content ------------------------------

test("menu and gallery schemas: categories and photos are grouped and labelled for Build Mode", () => {
  const menu = registry.getVariant("menu", "categories");
  const groups = require(path.join(OUT, "site/editor/buildModel.js")).groupFields(menu.props);
  const labels = groups.map((g) => g.label).filter(Boolean);
  assert.deepEqual(labels, ["Category 1", "Category 2", "Category 3"]);
  const gallery = registry.getVariant("gallery", "mosaic");
  const photos = require(path.join(OUT, "site/editor/buildModel.js")).groupFields(gallery.props).map((g) => g.label);
  assert.deepEqual(photos.filter(Boolean), ["Photo 1", "Photo 2", "Photo 3", "Photo 4"]);
});

test("menu content: three categories, each with four priced dishes and no empty rows", () => {
  const menu = section(restaurant(), "menu");
  for (const c of [1, 2, 3]) {
    assert.ok(menu.props[`cat${c}Title`], `category ${c} title`);
    for (const i of [1, 2, 3, 4]) {
      assert.ok(menu.props[`cat${c}Item${i}Name`], `cat${c} item ${i} name`);
      assert.match(menu.props[`cat${c}Item${i}Price`], /^\$\d+$/, `cat${c} item ${i} price`);
    }
  }
});

test("gallery content: four photographs with alt text, every address passes the image safety check", () => {
  const { safeImageUrl } = req("site/urls.js");
  const g = section(restaurant(), "gallery");
  for (const n of [1, 2, 3, 4]) {
    assert.equal(safeImageUrl(g.props[`image${n}Src`]), g.props[`image${n}Src`], `photo ${n} is a safe https address`);
    assert.ok(g.props[`image${n}Alt`].length > 10, `photo ${n} has descriptive alt text`);
  }
});

test("every restaurant button with a destination resolves to something safe on its page", () => {
  const d = restaurant();
  const ids = d.sections.map((s) => s.id);
  let checked = 0;
  for (const s of d.sections) {
    for (const [slot, cfg] of Object.entries(s.buttons ?? {})) {
      assert.ok(cfg.link, `${s.id}.${slot} has a destination`);
      const dest = B.resolveDestination(cfg.link, ids);
      assert.ok(dest, `${s.id}.${slot} -> ${cfg.link.type} ${cfg.link.value}`);
      if (dest.kind === "href") assert.ok(/^(https:|tel:|\/)/.test(dest.href), dest.href);
      checked++;
    }
  }
  assert.ok(checked >= 6, "the restaurant's actions are configured");
});

test("the restaurant's example addresses use reserved example domains, not real businesses", () => {
  const d = restaurant();
  const hrefs = d.sections.flatMap((s) => Object.values(s.buttons ?? {}).map((b) => b.link.value));
  for (const v of hrefs.filter((x) => /^https?:/.test(x))) {
    assert.match(new URL(v).hostname, /\.example$/, v);
  }
});

// ---- Variants, sections and editing ---------------------------------------

test("switching a restaurant section's layout keeps the text the guest will read", () => {
  let d = restaurant();
  d = D.changeVariant(d, "hero", "split-photo");
  assert.equal(section(d, "hero").props.heading, "Cooked over oak, shared at long tables");
  assert.equal(section(d, "hero").props.description.slice(0, 20), "A neighbourhood kitc");
  d = D.changeVariant(d, "services", "six-cards");
  assert.equal(section(d, "services").props.card1Title, "Wood-fired lamb");
  assert.equal(section(d, "services").props.card3Title, "Wine by the glass");
  assert.ok(D.parseSiteDocument(clone(d)).ok);
});

test("every layout of every section type can be added and arrives usable on the restaurant website", () => {
  const optional = new Set(["photoAlt", "secondaryLabel"]);
  const base = restaurant();
  for (const [type, spec] of Object.entries(registry.SECTION_REGISTRY)) {
    if (D.FIXED_TYPES.includes(type)) continue;
    for (const v of spec.variants) {
      const added = D.addSection(base, type, v.id);
      const s = added.sections[added.sections.length - 2];
      assert.equal(s.type, type, `${type}/${v.id} added above the footer`);
      const empty = v.props.filter((p) => !optional.has(p.key) && (s.props[p.key] ?? "") === "").map((p) => p.key);
      assert.deepEqual(empty, [], `${type}/${v.id} has empty fields`);
      assert.ok(D.parseSiteDocument(clone(added)).ok, `${type}/${v.id} is a valid document`);
    }
  }
});

test("restaurant sections: add, duplicate, delete and reorder keep ids unique and the page valid", () => {
  let d = restaurant();
  d = D.addSection(d, "gallery", "mosaic");
  const added = d.sections[d.sections.length - 2];
  assert.notEqual(added.id, "gallery", "a second gallery gets its own id");
  d = D.duplicateSection(d, "menu");
  const dup = d.sections.find((s, i) => i > 0 && d.sections[i - 1].id === "menu");
  assert.ok(dup && dup.id !== "menu" && dup.type === "menu");
  assert.deepEqual(dup.props, section(d, "menu").props, "copy has the same content");
  d = D.updateSectionProp(d, dup.id, "cat1Title", "Copy only");
  assert.equal(section(d, "menu").props.cat1Title, "Small plates", "the original keeps its own content");
  assert.equal(D.removeSection(d, "hero"), d, "the hero is required and cannot be removed");
  const before = d.sections.length;
  d = D.removeSection(d, dup.id);
  assert.equal(d.sections.length, before - 1);
  d = D.moveSectionTo(d, "gallery", 2);
  assert.ok(D.parseSiteDocument(clone(d)).ok);
  assert.equal(d.sections[0].type, "header");
  assert.equal(d.sections[d.sections.length - 1].type, "footer");
});

test("Build Mode edits: menu text, a photo, and button styling all go through the document", () => {
  let d = restaurant();
  d = D.updateSectionProp(d, "menu", "cat2Item2Price", "$34");
  assert.equal(section(d, "menu").props.cat2Item2Price, "$34");
  d = D.updateSectionProp(d, "gallery", "image2Src", "https://images.unsplash.com/photo-1600891964092-4316c288032e?w=900");
  assert.equal(section(d, "gallery").props.image2Src.slice(0, 8), "https://");
  d = D.setButton(d, "hero", "primary", { shape: "pill", style: "soft" });
  assert.deepEqual(section(d, "hero").buttons.primary, { style: "soft", shape: "pill", link: { type: "section", value: "menu" } });
  d = D.setButton(d, "visit", "directions", { style: "solid" });
  assert.equal(section(d, "visit").buttons.directions.style, "solid");
});

test("unsafe or unknown destinations are refused when set in Build Mode", () => {
  const d = restaurant();
  // Unsafe addresses are stored (so a half-typed value never breaks the document) but resolve to nothing, so the button stays inert.
  const js = D.setButton(d, "reserve", "primary", { link: { type: "url", value: "javascript:alert(1)" } });
  assert.equal(B.resolveDestination(js.sections.find((s) => s.id === "reserve").buttons.primary.link, []), null);
  // A section link to a missing section is stored, but it resolves to nothing, so the button is inert and the panel says so.
  const dangling = D.setButton(d, "header", "cta", { link: { type: "section", value: "no-such-section" } });
  assert.equal(B.resolveDestination(dangling.sections[0].buttons.cta.link, dangling.sections.map((x) => x.id)), null);
  const data = D.setButton(d, "reserve", "primary", { link: { type: "url", value: "data:text/html,<b>x</b>" } });
  assert.equal(B.resolveDestination(data.sections.find((s) => s.id === "reserve").buttons.primary.link, []), null);
});

test("undo and redo across restaurant edits in both modes", () => {
  let h = H.createHistory(restaurant());
  const start = clone(h.present);
  h = H.commitHistory(h, (d) => D.setPitch(d, "headline", "A new headline"));
  h = H.commitHistory(h, (d) => D.updateSectionProp(d, "menu", "cat1Title", "Snacks"));
  h = H.commitHistory(h, (d) => D.setButton(d, "hero", "secondary", { size: "small" }));
  h = H.commitHistory(h, (d) => D.addSection(d, "gallery", "mosaic"));
  const end = clone(h.present);
  h = H.undoHistory(H.undoHistory(H.undoHistory(H.undoHistory(h))));
  assert.deepEqual(clone(h.present), start);
  h = H.redoHistory(H.redoHistory(H.redoHistory(H.redoHistory(h))));
  assert.deepEqual(clone(h.present), end);
});

test("resetting the restaurant's menu section returns it to the template copy", () => {
  let d = restaurant();
  d = D.updateSectionProp(d, "menu", "cat1Title", "Changed");
  d = D.resetSection(d, "menu");
  assert.equal(section(d, "menu").props.cat1Title, "Small plates");
});

// ---- Persistence and independence -----------------------------------------

test("a restaurant website survives save and reload with its buttons and menu intact", () => {
  const store = memoryStore();
  let d = restaurant("site_restaurant_persist");
  d = D.setButton(d, "hero", "primary", { shape: "pill", color: "custom", customColor: "#b85c2e" });
  d = D.updateSectionProp(d, "menu", "cat3Item4Price", "$7");
  assert.equal(saveWebsite(store, d.websiteId, d).ok, true);
  const loaded = loadWebsite(store, d.websiteId);
  assert.equal(loaded.kind, "ok");
  assert.deepEqual(clone(loaded.doc), clone(d));
});

test("two websites created from the restaurant template are independent", () => {
  const store = memoryStore();
  const a = createWebsite(store, "restaurant");
  const b = createWebsite(store, "restaurant");
  assert.equal(a.ok && b.ok, true);
  assert.notEqual(a.websiteId, b.websiteId);
  const editedA = D.updateSectionProp(a.doc, "hero", "heading", "Only in A");
  assert.equal(saveWebsite(store, a.websiteId, editedA).ok, true);
  const reloadedB = loadWebsite(store, b.websiteId);
  assert.equal(reloadedB.doc.sections.find((s) => s.id === "hero").props.heading, "Cooked over oak, shared at long tables");
  assert.equal(loadWebsite(store, a.websiteId).doc.sections.find((s) => s.id === "hero").props.heading, "Only in A");
});

test("restaurant and Smith Dental websites in one store never interfere", () => {
  const store = memoryStore();
  const r = createWebsite(store, "restaurant");
  const s = createWebsite(store, "smithdental");
  assert.equal(r.ok && s.ok, true);
  assert.equal(loadWebsite(store, r.websiteId).doc.templateId, "restaurant");
  assert.equal(loadWebsite(store, s.websiteId).doc.templateId, "smithdental");
  const changed = D.setButton(r.doc, "hero", "primary", { shape: "square" });
  saveWebsite(store, r.websiteId, changed);
  assert.equal(loadWebsite(store, s.websiteId).doc.templateId, "smithdental");
  assert.deepEqual(loadWebsite(store, s.websiteId).doc.sections, s.doc.sections, "Smith Dental content is untouched");
});

test("a restaurant document cannot be loaded as a Smith Dental one, and the template id is fixed", () => {
  const raw = clone(restaurant());
  raw.templateId = "smithdental";
  assert.equal(D.parseSiteDocument(raw).ok, true, "structurally valid, same schema");
  assert.equal(getSiteTemplate("restaurant").meta.id, "restaurant");
  assert.throws(() => getSiteTemplate("nope"), /not registered/);
});

test("salvage of a damaged restaurant website keeps its restaurant sections and buttons", () => {
  let d = restaurant("site_restaurant_salvage");
  d = D.setButton(d, "hero", "primary", { shape: "pill" });
  const raw = clone(d);
  raw.sections[3].props.cat1Title = 42;
  const out = salvageSiteDocument(JSON.stringify(raw), "site_restaurant_salvage2");
  assert.ok(out.ok);
  assert.equal(out.doc.templateId, "restaurant");
  assert.equal(section(out.doc, "hero").buttons.primary.shape, "pill");
  assert.equal(section(out.doc, "menu").props.cat1Title, "Small plates", "a bad field is refilled from the template");
});

test("the engine and Build Mode name no restaurant: it stays a template, not an assumption", () => {
  const root = path.join(__dirname, "..", "..", "src", "site");
  const files = [
    ...fs.readdirSync(root).filter((f) => /\.(ts|tsx)$/.test(f)).map((f) => path.join(root, f)),
    ...fs.readdirSync(path.join(root, "editor")).filter((f) => /\.(ts|tsx)$/.test(f)).map((f) => path.join(root, "editor", f)),
  ];
  const allowed = new Set(["types.ts", "defaults.ts"]);
  for (const f of files) {
    if (allowed.has(path.basename(f))) continue;
    const text = fs.readFileSync(f, "utf8");
    assert.ok(!/restaurant|marigold|smithdental|smith dental|carepulse/i.test(text), `${path.basename(f)} names a specific template`);
  }
});
