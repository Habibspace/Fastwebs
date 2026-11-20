// Legal template (Hale & Mercer): registration, document, navigation, Pitch bindings, static pages, palette contrast,
// editing in both modes, persistence, and independence from the other templates. Run with: npm test
// (tests/run-engine-tests.mjs picks up every *.test.cjs, so this file needs no registration.)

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
const { buildDocument, TEMPLATE_IDS, templateVariantDefaults } = req("site/defaults.js");
const { getSiteTemplate, listSiteTemplates } = req("site/template.js");
const { getThemeClass } = req("site/themes.js");
const { salvageSiteDocument } = req("site/salvage.js");
const { safeImageUrl } = req("site/urls.js");
const { contrastRatio } = req("site/brandtheme.js");
const { listIndustries, cardLabels } = req("site/catalogue.js");
const H = req("site/editor/history.js");
const { saveWebsite, loadWebsite, createWebsite } = req("site/editor/websiteStorage.js");

const clone = (v) => JSON.parse(JSON.stringify(v));
const legal = (id = "site_legal_test") => buildDocument("legal", id);
const smith = (id = "site_smith_test") => buildDocument("smithdental", id);
const section = (d, id) => d.sections.find((s) => s.id === id);
const memoryStore = () => {
  const data = new Map();
  return { getItem: (k) => (data.has(k) ? data.get(k) : null), setItem: (k, v) => data.set(k, v) };
};
/** Every text value on the page, with where it lives, so a content rule reads the whole site. */
const allText = (d) => d.sections.flatMap((s) => Object.entries(s.props).map(([k, v]) => [`${s.id}.${k}`, v]));

// ---- Registration and default document -----------------------------------

test("legal is registered, selectable and has its own identity, theme, fonts and palette", () => {
  assert.ok(TEMPLATE_IDS.includes("legal"));
  const t = getSiteTemplate("legal");
  assert.equal(t.meta.id, "legal");
  assert.equal(t.meta.name, "Hale & Mercer");
  assert.equal(t.meta.category, "Legal");
  assert.equal(t.meta.sectorLabel, "LEGAL");
  assert.equal(t.meta.businessNoun, "firm");
  assert.equal(t.defaultTheme, "light");
  assert.equal(t.fontClass, "font-display-serif", "Playfair Display headings through the existing font class");
  assert.deepEqual(t.palette, { light: "palette-hale-light", dark: "palette-hale-dark" });
  assert.ok(listSiteTemplates().some((x) => x.meta.id === "legal"));
});

test("the marketplace lists Legal as its own industry with its own card label", () => {
  const metas = listSiteTemplates().map((t) => t.meta);
  assert.ok(listIndustries(metas).includes("Legal"));
  const own = metas.find((m) => m.id === "legal");
  // A style word is only added when an industry has several templates; Legal has one so far.
  assert.deepEqual(cardLabels(own, metas), { primary: "Legal" });
  assert.equal(own.styleLabel, "Editorial", "ready to tell a second legal template apart");
});

test("the legal starting document is valid, uses its own template id, and keeps the approved section order", () => {
  const d = legal();
  assert.equal(d.templateId, "legal");
  assert.equal(d.websiteId, "site_legal_test");
  assert.equal(d.brand.name, "Hale & Mercer");
  const parsed = D.parseSiteDocument(clone(d));
  assert.ok(parsed.ok, parsed.reason);
  assert.deepEqual(
    d.sections.map((s) => `${s.id}:${s.type}/${s.variant}`),
    [
      "header:header/simple",
      "hero:hero/split-photo",
      "firm:about/split-details",
      "practice:services/six-cards",
      "approach:about/split-details",
      "team:team/three-cards",
      "consultation:cta/centered",
      "contact:location/visit-actions",
      "footer:footer/multi-column",
    ],
  );
  assert.equal(section(d, "approach").style.tone, "contrast", "Our Approach is the navy band");
  assert.equal(new Set(d.sections.map((s) => s.id)).size, d.sections.length, "section ids are unique");
});

