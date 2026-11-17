// Button system contracts: one definition shared by every layout, validated like the rest of the
// document, undoable, persistent, and safe. Run with: npm test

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
const { buildDocument } = req("site/defaults.js");
const { salvageSiteDocument } = req("site/salvage.js");
const H = req("site/editor/history.js");
const { saveWebsite, loadWebsite } = req("site/editor/websiteStorage.js");

const doc = () => buildDocument("smithdental", "site_buttontest");
const smithTemplate = req("site/template.js").getSiteTemplate("smithdental");
const clone = (v) => JSON.parse(JSON.stringify(v));
const section = (d, id) => d.sections.find((s) => s.id === id);
const withHero = (variant) => D.changeVariant(doc(), "hero", variant);

test("every declared button slot and group is consistent with its layout", () => {
  let slots = 0;
  for (const spec of Object.values(registry.SECTION_REGISTRY)) {
    for (const v of spec.variants) {
      const ids = new Set();
      for (const s of v.buttons ?? []) {
        slots++;
        assert.ok(!ids.has(s.id), `${spec.type}/${v.id}: duplicate slot ${s.id}`);
        ids.add(s.id);
        assert.ok(v.props.some((p) => p.key === s.labelKey && p.kind === "text"), `${spec.type}/${v.id}.${s.id}: label prop exists`);
        assert.ok(B.isButtonStyle(s.defaults.style));
        assert.ok(s.supports.length > 0);
      }
      for (const g of v.buttonGroups ?? []) {
        assert.ok(g.slots.length > 1 && g.slots.every((id) => ids.has(id)), `${spec.type}/${v.id}: group ${g.id} slots exist`);
      }
    }
  }
  assert.ok(slots >= 8, "the shared button definition covers the header, hero and call-to-action layouts");
});

test("a template document stores no button settings, so buttons look as designed", () => {
  const d = doc();
  for (const s of d.sections) {
    assert.equal(s.buttons, undefined, s.id);
    assert.equal(s.buttonGroups, undefined, s.id);
  }
  assert.ok(D.parseSiteDocument(clone(d)).ok);
});

test("setButton stores only differences from the designed look and clears when set back", () => {
  let d = withHero("split-image");
  d = D.setButton(d, "hero", "primary", { shape: "pill", size: "small" });
  assert.deepEqual(section(d, "hero").buttons, { primary: { shape: "pill", size: "small" } });
  d = D.setButton(d, "hero", "primary", { size: "large" }); // large is the design default
  assert.deepEqual(section(d, "hero").buttons, { primary: { shape: "pill" } });
  d = D.setButton(d, "hero", "primary", { shape: "rounded" }); // rounded is the design default
  assert.equal(section(d, "hero").buttons, undefined, "nothing left to store");
  assert.equal(D.setButton(d, "hero", "primary", { shape: "rounded" }), d, "a no-op returns the same document");
});

test("setButton refuses unknown slots, unsupported options and invalid values", () => {
  const d = withHero("split-image");
  assert.equal(D.setButton(d, "hero", "nope", { style: "ghost" }), d);
  assert.equal(D.setButton(d, "nope", "primary", { style: "ghost" }), d);
  assert.equal(D.setButton(d, "hero", "primary", { style: "neon" }), d);
  assert.equal(D.setButton(d, "hero", "primary", { shape: "blob" }), d);
  assert.equal(D.setButton(d, "hero", "primary", { color: "custom" }), d, "custom needs a value");
  assert.equal(D.setButton(d, "hero", "primary", { color: "custom", customColor: "red; background:url(x)" }), d);
  assert.equal(D.setButton(d, "hero", "primary", { color: "brand", customColor: "#ffffff" }), d);
  assert.equal(D.setButton(d, "hero", "primary", { icon: { name: "skull", position: "left" } }), d);
  assert.equal(D.setButton(d, "hero", "primary", { icon: { name: "check", position: "middle" } }), d);
  assert.equal(D.setButton(d, "hero", "primary", { evil: 1 }), d);
  // the header button does not offer a width setting
  const h = D.setButton(doc(), "header", "cta", { width: "full" });
  assert.equal(h.sections[0].buttons, undefined);
});

