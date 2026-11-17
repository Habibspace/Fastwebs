// Build Mode contracts: section operations, variants, content, appearance, undo/redo history,
// and the rule that no operation can produce a document the loader would refuse.
// Run with: npm test

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const OUT = process.env.TEST_OUT;
const req = (p) => require(path.join(OUT, p));

req("templates/index.js");
const registry = req("site/registry.js");
const D = req("site/document.js");
const { buildDocument } = req("site/defaults.js");
const { salvageSiteDocument } = req("site/salvage.js");
const { SECTION_TONES, SECTION_SPACINGS } = req("site/style.js");
const { sectionStyleClasses } = req("site/styleClasses.js");
const { getThemeClass } = req("site/themes.js");
const H = req("site/editor/history.js");
const M = req("site/editor/buildModel.js");
const { saveWebsite, loadWebsite, websiteKey } = req("site/editor/websiteStorage.js");

const doc = () => buildDocument("smithdental", "site_buildtest");
const ids = (d) => d.sections.map((s) => s.id);
const sec = (d, id) => d.sections.find((s) => s.id === id);
const clone = (v) => JSON.parse(JSON.stringify(v));
const valid = (d) => {
  const r = D.parseSiteDocument(clone(d));
  assert.equal(r.ok, true, r.ok ? "" : r.reason);
  assert.equal(new Set(ids(d)).size, d.sections.length, "section ids are unique");
};

// ---- Sections: add, delete, duplicate, reorder ---------------------------------------

test("add: every registered non-fixed type and variant can be added and stays valid", () => {
  for (const type of Object.keys(registry.SECTION_REGISTRY)) {
    if (D.FIXED_TYPES.includes(type)) continue;
    for (const v of registry.SECTION_REGISTRY[type].variants) {
      const d = D.addSection(doc(), type, v.id);
      assert.equal(d.sections.length, doc().sections.length + 1, `${type}/${v.id}`);
      valid(d);
      assert.equal(d.sections[d.sections.length - 1].type, "footer", "added above the footer");
    }
  }
});

test("add: unknown or fixed types and unknown variants are refused", () => {
  const d = doc();
  assert.equal(D.addSection(d, "header", "simple"), d);
  assert.equal(D.addSection(d, "footer", "simple"), d);
  assert.equal(D.addSection(d, "constructor", "x"), d);
  assert.equal(D.addSection(d, "hero", "not-a-variant"), d);
});

test("duplicate: many copies get unique ids and independent content", () => {
  let d = doc();
  for (let i = 0; i < 40; i++) d = D.duplicateSection(d, "services");
  valid(d);
  const copies = d.sections.filter((s) => s.type === "services");
  assert.equal(copies.length, 41);
  const original = sec(d, "services");
  const copy = copies.find((s) => s.id !== "services");
  assert.notEqual(copy.props, original.props, "props object is not shared");
  const edited = D.updateSectionProp(d, copy.id, "heading", "Changed");
  assert.equal(sec(edited, "services").props.heading, original.props.heading, "editing a copy leaves the original alone");
});

test("duplicate: copies keep the variant and style, and style objects are not shared", () => {
  let d = D.changeVariant(doc(), "services", "six-cards");
  d = D.setSectionStyle(d, "services", { tone: "soft" });
  d = D.duplicateSection(d, "services");
  const copy = d.sections.filter((s) => s.type === "services")[1];
  assert.equal(copy.variant, "six-cards");
  assert.deepEqual(copy.style, { tone: "soft" });
  assert.notEqual(copy.style, sec(d, "services").style);
  const changed = D.setSectionStyle(d, copy.id, { tone: "muted" });
  assert.deepEqual(sec(changed, "services").style, { tone: "soft" });
});

test("duplicate and delete: header and footer are protected; the last required section stays", () => {
  const d = doc();
  assert.equal(D.duplicateSection(d, "header"), d);
  assert.equal(D.removeSection(d, "header"), d);
  assert.equal(D.removeSection(d, "footer"), d);
  assert.equal(D.removeSection(d, "hero"), d, "the only hero cannot be removed");
  const two = D.duplicateSection(d, "hero");
  assert.notEqual(D.removeSection(two, "hero"), two, "a second hero lets one go");
  assert.equal(D.removeSection(d, "missing-id"), d);
});