test("every section prop the starting document sets belongs to its layout, and every layout field is filled", () => {
  for (const s of legal().sections) {
    const v = registry.getVariant(s.type, s.variant);
    assert.ok(v, `${s.id} uses a real layout`);
    const keys = v.props.map((p) => p.key);
    assert.deepEqual(Object.keys(s.props).filter((k) => !keys.includes(k)), [], `${s.id} has no stray fields`);
    const optional = new Set(["linkLabel"]);
    const empty = keys.filter((k) => !optional.has(k) && (s.props[k] ?? "") === "");
    assert.deepEqual(empty, [], `${s.id} has empty fields`);
  }
});

test("no testimonials, statistics, case results or other unverified claims are on the starting page", () => {
  const d = legal();
  for (const type of ["testimonials", "stats", "menu", "gallery"]) {
    assert.ok(!d.sections.some((s) => s.type === type), `no ${type} section`);
  }
  const claim = /\b(award(ed|s|-winning)?|ranked|rated|admitted|bar (association|number|admission)|J\.?D\.?|LL\.?M|Esq|certified|specialist|recovered|won|wins|verdicts?|guarantee[ds]?)\b|\d+\+?\s*(years|cases|clients)|\d+%|\$\s?\d/i;
  for (const [where, value] of allText(d)) {
    assert.ok(!claim.test(value), `${where} makes a claim that needs evidence: "${value}"`);
  }
});

// ---- Pitch Mode ----------------------------------------------------------

test("the legal Pitch Mode fields all resolve to a section on its starting document", () => {
  const d = legal();
  for (const field of ["businessName", "phone", "eyebrow", "headline", "heroDescription", "service1", "service2", "service3"]) {
    const state = D.getPitchState(d, field);
    assert.equal(state.bound, true, `${field}: ${state.bound ? "" : state.reason}`);
  }
  assert.equal(D.getPitch(d, "headline"), "Considered counsel, plainly spoken");
  assert.equal(D.getPitch(d, "service1"), "Business & Commercial");
  assert.equal(D.getPitch(d, "service3"), "Real Estate");
  const t = getSiteTemplate("legal");
  assert.deepEqual(t.pitchLabels, { service1: "Practice Area 1", service2: "Practice Area 2", service3: "Practice Area 3" });
  for (const id of Object.values(t.pitchBindings)) assert.ok(section(d, id), `binding target "${id}" exists`);
});

test("Pitch Mode edits land in the document: name, phone, hero text and practice area names", () => {
  let d = legal();
  d = D.setPitch(d, "businessName", "Ashby & Co");
  d = D.setPitch(d, "phone", "+1 (555) 014-0000");
  d = D.setPitch(d, "eyebrow", "Solicitors");
  d = D.setPitch(d, "headline", "A new headline");
  d = D.setPitch(d, "heroDescription", "A new description.");
  d = D.setPitch(d, "service2", "Immigration");
  assert.equal(d.brand.name, "Ashby & Co");
  assert.equal(d.brand.phone, "+1 (555) 014-0000");
  assert.equal(section(d, "hero").props.eyebrow, "Solicitors");
  assert.equal(section(d, "practice").props.card2Title, "Immigration");
  assert.ok(D.parseSiteDocument(clone(d)).ok);
});

// ---- Navigation and buttons ----------------------------------------------

test("header links jump to sections that exist, in the order the labels promise", () => {
  const d = legal();
  const t = getSiteTemplate("legal");
  assert.deepEqual(t.headerSectionIds, ["practice", "approach", "team", "contact"]);
  const header = section(d, "header").props;
  assert.deepEqual([header.link1, header.link2, header.link3, header.link4], ["Practice Areas", "Our Approach", "Attorneys", "Contact"]);
  const ids = d.sections.map((s) => s.id);
  for (const target of t.headerSectionIds) assert.ok(ids.includes(target), `header target "${target}" exists`);
  // Each label names what the target section is about.
  assert.equal(section(d, "practice").props.eyebrow, "Practice areas");
  assert.equal(section(d, "approach").props.eyebrow, "Our approach");
  assert.equal(section(d, "team").props.eyebrow, "Attorneys");
  assert.equal(section(d, "contact").props.eyebrow, "Contact");
});