test("button settings survive save, reload and strict validation", () => {
  let d = withHero("centered");
  d = D.setButton(d, "hero", "primary", { style: "soft", shape: "pill", color: "custom", customColor: "#1a73e8", icon: { name: "calendar", position: "left" }, link: { type: "section", value: "services" } });
  d = D.setButton(d, "hero", "secondary", { style: "link", link: { type: "url", value: "https://example.com/book" } });
  d = D.setButtonGroup(d, "hero", "actions", { order: ["secondary", "primary"], gap: "roomy", direction: "column", align: "right" });
  const reloaded = D.parseSiteDocument(clone(d));
  assert.ok(reloaded.ok, reloaded.reason);
  assert.deepEqual(reloaded.doc.sections, d.sections);
  const data = new Map();
  const store = { getItem: (k) => (data.has(k) ? data.get(k) : null), setItem: (k, v) => data.set(k, v) };
  assert.equal(saveWebsite(store, d.websiteId, d).ok, true);
  const loaded = loadWebsite(store, d.websiteId);
  assert.equal(loaded.kind, "ok", JSON.stringify(loaded));
  assert.deepEqual(loaded.doc.sections, d.sections);
});

test("stored button data that does not match the layout is refused, never trimmed", () => {
  const good = withHero("split-image");
  const bad = (mutate) => {
    const c = clone(good);
    mutate(section(c, "hero"));
    return D.parseSiteDocument(c);
  };
  assert.ok(!bad((s) => (s.buttons = { ghost: { style: "solid" } })).ok, "unknown slot");
  assert.ok(!bad((s) => (s.buttons = { primary: { style: "neon" } })).ok, "unknown style");
  assert.ok(!bad((s) => (s.buttons = { primary: { glow: true } })).ok, "unknown setting");
  assert.ok(!bad((s) => (s.buttons = { primary: { color: "custom" } })).ok, "custom color without a value");
  assert.ok(!bad((s) => (s.buttons = { primary: { customColor: "#ffffff" } })).ok, "value without custom color");
  assert.ok(!bad((s) => (s.buttons = { primary: { link: { type: "url", value: 5 } } })).ok, "non-text link");
  assert.ok(!bad((s) => (s.buttonGroups = { actions: { order: ["primary"] } })).ok, "order must be a permutation");
  assert.ok(!bad((s) => (s.buttonGroups = { other: { gap: "roomy" } })).ok, "unknown group");
  assert.ok(!bad((s) => (s.buttonGroups = { actions: { gap: "huge" } })).ok, "unknown spacing");
  assert.ok(bad((s) => (s.buttons = { primary: { shape: "pill" } })).ok);
  // a layout without the slot refuses settings for it
  const c = clone(good);
  section(c, "hero").variant = "split-form";
  section(c, "hero").buttons = { primary: { shape: "pill" } };
  assert.ok(!D.parseSiteDocument(c).ok);
});

test("salvage keeps valid button settings and drops unreadable ones", () => {
  let d = withHero("split-image");
  d = D.setButton(d, "hero", "primary", { shape: "pill" });
  const raw = clone(d);
  section(raw, "hero").buttons.secondary = { style: "neon" };
  const out = salvageSiteDocument(JSON.stringify(raw), "site_salvaged");
  assert.ok(out.ok);
  // the section's button map is unreadable as a whole, so the template look returns
  assert.equal(section(out.doc, "hero").buttons, undefined);
  const ok = salvageSiteDocument(JSON.stringify(d), "site_salvaged");
  assert.deepEqual(section(ok.doc, "hero").buttons, { primary: { shape: "pill" } });
});

test("group order, spacing and arrangement; reorder is a permutation and reversible", () => {
  let d = withHero("split-image");
  d = D.moveButton(d, "hero", "actions", "primary", 1);
  assert.deepEqual(section(d, "hero").buttonGroups.actions.order, ["secondary", "primary"]);
  assert.equal(D.moveButton(d, "hero", "actions", "primary", 1), d, "already last");
  d = D.moveButton(d, "hero", "actions", "primary", -1);
  assert.equal(section(d, "hero").buttonGroups, undefined, "back to the designed order stores nothing");
  assert.equal(D.setButtonGroup(d, "hero", "actions", { order: ["primary", "primary"] }), d);
  assert.equal(D.setButtonGroup(d, "hero", "actions", { order: ["primary", "x"] }), d);
  d = D.setButtonGroup(d, "hero", "actions", { gap: "tight", align: "center" });
  assert.deepEqual(section(d, "hero").buttonGroups.actions, { gap: "tight", align: "center" });
  assert.equal(D.setButtonGroup(d, "hero", "nope", { gap: "tight" }), d);
});