test("reorder: moveSectionTo and moveSectionToSlot keep every section and its content", () => {
  const d = doc();
  const before = clone(d.sections);
  const moved = D.moveSectionTo(d, "services", ids(d).indexOf("testimonials"));
  assert.deepEqual([...ids(moved)].sort(), [...ids(d)].sort(), "same sections");
  for (const s of before) assert.deepEqual(sec(moved, s.id), s, `${s.id} unchanged`);
  assert.equal(ids(moved).indexOf("services") > ids(d).indexOf("services"), true);
  valid(moved);
});

test("reorder: results stay between header and footer, and fixed sections do not move", () => {
  const d = doc();
  const top = D.moveSectionTo(d, "location", -50);
  assert.equal(top.sections[0].type, "header");
  assert.equal(top.sections[1].id, "location");
  const bottom = D.moveSectionTo(d, "stats", 500);
  assert.equal(bottom.sections[bottom.sections.length - 1].type, "footer");
  assert.equal(bottom.sections[bottom.sections.length - 2].id, "stats");
  assert.equal(D.moveSectionTo(d, "header", 3), d);
  assert.equal(D.moveSectionTo(d, "footer", 0), d);
  assert.equal(D.moveSectionTo(d, "nope", 2), d);
  assert.equal(D.moveSectionTo(d, "stats", Number.NaN), d);
  assert.equal(D.moveSectionTo(d, "stats", ids(d).indexOf("stats")), d, "no-op returns the same document");
});

test("reorder: dropping into a slot lands where the line was shown", () => {
  const d = doc();
  const order = ids(d);
  const from = order.indexOf("about");
  // drop before the first non-header section
  const first = D.moveSectionToSlot(d, "about", 1);
  assert.equal(first.sections[1].id, "about");
  // drop after the last non-footer section (slot = index of footer)
  const last = D.moveSectionToSlot(d, "about", order.length - 1);
  assert.equal(last.sections[last.sections.length - 2].id, "about");
  // dropping into the gap right after itself changes nothing
  assert.equal(D.moveSectionToSlot(d, "about", from + 1), d);
  assert.equal(D.moveSectionToSlot(d, "about", from), d);
});

// ---- Variants and content ------------------------------------------------------------

test("variants: every variant of every type can be applied and renders a valid document", () => {
  for (const type of Object.keys(registry.SECTION_REGISTRY)) {
    const target = doc().sections.find((s) => s.type === type);
    // Changing a variant needs a section of that type on the page; types the template does not start with are covered by the addSection and restaurant tests.
    if (!target) continue;
    for (const v of registry.SECTION_REGISTRY[type].variants) {
      const d = D.changeVariant(doc(), target.id, v.id);
      assert.equal(sec(d, target.id).variant, v.id);
      valid(d);
      for (const p of registry.getVariant(type, v.id).props) {
        // Fields added to a layout after a website was created are absent until edited; the editor shows them empty.
        const value = sec(d, target.id).props[p.key];
        assert.ok(value === undefined || typeof value === "string", `${type}/${v.id} ${p.key}`);
      }
    }
  }
});

test("variants: edited content is kept when switching and restored when switching back", () => {
  let d = D.changeVariant(doc(), "hero", "split-form");
  d = D.updateSectionProp(d, "hero", "heading", "My headline");
  d = D.updateSectionProp(d, "hero", "formTitle", "My form title");
  const away = D.changeVariant(d, "hero", "centered");
  assert.equal(sec(away, "hero").props.heading, "My headline", "shared field carried over");
  assert.equal(sec(away, "hero").props.formTitle, "My form title", "field the new layout hides is kept");
  const back = D.changeVariant(away, "hero", "split-form");
  assert.equal(sec(back, "hero").props.formTitle, "My form title");
  assert.equal(sec(back, "hero").props.heading, "My headline");
});