test("every legal button has a destination that resolves to something safe on its page", () => {
  const d = legal();
  const ids = d.sections.map((s) => s.id);
  const expected = { "header.cta": "consultation", "hero.primary": "consultation", "hero.secondary": "practice" };
  let checked = 0;
  for (const s of d.sections) {
    for (const [slot, cfg] of Object.entries(s.buttons ?? {})) {
      assert.ok(cfg.link, `${s.id}.${slot} has a destination`);
      const dest = B.resolveDestination(cfg.link, ids);
      assert.ok(dest, `${s.id}.${slot} -> ${cfg.link.type} ${cfg.link.value}`);
      if (dest.kind === "href") assert.ok(/^(https:|tel:|mailto:|\/)/.test(dest.href), dest.href);
      const want = expected[`${s.id}.${slot}`];
      if (want) assert.equal(cfg.link.value, want, `${s.id}.${slot} goes to ${want}`);
      checked++;
    }
  }
  assert.equal(checked, 7, "header, two hero, two consultation and two contact buttons are configured");
  assert.equal(section(d, "consultation").buttons.primary.link.type, "email", "booking goes to the firm's email");
  assert.equal(section(d, "consultation").buttons.secondary.link.type, "phone");
});

test("the firm's example details use reserved example domains and a fictional phone number", () => {
  const d = legal();
  const urls = d.sections.flatMap((s) => Object.values(s.buttons ?? {}).map((b) => b.link)).filter((l) => l.type === "url");
  assert.ok(urls.length >= 1);
  for (const l of urls) assert.match(new URL(l.value).hostname, /\.example$/, l.value);
  assert.match(d.brand.email, /\.example$/);
  assert.match(d.brand.phone, /\(555\) 01\d-\d{4}$/, "a 555-01xx number is reserved for fiction");
  assert.match(section(d, "consultation").buttons.primary.link.value, /\.example$/);
});

// ---- Content: images, attorneys, text tokens ------------------------------

test("every photograph is a safe https address with descriptive alt text", () => {
  const d = legal();
  const photos = [];
  for (const s of d.sections) {
    if (s.props.imageUrl !== undefined) photos.push([s.id, s.props.imageUrl, s.props.photoAlt]);
    for (const n of [1, 2, 3]) {
      if (s.props[`member${n}Image`] !== undefined) photos.push([`${s.id}.member${n}`, s.props[`member${n}Image`], s.props[`member${n}Name`]]);
    }
  }
  assert.equal(photos.length, 7, "hero, firm, approach, contact and three attorney portraits");
  for (const [where, url, alt] of photos) {
    assert.equal(safeImageUrl(url), url, `${where} is a safe https address`);
    assert.ok((alt ?? "").length > 5, `${where} has alt text`);
  }
  for (const [where, , alt] of photos.filter((p) => !p[0].includes("member"))) {
    assert.ok(alt.length > 20, `${where} has a descriptive alt text`);
  }
  assert.equal(new Set(photos.map((p) => p[1])).size, photos.length, "no photograph is used twice");
});

test("three fictional attorneys fill the Team section's real fields, with names, roles and bios", () => {
  const team = section(legal(), "team");
  const fields = registry.getVariant("team", "three-cards").props.map((p) => p.key);
  for (const n of [1, 2, 3]) {
    for (const part of ["Image", "Name", "Role", "Bio"]) assert.ok(fields.includes(`member${n}${part}`), `schema has member${n}${part}`);
    assert.ok(team.props[`member${n}Name`].length > 3);
    assert.ok(team.props[`member${n}Role`].length > 3);
    assert.ok(team.props[`member${n}Bio`].length > 40, "a short biography");
  }
  const names = [1, 2, 3].map((n) => team.props[`member${n}Name`]);
  assert.equal(new Set(names).size, 3);
});