test("switching layouts keeps settings for buttons the new layout has and drops the rest", () => {
  let d = withHero("split-image");
  d = D.setButton(d, "hero", "primary", { shape: "pill", link: { type: "phone", value: "+1 555 123 4567" } });
  d = D.setButtonGroup(d, "hero", "actions", { gap: "roomy" });
  const photo = D.changeVariant(d, "hero", "split-photo");
  assert.deepEqual(section(photo, "hero").buttons, section(d, "hero").buttons);
  assert.deepEqual(section(photo, "hero").buttonGroups, section(d, "hero").buttonGroups);
  const form = D.changeVariant(d, "hero", "split-form");
  assert.equal(section(form, "hero").buttons, undefined, "split-form has no such buttons");
  assert.equal(section(form, "hero").buttonGroups, undefined);
  for (const v of registry.SECTION_REGISTRY.hero.variants) {
    assert.ok(D.parseSiteDocument(clone(D.changeVariant(d, "hero", v.id))).ok, v.id);
  }
});

test("duplicated sections get independent button settings", () => {
  let d = withHero("split-image");
  d = D.setButton(d, "hero", "primary", { shape: "pill" });
  d = D.duplicateSection(d, "hero");
  const [a, b] = d.sections.filter((s) => s.type === "hero");
  assert.deepEqual(a.buttons, b.buttons);
  const changed = D.setButton(d, b.id, "primary", { shape: "square" });
  assert.deepEqual(section(changed, a.id).buttons, { primary: { shape: "pill" } });
  assert.deepEqual(section(changed, b.id).buttons, { primary: { shape: "square" } });
});

test("resetting a section returns its buttons to the template look", () => {
  let d = withHero("split-image");
  d = D.setButton(d, "hero", "primary", { shape: "pill" });
  d = D.setButtonGroup(d, "hero", "actions", { gap: "roomy" });
  const reset = D.resetSection(d, "hero");
  assert.equal(section(reset, "hero").buttons, undefined);
  assert.equal(section(reset, "hero").buttonGroups, undefined);
});

test("button edits are undoable and redoable across different operations", () => {
  let h = H.createHistory(withHero("split-image"));
  const states = [clone(h.present)];
  const ops = [
    (d) => D.setButton(d, "hero", "primary", { style: "ghost" }),
    (d) => D.setButton(d, "hero", "secondary", { link: { type: "email", value: "hi@example.com" } }),
    (d) => D.moveButton(d, "hero", "actions", "primary", 1),
    (d) => D.updateSectionProp(d, "hero", "primaryLabel", "Call us"),
    (d) => D.setButton(d, "header", "cta", { size: "small" }),
  ];
  for (const op of ops) {
    h = H.commitHistory(h, op);
    states.push(clone(h.present));
  }
  assert.equal(h.past.length, ops.length);
  for (let i = ops.length - 1; i >= 0; i--) {
    h = H.undoHistory(h);
    assert.deepEqual(clone(h.present), states[i], `undo to step ${i}`);
  }
  for (let i = 1; i <= ops.length; i++) {
    h = H.redoHistory(h);
    assert.deepEqual(clone(h.present), states[i], `redo to step ${i}`);
  }
});