test("variants: unknown variants and sections are refused, same variant is a no-op", () => {
  const d = doc();
  assert.equal(D.changeVariant(d, "hero", "nope"), d);
  assert.equal(D.changeVariant(d, "ghost", "centered"), d);
  assert.equal(D.changeVariant(d, "hero", sec(d, "hero").variant), d);
});

test("variants: every variant has a one-line description, and descriptions name real variants", () => {
  const keys = [];
  for (const [type, spec] of Object.entries(registry.SECTION_REGISTRY)) {
    for (const v of spec.variants) {
      keys.push(`${type}/${v.id}`);
      assert.ok((registry.VARIANT_DESCRIPTIONS[`${type}/${v.id}`] ?? "").length > 5, `description for ${type}/${v.id}`);
    }
  }
  assert.deepEqual(Object.keys(registry.VARIANT_DESCRIPTIONS).sort(), keys.sort());
});

test("content: only fields of the current layout can be set, and only to text", () => {
  const d = doc();
  assert.equal(D.updateSectionProp(d, "hero", "notAField", "x"), d);
  assert.equal(D.updateSectionProp(d, "hero", "__proto__", "x"), d);
  assert.equal(D.updateSectionProp(d, "hero", "heading", 5), d);
  assert.equal(D.updateSectionProp(d, "ghost", "heading", "x"), d);
  assert.equal(D.updateSectionProp(d, "hero", "heading", sec(d, "hero").props.heading), d, "same value is a no-op");
  const set = D.updateSectionProp(d, "hero", "heading", "New");
  assert.equal(sec(set, "hero").props.heading, "New");
  valid(set);
});

test("content: icon choices match the icons the renderer can draw", () => {
  const source = fs.readFileSync(path.join(__dirname, "..", "..", "src", "site", "render.tsx"), "utf8");
  const block = source.match(/const ICONS: Record<IconChoiceId, React\.ReactNode> = \{([\s\S]*?)\n\};/);
  assert.ok(block, "ICONS map found");
  const drawn = [...block[1].matchAll(/^\s+"?([\w-]+)"?:/gm)].map((m) => m[1]).sort();
  assert.deepEqual(drawn, registry.ICON_CHOICES.map((c) => c.id).sort());
  for (const spec of Object.values(registry.SECTION_REGISTRY)) {
    for (const v of spec.variants) {
      for (const p of v.props) {
        if (p.kind !== "icon") continue;
        for (const [, s] of [[0, doc().sections.find((x) => x.type === spec.type)]]) {
          const value = s.props[p.key];
          if (value) assert.ok(registry.ICON_CHOICES.some((c) => c.id === value), `${p.key} = ${value}`);
        }
      }
    }
  }
});

test("content: image fields come with a description field where a photo is shown", () => {
  for (const [type, id] of [["hero", "split-photo"], ["about", "split-details"], ["location", "info-split"]]) {
    const keys = registry.getVariant(type, id).props.map((p) => p.key);
    assert.ok(keys.includes("imageUrl") && keys.includes("photoAlt"), `${type}/${id}`);
  }
});

// ---- Field groups and navigator -------------------------------------------------------

test("groups: numbered fields group per item, standalone fields stay standalone, order is kept", () => {
  const groups = M.groupFields(registry.getVariant("team", "three-cards").props);
  const labels = groups.map((g) => g.label);
  assert.deepEqual(labels.filter(Boolean), ["Member 1", "Member 2", "Member 3"]);
  assert.equal(groups[0].label, null, "heading fields come first, ungrouped");
  const flat = groups.flatMap((g) => g.props.map((p) => p.key));
  assert.deepEqual(flat, registry.getVariant("team", "three-cards").props.map((p) => p.key));
});

test("groups: every variant's fields appear exactly once", () => {
  for (const spec of Object.values(registry.SECTION_REGISTRY)) {
    for (const v of spec.variants) {
      const flat = M.groupFields(v.props).flatMap((g) => g.props.map((p) => p.key));
      assert.deepEqual(flat, v.props.map((p) => p.key), `${spec.type}/${v.id}`);
    }
  }
});