test("all text uses only the three brand tokens, and every token resolves", () => {
  const d = legal();
  const known = new Set(["name", "phone", "email"]);
  const texts = [...allText(d).map(([, v]) => v)];
  for (const page of Object.values(getSiteTemplate("legal").pages)) {
    texts.push(page.intro, ...page.sections.flatMap((s) => [s.heading, s.body]));
  }
  for (const text of texts) {
    for (const m of text.matchAll(/\{\{(\w+)\}\}/g)) assert.ok(known.has(m[1]), `unknown token {{${m[1]}}}`);
    assert.ok(!D.resolveTokens(text, d.brand).includes("{{"), `unresolved token in "${text}"`);
  }
  assert.equal(D.resolveTokens(section(d, "contact").props.row2Value, d.brand), "+1 (555) 014-8830");
  assert.equal(D.resolveTokens(section(d, "contact").props.row3Value, d.brand), "hello@halemercer.example");
});

// ---- Static pages --------------------------------------------------------

test("Privacy and Terms are static template pages, marked as demonstration content for review", () => {
  const pages = getSiteTemplate("legal").pages;
  assert.deepEqual(Object.keys(pages).sort(), ["privacy", "terms"]);
  for (const [name, page] of Object.entries(pages)) {
    assert.ok(page.title && page.eyebrow && page.intro, `${name} has its heading and introduction`);
    assert.match(page.reviewNote, /demonstration/i, `${name} says it is demonstration content`);
    assert.match(page.reviewNote, /not reviewed by a lawyer/i, `${name} says it has not been reviewed`);
    assert.ok(page.sections.length >= 5, `${name} has substance`);
    for (const s of page.sections) assert.ok(s.heading && s.body.length > 40, `${name}: ${s.heading}`);
  }
  assert.equal(pages.privacy.title, "Privacy Policy");
  assert.equal(pages.terms.title, "Terms of Use");
  const footer = section(legal(), "footer").props;
  assert.equal(footer.legalLink1, "Privacy Policy");
  assert.equal(footer.legalLink2, "Terms of Use");
});

test("the page content type stays text-only: Legal adds no section-based pages", () => {
  for (const page of Object.values(getSiteTemplate("legal").pages)) {
    assert.deepEqual(Object.keys(page).sort(), ["eyebrow", "intro", "lastUpdated", "reviewNote", "sections", "title"]);
  }
});

// ---- Theme, fonts and palette --------------------------------------------

test("the legal palette classes are applied to the site, and the other templates keep their own", () => {
  assert.equal(getThemeClass(legal()), "theme-light palette-hale-light font-display-serif");
  assert.equal(getThemeClass({ ...legal(), theme: "dark" }), "theme-dark palette-hale-dark font-display-serif");
  assert.equal(getThemeClass(smith()), "theme-light font-display-serif");
  assert.equal(getThemeClass(buildDocument("restaurant", "site_r")), "theme-light palette-ember-light font-display-sans");
});

const css = fs.readFileSync(path.join(__dirname, "..", "..", "src", "index.css"), "utf8");
const themeCss = fs.readFileSync(path.join(__dirname, "..", "..", "src", "ui", "theme.css"), "utf8");
/** The declarations of the rule whose selector list starts with `selector`. */
function ruleBody(selector) {
  const at = css.indexOf(selector);
  assert.ok(at >= 0, `index.css defines ${selector}`);
  const open = css.indexOf("{", at);
  return css.slice(open + 1, css.indexOf("}", open));
}
const hex = ([r, g, b]) => "#" + [r, g, b].map((n) => n.toString(16).padStart(2, "0")).join("");
function tokens(body) {
  const out = {};
  // Keys drop the "color-" prefix: "--color-surface-page" is read as "surface-page".
  for (const m of body.matchAll(/--color-([a-z0-9-]+):\s*rgb\((\d+) (\d+) (\d+)\)/g)) out[m[1]] = [+m[2], +m[3], +m[4]];
  return out;
}
const HALE = { light: tokens(ruleBody(".palette-hale-light,")), dark: tokens(ruleBody(".palette-hale-dark,")) };
const EMBER = { light: tokens(ruleBody(".palette-ember-light,")), dark: tokens(ruleBody(".palette-ember-dark,")) };