test("button destinations are only ever safe", () => {
  const ids = ["hero", "services"];
  const url = (value) => B.resolveDestination({ type: "url", value }, ids);
  assert.deepEqual(url("https://example.com/a?b=1"), { kind: "href", href: "https://example.com/a?b=1", external: true });
  assert.deepEqual(url("/privacy"), { kind: "href", href: "/privacy", external: false });
  const hostile = [
    "javascript:alert(1)",
    "JaVaScRiPt:alert(1)",
    "data:text/html,<script>1</script>",
    "data:image/png;base64,AAAA",
    "//evil.example",
    "file:///etc/passwd",
    "vbscript:x",
    "ftp://x.example",
    "",
    "   ",
    "example.com",
  ];
  for (const bad of hostile) assert.equal(url(bad), null, bad);
  assert.deepEqual(B.resolveDestination({ type: "phone", value: "+1 (555) 123-4567" }, ids), { kind: "href", href: "tel:+15551234567", external: false });
  assert.equal(B.resolveDestination({ type: "phone", value: "555; drop table" }, ids), null);
  assert.deepEqual(B.resolveDestination({ type: "email", value: "a@b.co" }, ids), { kind: "href", href: "mailto:a@b.co", external: false });
  assert.equal(B.resolveDestination({ type: "email", value: "not an email" }, ids), null);
  assert.equal(B.resolveDestination({ type: "email", value: 'a@b.co"><script>' }, ids), null);
  assert.deepEqual(B.resolveDestination({ type: "section", value: "services" }, ids), { kind: "section", sectionId: "services" });
  assert.equal(B.resolveDestination({ type: "section", value: "deleted-section" }, ids), null, "a deleted section makes the button inert");
  assert.equal(B.resolveDestination(undefined, ids), null);
});

test("custom colors are limited to #rrggbb and always get a readable text color", () => {
  assert.equal(B.contrastText("#ffffff"), "#111111");
  assert.equal(B.contrastText("#000000"), "#ffffff");
  assert.equal(B.contrastText("#1a73e8"), "#ffffff");
  assert.equal(B.contrastText("#ffeb3b"), "#111111");
});

test("the engine and Build Mode name no template: sections, fields and layouts come from the registry", () => {
  const root = path.join(__dirname, "..", "..", "src", "site");
  const files = [
    ...fs.readdirSync(root).filter((f) => /\.(ts|tsx)$/.test(f)).map((f) => path.join(root, f)),
    ...fs.readdirSync(path.join(root, "editor")).filter((f) => /\.(ts|tsx)$/.test(f)).map((f) => path.join(root, "editor", f)),
  ];
  // types.ts holds the TemplateId union and defaults.ts the list of registered ids: the only two places a template is named.
  const allowed = new Set(["types.ts", "defaults.ts"]);
  for (const f of files) {
    if (allowed.has(path.basename(f))) continue;
    const text = fs.readFileSync(f, "utf8");
    assert.ok(!/smithdental|smith dental|carepulse/i.test(text), `${path.basename(f)} names a specific template`);
  }
});

test("every layout arrives usable: switching to or adding any layout leaves no required field empty", () => {
  // Optional fields: alt text and the second call-to-action button may stay empty by design.
  const optional = new Set(["photoAlt", "secondaryLabel"]);
  const base = buildDocument("smithdental", "site_probe");
  for (const [type, spec] of Object.entries(registry.SECTION_REGISTRY)) {
    if (D.FIXED_TYPES.includes(type)) continue;
    const present = base.sections.find((s) => s.type === type);
    // A type this template does not start with, and has no starter copy for, is covered by its own template tests.
    if (!present && !Object.keys(smithTemplate.variantDefaults ?? {}).some((k) => k.startsWith(type + "/"))) continue;
    for (const v of spec.variants) {
      const added = D.addSection(base, type, v.id);
      const a = added.sections[added.sections.length - 2];
      const switched = present ? D.changeVariant(base, present.id, v.id).sections.find((s) => s.id === present.id) : null;
      for (const s of [a, switched].filter(Boolean)) {
        const empty = v.props.filter((p) => !optional.has(p.key) && (s.props[p.key] ?? "") === "").map((p) => p.key);
        assert.deepEqual(empty, [], `${type}/${v.id} has empty fields`);
      }
    }
  }
  // the footer, which is fixed, can still switch layouts
  for (const v of registry.SECTION_REGISTRY.footer.variants) {
    const s = D.changeVariant(base, "footer", v.id).sections.find((x) => x.id === "footer");
    assert.deepEqual(v.props.filter((p) => (s.props[p.key] ?? "") === "").map((p) => p.key), [], `footer/${v.id}`);
  }
});

test("pinned and required sections come from the registry, not from the engine", () => {
  const pinned = Object.values(registry.SECTION_REGISTRY).filter((s) => s.placement).map((s) => s.type);
  assert.deepEqual([...D.FIXED_TYPES].sort(), [...pinned].sort());
  for (const t of D.FIXED_TYPES) assert.ok(D.REQUIRED_TYPES.includes(t));
  assert.ok(registry.TOP_SECTION_TYPE && registry.BOTTOM_SECTION_TYPE);
});