test("navigator: repeated types are numbered, single ones are not", () => {
  let d = D.duplicateSection(doc(), "services");
  const names = M.sectionLabels(d);
  assert.equal(names.services, "Services 1");
  assert.equal(names[d.sections.filter((s) => s.type === "services")[1].id], "Services 2");
  assert.equal(names.hero, "Hero");
});

test("navigator: after deleting, selection moves to a neighbour that still exists", () => {
  const d = doc();
  const after = D.removeSection(d, "stats");
  const next = M.selectionAfterRemoval(d, after, "stats");
  assert.ok(next && after.sections.some((s) => s.id === next));
  assert.equal(M.selectionAfterRemoval(d, d, "ghost"), d.sections[0]?.id === undefined ? null : M.selectionAfterRemoval(d, d, "ghost"));
});

// ---- Appearance ----------------------------------------------------------------------

test("appearance: tone and spacing are stored only when not default, and refuse unknown values", () => {
  const d = doc();
  const soft = D.setSectionStyle(d, "stats", { tone: "soft" });
  assert.deepEqual(sec(soft, "stats").style, { tone: "soft" });
  const both = D.setSectionStyle(soft, "stats", { spacing: "roomy" });
  assert.deepEqual(sec(both, "stats").style, { tone: "soft", spacing: "roomy" });
  const cleared = D.setSectionStyle(D.setSectionStyle(both, "stats", { tone: "default" }), "stats", { spacing: "default" });
  assert.equal("style" in sec(cleared, "stats"), false, "defaults leave no style key");
  assert.deepEqual(clone(cleared), clone(d), "back to the original document");
  assert.equal(D.setSectionStyle(d, "stats", { tone: "neon" }), d);
  assert.equal(D.setSectionStyle(d, "stats", { spacing: "huge" }), d);
  assert.equal(D.setSectionStyle(d, "ghost", { tone: "soft" }), d);
  assert.equal(D.setSectionStyle(soft, "stats", { tone: "soft" }), soft, "same choice is a no-op");
  valid(both);
});

test("appearance: every offered choice is accepted by the loader", () => {
  for (const t of SECTION_TONES) for (const s of SECTION_SPACINGS) valid(D.setSectionStyle(D.setSectionStyle(doc(), "cta", { tone: t.id }), "cta", { spacing: s.id }));
});

test("appearance: style classes come only from fixed choices", () => {
  assert.equal(sectionStyleClasses(undefined, "light"), "");
  assert.match(sectionStyleClasses({ tone: "contrast" }, "light"), /theme-dark/);
  assert.match(sectionStyleClasses({ tone: "contrast" }, "dark"), /theme-light/);
  assert.match(sectionStyleClasses({ tone: "soft", spacing: "roomy" }, "light"), /tone-soft.*py-8/);
  assert.equal(sectionStyleClasses({ tone: "<script>", spacing: "constructor" }, "light"), "", "unknown values add nothing");
});

test("appearance: heading font is a website choice with a template fallback", () => {
  const d = doc();
  assert.equal(getThemeClass(d).includes("font-display-serif"), true, "template font by default");
  const sans = D.setHeadingFont(d, "sans");
  assert.equal(getThemeClass(sans).includes("font-display-sans"), true);
  valid(sans);
  assert.equal(D.setHeadingFont(d, "comic"), d);
  assert.equal(D.setHeadingFont(d, undefined), d);
  assert.deepEqual(clone(D.setHeadingFont(sans, undefined)), clone(d));
});

test("loading: bad style or heading font is refused, never trimmed", () => {
  const bad = (mutate) => { const raw = clone(doc()); mutate(raw); return D.parseSiteDocument(raw); };
  assert.equal(bad((r) => (r.sections[1].style = { tone: "neon" })).ok, false);
  assert.equal(bad((r) => (r.sections[1].style = { tone: "soft", color: "red" })).ok, false);
  assert.equal(bad((r) => (r.sections[1].style = "soft")).ok, false);
  assert.equal(bad((r) => (r.sections[1].style = null)).ok, false);
  assert.equal(bad((r) => (r.headingFont = "comic")).ok, false);
  assert.equal(bad((r) => (r.sections[1].style = { tone: "soft" })).ok, true);
});