test("both Hale palettes exist, cover every token the Ember palette does, and nest like it", () => {
  for (const tone of ["light", "dark"]) {
    const missing = Object.keys(EMBER[tone]).filter((k) => !(k in HALE[tone]));
    assert.deepEqual(missing, [], `hale ${tone} sets every token ember ${tone} sets`);
  }
  // The same selector pattern as Ember, so contrast sections and inverse buttons take the matching half.
  assert.match(css, /\.palette-hale-light,\s*\.palette-hale-light \.theme-light,\s*\.palette-hale-dark \.theme-light \{/);
  assert.match(css, /\.palette-hale-dark,\s*\.palette-hale-dark \.theme-dark,\s*\.palette-hale-light \.theme-dark \{/);
});

test("the Hale palettes are navy, ivory and bronze, in the approved roles", () => {
  const { light, dark } = HALE;
  const [lr, lg, lb] = light["surface-page"];
  assert.ok(lr > 240 && lg > 238 && lb > 230 && lr >= lg && lg >= lb, "light page is warm ivory");
  const [nr, ng, nb] = light["surface-brand"];
  assert.ok(nb > nr && nb > ng && nr < 40 && ng < 50, "brand surface is deep navy");
  const [dr, dg, db] = dark["surface-page"];
  assert.ok(db > dr && db > dg && db < 60, "dark page is navy");
  const [br, bg, bb] = light["action-accent"];
  assert.ok(br > bg && bg > bb && br - bb > 50, "accent is bronze");
  assert.deepEqual(light["action-primary"], light["surface-brand"], "buttons are navy by default, not bronze");
});

test("text, bronze and button colours meet WCAG contrast in both tones", () => {
  // Text on a primary button is --color-text-on-brand, which no palette overrides: it is the theme's neutral-0.
  assert.match(themeCss, /--color-text-on-brand:\s*var\(--color-neutral-0\)/);
  assert.match(themeCss, /--color-neutral-0:\s*rgb\(255 255 255\)/);
  assert.ok(!/--color-text-on-brand/.test(ruleBody(".palette-hale-light,") + ruleBody(".palette-hale-dark,")), "the palettes leave it white");
  const WHITE = [255, 255, 255];
  const ratio = (a, b) => contrastRatio(hex(a), hex(b));
  const failures = [];
  const need = (tone, label, a, b, min) => {
    const r = ratio(a, b);
    if (r < min) failures.push(`${tone}: ${label} ${r.toFixed(2)} < ${min}`);
  };
  for (const tone of ["light", "dark"]) {
    const t = HALE[tone];
    for (const surface of ["surface-page", "surface-subtle", "surface-muted", "surface-accent-subtle"]) {
      for (const text of ["text-primary", "text-secondary", "text-muted", "text-link"]) {
        need(tone, `${text} on ${surface}`, t[text], t[surface], 4.5);
      }
    }
    need(tone, "text-inverse on surface-brand", t["text-inverse"], t["surface-brand"], 4.5);
    need(tone, "text-inverse-secondary on surface-brand", t["text-inverse-secondary"], t["surface-brand"], 4.5);
    need(tone, "white text on primary button", WHITE, t["action-primary"], 4.5);
    need(tone, "text on accent fill", t["text-on-accent"], t["action-accent"], 4.5);
    need(tone, "bronze accent used as text on the page", t["action-accent"], t["surface-page"], 4.5);
    need(tone, "link-inverse on inverse surface", t["text-link-inverse"], t["surface-inverse"], 4.5);
    need(tone, "primary button against the page", t["action-primary"], t["surface-page"], 3);
    need(tone, "focus ring against the page", t["focus-ring"], t["surface-page"], 3);
    need(tone, "strong border against the page", t["border-strong"], t["surface-page"], 3);
  }
  assert.deepEqual(failures, [], failures.join("\n"));
});

// ---- Layouts, variants and editing ---------------------------------------

test("every starter-copy key names a real layout and fields that layout has", () => {
  const defaults = getSiteTemplate("legal").variantDefaults;
  for (const [key, props] of Object.entries(defaults)) {
    const [type, variant] = key.split("/");
    const v = registry.getVariant(type, variant);
    assert.ok(v, `${key} is a real layout`);
    const fields = v.props.map((p) => p.key);
    assert.deepEqual(Object.keys(props).filter((k) => !fields.includes(k)), [], `${key} only sets fields the layout has`);
  }
  assert.equal(templateVariantDefaults("legal", "hero", "split-form").formTitle, "Request a consultation");
});

test("layouts with legal starter copy can be added or switched to and arrive usable", () => {
  const optional = new Set(["photoAlt", "secondaryLabel", "linkLabel"]);
  const base = legal();
  const defaults = Object.keys(getSiteTemplate("legal").variantDefaults);
  for (const [type, spec] of Object.entries(registry.SECTION_REGISTRY)) {
    if (D.FIXED_TYPES.includes(type)) continue;
    const present = base.sections.find((s) => s.type === type);
    // Statistics, menu and gallery have no starter copy on purpose (no figures to quote, no dishes to list).
    if (!present && !defaults.some((k) => k.startsWith(type + "/"))) continue;
    for (const v of spec.variants) {
      const added = D.addSection(base, type, v.id);
      const a = added.sections[added.sections.length - 2];
      assert.equal(a.type, type, `${type}/${v.id} is added above the footer`);
      const switched = present ? D.changeVariant(base, present.id, v.id).sections.find((s) => s.id === present.id) : null;
      for (const s of [a, switched].filter(Boolean)) {
        const empty = v.props.filter((p) => !optional.has(p.key) && (s.props[p.key] ?? "") === "").map((p) => p.key);
        assert.deepEqual(empty, [], `${type}/${v.id} has empty fields`);
      }
      assert.ok(D.parseSiteDocument(clone(added)).ok, `${type}/${v.id} is a valid document`);
    }
  }
});

test("switching the practice areas to another layout keeps their names, and Pitch Mode keeps working", () => {
  let d = legal();
  d = D.changeVariant(d, "practice", "three-cards");
  assert.equal(section(d, "practice").props.card1Title, "Business & Commercial");
  assert.equal(section(d, "practice").props.card3Title, "Real Estate");
  assert.equal(D.getPitchState(d, "service2").bound, true);
  d = D.changeVariant(d, "practice", "split-list");
  assert.equal(section(d, "practice").props.item1, "Business & Commercial");
  d = D.changeVariant(d, "practice", "six-cards");
  assert.equal(D.getPitch(d, "service1"), "Business & Commercial");
  assert.ok(D.parseSiteDocument(clone(d)).ok);
});

test("Build Mode: sections add, duplicate, delete and reorder, keeping the header, hero and footer in place", () => {
  let d = legal();
  d = D.duplicateSection(d, "team");
  const copy = d.sections.find((s, i) => i > 0 && d.sections[i - 1].id === "team");
  assert.ok(copy && copy.id !== "team" && copy.type === "team");
  d = D.updateSectionProp(d, copy.id, "member1Name", "Copy only");
  assert.equal(section(d, "team").props.member1Name, "Julian Hale", "the original keeps its own content");
  assert.equal(D.removeSection(d, "hero"), d, "the hero is required and cannot be removed");
  d = D.removeSection(d, copy.id);
  d = D.moveSectionTo(d, "consultation", 3);
  assert.equal(d.sections[0].type, "header");
  assert.equal(d.sections[d.sections.length - 1].type, "footer");
  assert.ok(D.parseSiteDocument(clone(d)).ok);
});

test("Build Mode edits: attorney text and photo, practice areas, office details, alt text, buttons and section style", () => {
  let d = legal();
  d = D.updateSectionProp(d, "team", "member2Bio", "A new biography.");
  d = D.updateSectionProp(d, "team", "member2Image", "https://example.com/portrait.jpg");
  d = D.updateSectionProp(d, "practice", "card4Title", "Tax");
  d = D.updateSectionProp(d, "contact", "row4Value", "By appointment");
  d = D.updateSectionProp(d, "hero", "photoAlt", "A new description of the photograph");
  assert.equal(section(d, "team").props.member2Bio, "A new biography.");
  assert.equal(section(d, "practice").props.card4Title, "Tax");
  assert.equal(section(d, "contact").props.row4Value, "By appointment");
  d = D.setButton(d, "hero", "primary", { shape: "pill", style: "soft" });
  assert.deepEqual(section(d, "hero").buttons.primary, { style: "soft", shape: "pill", link: { type: "section", value: "consultation" } });
  d = D.setButton(d, "consultation", "primary", { link: { type: "url", value: "https://booking.example/hale" } });
  assert.equal(section(d, "consultation").buttons.primary.link.type, "url");
  d = D.setSectionStyle(d, "firm", { tone: "soft", spacing: "roomy" });
  assert.deepEqual(section(d, "firm").style, { tone: "soft", spacing: "roomy" });
  assert.ok(D.parseSiteDocument(clone(d)).ok);
});

test("unsafe destinations set in Build Mode resolve to nothing, so the button stays inert", () => {
  const d = legal();
  const ids = d.sections.map((s) => s.id);
  const js = D.setButton(d, "consultation", "primary", { link: { type: "url", value: "javascript:alert(1)" } });
  assert.equal(B.resolveDestination(section(js, "consultation").buttons.primary.link, ids), null);
  const dangling = D.setButton(d, "header", "cta", { link: { type: "section", value: "no-such-section" } });
  assert.equal(B.resolveDestination(section(dangling, "header").buttons.cta.link, ids), null);
});

test("theme controls work on a legal website: light and dark, heading font, brand preset and its removal", () => {
  let d = legal();
  d = D.setTheme(d, "dark");
  assert.equal(getThemeClass(d), "theme-dark palette-hale-dark font-display-serif");
  d = D.setTheme(d, "light");
  d = D.setHeadingFont(d, "sans");
  assert.equal(getThemeClass(d), "theme-light palette-hale-light font-display-sans");
  d = D.setHeadingFont(d, undefined);
  assert.equal(getThemeClass(d), "theme-light palette-hale-light font-display-serif");
  d = D.selectBrandPreset(d, "plain-light");
  assert.ok(d.brandTheme, "a brand preset can be chosen over the template palette");
  assert.ok(getThemeClass(d).includes("brand-theme") && !getThemeClass(d).includes("palette-hale"), "a brand theme replaces the palette");
  d = D.clearBrandTheme(d);
  assert.equal(getThemeClass(d), "theme-light palette-hale-light font-display-serif", "clearing it restores the template palette");
  assert.ok(D.parseSiteDocument(clone(d)).ok);
});

test("undo and redo across legal edits in both modes", () => {
  let h = H.createHistory(legal());
  const start = clone(h.present);
  h = H.commitHistory(h, (d) => D.setPitch(d, "headline", "A new headline"));
  h = H.commitHistory(h, (d) => D.updateSectionProp(d, "team", "member1Role", "Senior Partner"));
  h = H.commitHistory(h, (d) => D.setButton(d, "hero", "secondary", { size: "small" }));
  h = H.commitHistory(h, (d) => D.setSectionStyle(d, "practice", { tone: "muted" }));
  const end = clone(h.present);
  h = H.undoHistory(H.undoHistory(H.undoHistory(H.undoHistory(h))));
  assert.deepEqual(clone(h.present), start);
  h = H.redoHistory(H.redoHistory(H.redoHistory(H.redoHistory(h))));
  assert.deepEqual(clone(h.present), end);
});

test("resetting the practice areas returns them to the template copy", () => {
  let d = legal();
  d = D.updateSectionProp(d, "practice", "card1Title", "Changed");
  d = D.resetSection(d, "practice");
  assert.equal(section(d, "practice").props.card1Title, "Business & Commercial");
});

// ---- Persistence and independence ----------------------------------------

test("a legal website survives save and reload with its buttons, style and edits intact", () => {
  const store = memoryStore();
  let d = legal("site_legal_persist");
  d = D.setButton(d, "hero", "primary", { shape: "pill", color: "custom", customColor: "#7a5426" });
  d = D.updateSectionProp(d, "team", "member3Name", "Alex Ward");
  d = D.setSectionStyle(d, "approach", { tone: "contrast", spacing: "spacious" });
  d = D.setTheme(d, "dark");
  assert.equal(saveWebsite(store, d.websiteId, d).ok, true);
  const loaded = loadWebsite(store, d.websiteId);
  assert.equal(loaded.kind, "ok");
  assert.deepEqual(clone(loaded.doc), clone(d));
});

test("websites created from the legal template are independent of each other and of other templates", () => {
  const store = memoryStore();
  const a = createWebsite(store, "legal");
  const b = createWebsite(store, "legal");
  const s = createWebsite(store, "smithdental");
  const r = createWebsite(store, "restaurant");
  assert.equal(a.ok && b.ok && s.ok && r.ok, true);
  assert.notEqual(a.websiteId, b.websiteId);
  assert.equal(saveWebsite(store, a.websiteId, D.updateSectionProp(a.doc, "hero", "heading", "Only in A")).ok, true);
  assert.equal(section(loadWebsite(store, b.websiteId).doc, "hero").props.heading, "Considered counsel, plainly spoken");
  assert.equal(section(loadWebsite(store, a.websiteId).doc, "hero").props.heading, "Only in A");
  assert.equal(loadWebsite(store, s.websiteId).doc.templateId, "smithdental");
  assert.equal(loadWebsite(store, r.websiteId).doc.templateId, "restaurant");
  assert.deepEqual(loadWebsite(store, s.websiteId).doc.sections, s.doc.sections, "Smith Dental content is untouched");
  assert.deepEqual(loadWebsite(store, r.websiteId).doc.sections, r.doc.sections, "Restaurant content is untouched");
});

test("salvage of a damaged legal website keeps its legal sections, style and buttons", () => {
  let d = legal("site_legal_salvage");
  d = D.setButton(d, "hero", "primary", { shape: "pill" });
  const raw = clone(d);
  raw.sections.find((s) => s.id === "practice").props.card1Title = 42;
  const out = salvageSiteDocument(JSON.stringify(raw), "site_legal_salvage2");
  assert.ok(out.ok);
  assert.equal(out.doc.templateId, "legal");
  assert.equal(section(out.doc, "hero").buttons.primary.shape, "pill");
  assert.equal(section(out.doc, "approach").style.tone, "contrast");
  assert.equal(section(out.doc, "practice").props.card1Title, "Business & Commercial", "a bad field is refilled from the template");
});

test("Smith Dental's template document is unchanged from its golden copy", () => {
  const golden = JSON.parse(fs.readFileSync(path.join(__dirname, "fixtures", "smithdental-template.json"), "utf8"));
  assert.deepEqual(clone(smith("site_fixture")), golden);
});

test("the engine and Build Mode name no law firm: Legal stays a template, not an assumption", () => {
  const root = path.join(__dirname, "..", "..", "src", "site");
  const files = [
    ...fs.readdirSync(root).filter((f) => /\.(ts|tsx)$/.test(f)).map((f) => path.join(root, f)),
    ...fs.readdirSync(path.join(root, "editor")).filter((f) => /\.(ts|tsx)$/.test(f)).map((f) => path.join(root, "editor", f)),
  ];
  for (const f of files) {
    const text = fs.readFileSync(f, "utf8");
    assert.ok(!/\bhale\b|mercer|palette-hale/i.test(text), `${path.basename(f)} names the legal template`);
  }
});