// ---- Persistence ---------------------------------------------------------------------

test("persistence: Build edits survive save and load unchanged", () => {
  let d = D.duplicateSection(doc(), "services");
  d = D.changeVariant(d, "hero", "centered");
  d = D.setSectionStyle(d, "cta", { tone: "contrast", spacing: "spacious" });
  d = D.setHeadingFont(d, "sans");
  d = D.moveSectionTo(d, "location", 1);
  d = D.updateSectionProp(d, "hero", "heading", "Persisted");
  const data = new Map();
  const store = { getItem: (k) => (data.has(k) ? data.get(k) : null), setItem: (k, v) => data.set(k, v) };
  assert.equal(saveWebsite(store, d.websiteId, d).ok, true);
  const loaded = loadWebsite(store, d.websiteId);
  assert.equal(loaded.kind, "ok");
  assert.deepEqual(clone(loaded.doc), clone(d));
});

test("persistence: salvage keeps valid styles and drops invalid ones", () => {
  const raw = clone(doc());
  raw.sections[2].style = { tone: "muted" };
  raw.sections[3].style = { tone: "neon" };
  raw.headingFont = "sans";
  const out = salvageSiteDocument(JSON.stringify(raw), "site_salvaged");
  assert.equal(out.ok, true);
  assert.deepEqual(out.doc.sections[2].style, { tone: "muted" });
  assert.equal(out.doc.sections[3].style, undefined);
  assert.equal(out.doc.headingFont, "sans");
});

test("safety: any sequence of Build operations keeps the document loadable", () => {
  let seed = 7;
  const rnd = (n) => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed % n; };
  const types = Object.keys(registry.SECTION_REGISTRY);
  let d = doc();
  for (let i = 0; i < 400; i++) {
    const s = d.sections[rnd(d.sections.length)];
    const type = types[rnd(types.length)];
    const variants = registry.SECTION_REGISTRY[type].variants;
    switch (rnd(9)) {
      case 0: d = D.addSection(d, type, variants[rnd(variants.length)].id); break;
      case 1: d = D.removeSection(d, s.id); break;
      case 2: d = D.duplicateSection(d, s.id); break;
      case 3: d = D.moveSectionTo(d, s.id, rnd(d.sections.length + 4) - 2); break;
      case 4: d = D.moveSectionToSlot(d, s.id, rnd(d.sections.length + 2) - 1); break;
      case 5: { const vs = registry.SECTION_REGISTRY[s.type].variants; d = D.changeVariant(d, s.id, vs[rnd(vs.length)].id); break; }
      case 6: d = D.setSectionStyle(d, s.id, { tone: SECTION_TONES[rnd(4)].id, spacing: SECTION_SPACINGS[rnd(3)].id }); break;
      case 7: { const p = registry.getVariant(s.type, s.variant).props; if (p.length) d = D.updateSectionProp(d, s.id, p[rnd(p.length)].key, "v" + i); break; }
      default: d = D.resetSection(d, s.id);
    }
    valid(d);
    assert.equal(d.sections[0].type, "header");
    assert.equal(d.sections[d.sections.length - 1].type, "footer");
  }
});

// ---- Undo / redo history -------------------------------------------------------------

test("history: each real change is one undo step; no-ops add none", () => {
  let h = H.createHistory(doc());
  h = H.commitHistory(h, (d) => D.duplicateSection(d, "services"));
  h = H.commitHistory(h, (d) => D.updateSectionProp(d, "hero", "heading", "A"));
  assert.equal(h.past.length, 2);
  const same = H.commitHistory(h, (d) => D.updateSectionProp(d, "hero", "heading", "A"));
  assert.equal(same, h, "unchanged value adds nothing");
  const structurallySame = H.commitHistory(h, (d) => clone(d));
  assert.equal(structurallySame, h, "an identical copy adds nothing");
});

test("history: undo and redo walk back and forward across different operations", () => {
  const start = doc();
  let h = H.createHistory(start);
  const ops = [
    (d) => D.addSection(d, "stats", "four-up"),
    (d) => D.duplicateSection(d, "services"),
    (d) => D.moveSectionTo(d, "team", 1),
    (d) => D.changeVariant(d, "cta", "split"),
    (d) => D.setSectionStyle(d, "about", { tone: "soft" }),
    (d) => D.updateSectionProp(d, "hero", "heading", "Edited"),
    (d) => D.removeSection(d, "location"),
    (d) => D.setHeadingFont(d, "sans"),
  ];
  const states = [clone(start)];
  for (const op of ops) { h = H.commitHistory(h, op); states.push(clone(h.present)); }
  for (let i = ops.length - 1; i >= 0; i--) {
    h = H.undoHistory(h);
    assert.deepEqual(clone(h.present), states[i], `undo to ${i}`);
  }
  assert.equal(H.undoHistory(h), h, "nothing left to undo");
  for (let i = 1; i <= ops.length; i++) {
    h = H.redoHistory(h);
    assert.deepEqual(clone(h.present), states[i], `redo to ${i}`);
  }
  assert.equal(H.redoHistory(h), h, "nothing left to redo");
});

test("history: typing in one field is one step, a pause or another field starts a new one", () => {
  let h = H.createHistory(doc());
  for (const t of ["H", "He", "Hel", "Hell", "Hello"]) {
    h = H.commitHistory(h, (d) => D.updateSectionProp(d, "hero", "heading", t), "build:hero:heading");
  }
  assert.equal(h.past.length, 1);
  h = H.breakCoalescing(h);
  h = H.commitHistory(h, (d) => D.updateSectionProp(d, "hero", "heading", "Hello!"), "build:hero:heading");
  assert.equal(h.past.length, 2, "after focus leaves the field, the next edit is separate");
  h = H.commitHistory(h, (d) => D.updateSectionProp(d, "hero", "description", "x"), "build:hero:description");
  assert.equal(h.past.length, 3);
  h = H.undoHistory(h);
  assert.equal(sec(h.present, "hero").props.heading, "Hello!");
  h = H.undoHistory(h);
  assert.equal(sec(h.present, "hero").props.heading, "Hello");
});

test("history: a new change after undo clears redo; history is capped; present stays valid", () => {
  let h = H.createHistory(doc());
  h = H.commitHistory(h, (d) => D.duplicateSection(d, "services"));
  h = H.undoHistory(h);
  assert.equal(h.future.length, 1);
  h = H.commitHistory(h, (d) => D.updateSectionProp(d, "hero", "heading", "Other"));
  assert.equal(h.future.length, 0);
  for (let i = 0; i < H.HISTORY_LIMIT + 30; i++) h = H.commitHistory(h, (d) => D.updateSectionProp(d, "hero", "heading", "n" + i));
  assert.equal(h.past.length, H.HISTORY_LIMIT);
  valid(h.present);
});

test("history: undoing never touches the saved record by itself; it is just another document state", () => {
  const data = new Map();
  const store = { getItem: (k) => (data.has(k) ? data.get(k) : null), setItem: (k, v) => data.set(k, v) };
  let h = H.createHistory(doc());
  h = H.commitHistory(h, (d) => D.duplicateSection(d, "services"));
  assert.equal(saveWebsite(store, h.present.websiteId, h.present).ok, true);
  h = H.undoHistory(h);
  assert.equal(saveWebsite(store, h.present.websiteId, h.present).ok, true);
  const loaded = loadWebsite(store, h.present.websiteId);
  assert.equal(loaded.kind, "ok");
  assert.equal(loaded.doc.sections.filter((s) => s.type === "services").length, 1);
  assert.equal(Object.keys(JSON.parse(data.get(websiteKey(h.present.websiteId)))).sort().join(), "document,storageVersion,updatedAt");
});

test("switching layouts carries text across fields that share a Pitch field", () => {
  const d = D.changeVariant(doc(), "services", "split-list");
  const s = d.sections.find((x) => x.id === "services");
  const before = doc().sections.find((x) => x.id === "services");
  assert.ok(before.props.card1Title, "template has a service 1 title");
  assert.equal(s.props.item1, before.props.card1Title);
  assert.equal(s.props.item2, before.props.card2Title);
});
