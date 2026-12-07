// V3 Button system contracts: shared button/group definitions across registered V3 components,
// strict validation, normalization, undo/redo, persistence, security, and template-agnostic engine checks.
// Run with: npm test

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const OUT = process.env.TEST_OUT;
const req = (p) => require(path.join(OUT, p));

req("templates/index.js");
const B = req("site/buttons.js");
const V3 = req("site/v3/index.js");
const { createSmithDentalWebsiteDocument } = req("templates/smithdental/v3Blueprint.js");
const { saveWebsite, loadWebsite } = req("site/editor/websiteStorage.js");

const doc = () => createSmithDentalWebsiteDocument({ websiteId: "site_buttontest" });
const clone = (v) => JSON.parse(JSON.stringify(v));
const section = (d, id) => d.pages[0].sections.find((s) => s.id === id);

test("every declared V3 button slot and group is consistent with its variant definition", () => {
  let slots = 0;
  for (const comp of V3.defaultV3Registry.listComponents()) {
    for (const v of comp.variants) {
      const ids = new Set();
      for (const s of v.buttons ?? []) {
        slots++;
        assert.ok(!ids.has(s.id), `${comp.type}/${v.id}: duplicate slot ${s.id}`);
        ids.add(s.id);
        assert.ok(
          v.fields.some((f) => f.key === s.labelKey && (f.kind === "text" || f.kind === "multiline")),
          `${comp.type}/${v.id}.${s.id}: label field exists`,
        );
        assert.ok(B.isButtonStyle(s.defaults.style));
        assert.ok(s.supports.length > 0);
      }
      for (const g of v.buttonGroups ?? []) {
        assert.ok(
          g.slots.length > 1 && g.slots.every((id) => ids.has(id)),
          `${comp.type}/${v.id}: group ${g.id} slots exist`,
        );
      }
    }
  }
  assert.ok(slots >= 10, "the shared V3 button definition covers header, hero, CTA, and contact slots");
});

test("setButtonConfig stores only differences from the designed look and clears when reset", () => {
  let d = V3.setButtonConfig(doc(), "page-home", "sd-hero", "primary", null);
  assert.equal(section(d, "sd-hero").buttons?.primary, undefined);

  d = V3.setButtonConfig(d, "page-home", "sd-hero", "primary", { shape: "pill", size: "small" });
  assert.deepEqual(section(d, "sd-hero").buttons.primary, { shape: "pill", size: "small" });

  // large is the slot default for core.hero split-photo primary button
  d = V3.setButtonConfig(d, "page-home", "sd-hero", "primary", { shape: "pill" });
  assert.deepEqual(section(d, "sd-hero").buttons.primary, { shape: "pill" });

  // rounded is DEFAULT_SHAPE, solid/large are defaults => nothing stored
  d = V3.setButtonConfig(d, "page-home", "sd-hero", "primary", { style: "solid", shape: "rounded", size: "large" });
  assert.equal(section(d, "sd-hero").buttons?.primary, undefined);

  const parsed = V3.parseWebsiteDocumentV3(clone(d));
  assert.equal(parsed.ok, true, parsed.ok ? "" : parsed.reason);
});

test("setButtonConfig refuses unknown slots, unsupported options, and invalid values", () => {
  const base = doc();
  assert.equal(V3.setButtonConfig(base, "page-home", "sd-hero", "nope", { style: "ghost" }), base);
  assert.equal(V3.setButtonConfig(base, "page-home", "nope", "primary", { style: "ghost" }), base);
  assert.equal(V3.setButtonConfig(base, "page-home", "sd-hero", "primary", { style: "neon" }), base);
  assert.equal(V3.setButtonConfig(base, "page-home", "sd-hero", "primary", { shape: "blob" }), base);
  assert.equal(V3.setButtonConfig(base, "page-home", "sd-hero", "primary", { color: "custom" }), base);
  assert.equal(
    V3.setButtonConfig(base, "page-home", "sd-hero", "primary", { color: "custom", customColor: "red; background:url(x)" }),
    base,
  );
  assert.equal(
    V3.setButtonConfig(base, "page-home", "sd-hero", "primary", { color: "brand", customColor: "#ffffff" }),
    base,
  );
  assert.equal(
    V3.setButtonConfig(base, "page-home", "sd-hero", "primary", { icon: { name: "skull", position: "left" } }),
    base,
  );
  assert.equal(V3.setButtonConfig(base, "page-home", "sd-hero", "primary", { evil: 1 }), base);

  // header cta slot does not support full-width
  assert.equal(V3.setChromeButtonConfig(base, "header", "cta", { width: "full" }), base);
});

test("button settings survive save, reload, and strict V3 validation", () => {
  let d = doc();
  d = V3.setButtonConfig(d, "page-home", "sd-hero", "primary", {
    style: "soft",
    shape: "pill",
    color: "custom",
    customColor: "#1a73e8",
    icon: { name: "calendar", position: "left" },
    link: { type: "section", value: "sd-services", pageId: "page-home" },
  });
  d = V3.setButtonConfig(d, "page-home", "sd-hero", "secondary", {
    style: "link",
    link: { type: "url", value: "https://example.com/book" },
  });
  d = V3.setButtonGroupConfig(d, "page-home", "sd-hero", "actions", {
    order: ["secondary", "primary"],
    gap: "roomy",
    direction: "column",
    align: "right",
  });

  const reloaded = V3.parseWebsiteDocumentV3(clone(d));
  assert.equal(reloaded.ok, true, reloaded.ok ? "" : reloaded.reason);
  assert.deepEqual(reloaded.doc.pages, d.pages);

  const data = new Map();
  const store = { getItem: (k) => (data.has(k) ? data.get(k) : null), setItem: (k, v) => data.set(k, v) };
  assert.equal(saveWebsite(store, d.websiteId, d).ok, true);
  const loaded = loadWebsite(store, d.websiteId);
  assert.equal(loaded.kind, "ok");
  assert.deepEqual(loaded.doc.pages, d.pages);
});

test("stored button data that does not match the variant is refused by strict V3 validation", () => {
  const good = doc();
  const bad = (mutate) => {
    const c = clone(good);
    mutate(section(c, "sd-hero"));
    return V3.parseWebsiteDocumentV3(c);
  };
  assert.equal(bad((s) => (s.buttons = { ghost: { style: "solid" } })).ok, false);
  assert.equal(bad((s) => (s.buttons = { primary: { style: "neon" } })).ok, false);
  assert.equal(bad((s) => (s.buttons = { primary: { glow: true } })).ok, false);
  assert.equal(bad((s) => (s.buttons = { primary: { color: "custom" } })).ok, false);
  assert.equal(bad((s) => (s.buttons = { primary: { customColor: "#ffffff" } })).ok, false);
  assert.equal(bad((s) => (s.buttons = { primary: { link: { type: "url", value: 5 } } })).ok, false);
  assert.equal(bad((s) => (s.buttonGroups = { actions: { order: ["primary"] } })).ok, false);
  assert.equal(bad((s) => (s.buttonGroups = { other: { gap: "roomy" } })).ok, false);
  assert.equal(bad((s) => (s.buttonGroups = { actions: { gap: "huge" } })).ok, false);
  assert.equal(bad((s) => (s.buttons = { primary: { shape: "pill" } })).ok, true);
});

test("salvage keeps valid V3 button settings and resets invalid button maps", () => {
  let d = V3.setButtonConfig(doc(), "page-home", "sd-hero", "primary", { shape: "pill" });
  const rawInvalid = clone(d);
  section(rawInvalid, "sd-hero").buttons.secondary = { style: "neon" };

  const out = V3.salvageWebsiteDocumentV3(JSON.stringify(rawInvalid), { websiteId: "site_salvaged" });
  assert.equal(out.ok, true);
  assert.deepEqual(section(out.doc, "sd-hero").buttons, { primary: { shape: "pill" } });

  const ok = V3.salvageWebsiteDocumentV3(JSON.stringify(d), { websiteId: "site_salvaged" });
  assert.equal(ok.ok, true);
  assert.deepEqual(section(ok.doc, "sd-hero").buttons.primary, { shape: "pill" });
});

test("group order, spacing, and alignment validate permutations and reset cleanly", () => {
  let d = V3.setButtonGroupConfig(doc(), "page-home", "sd-hero", "actions", {
    order: ["secondary", "primary"],
    gap: "tight",
    align: "center",
  });
  assert.deepEqual(section(d, "sd-hero").buttonGroups.actions, {
    order: ["secondary", "primary"],
    gap: "tight",
    align: "center",
  });

  // Invalid permutations are no-ops
  assert.equal(
    V3.setButtonGroupConfig(d, "page-home", "sd-hero", "actions", { order: ["primary", "primary"] }),
    d,
  );
  assert.equal(
    V3.setButtonGroupConfig(d, "page-home", "sd-hero", "actions", { order: ["primary", "x"] }),
    d,
  );
  assert.equal(V3.setButtonGroupConfig(d, "page-home", "sd-hero", "nope", { gap: "tight" }), d);

  const cleared = V3.setButtonGroupConfig(d, "page-home", "sd-hero", "actions", null);
  assert.equal(section(cleared, "sd-hero").buttonGroups, undefined);
});

test("switching hero variants preserves compatible button slots and drops unsupported ones", () => {
  let d = V3.setButtonConfig(doc(), "page-home", "sd-hero", "primary", {
    shape: "pill",
    link: { type: "phone", value: "+1 555 123 4567" },
  });
  d = V3.setButtonGroupConfig(d, "page-home", "sd-hero", "actions", { gap: "roomy" });

  const centered = V3.changeVariant(d, "page-home", "sd-hero", "centered");
  assert.deepEqual(section(centered, "sd-hero").buttons.primary, {
    shape: "pill",
    link: { type: "phone", value: "+1 555 123 4567" },
  });
  assert.equal(section(centered, "sd-hero").buttons.secondary, undefined);
  assert.equal(section(centered, "sd-hero").buttonGroups, undefined);

  const heroComp = V3.defaultV3Registry.getComponent("core.hero");
  for (const v of heroComp.variants) {
    const swapped = V3.changeVariant(d, "page-home", "sd-hero", v.id);
    assert.equal(V3.parseWebsiteDocumentV3(clone(swapped)).ok, true, v.id);
  }
});

test("duplicated sections get independent button settings", () => {
  let d = V3.setButtonConfig(doc(), "page-home", "sd-hero", "primary", { shape: "pill" });
  d = V3.duplicateSection(d, "page-home", "sd-hero");
  const [a, b] = d.pages[0].sections.filter((s) => s.type === "core.hero");
  assert.deepEqual(a.buttons, b.buttons);

  const changed = V3.setButtonConfig(d, "page-home", b.id, "primary", { shape: "square" });
  assert.deepEqual(section(changed, a.id).buttons.primary, { shape: "pill" });
  assert.deepEqual(section(changed, b.id).buttons.primary, { shape: "square" });
});

test("button edits are undoable and redoable across different operations", () => {
  let h = V3.createV3History(doc());
  const states = [clone(h.present)];
  const ops = [
    (d) => V3.setButtonConfig(d, "page-home", "sd-hero", "primary", { style: "ghost" }),
    (d) => V3.setButtonConfig(d, "page-home", "sd-hero", "secondary", { link: { type: "email", value: "hi@example.com" } }),
    (d) => V3.setButtonGroupConfig(d, "page-home", "sd-hero", "actions", { order: ["secondary", "primary"] }),
    (d) => V3.updateSectionData(d, "page-home", "sd-hero", "primaryCtaLabel", "Call us"),
    (d) => V3.setChromeButtonConfig(d, "header", "cta", { size: "small" }),
  ];
  for (const op of ops) {
    h = V3.commitV3History(h, op);
    states.push(clone(h.present));
  }
  assert.equal(h.past.length, ops.length);
  for (let i = ops.length - 1; i >= 0; i--) {
    h = V3.undoV3History(h);
    assert.deepEqual(clone(h.present), states[i], `undo to step ${i}`);
  }
  for (let i = 1; i <= ops.length; i++) {
    h = V3.redoV3History(h);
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
  assert.deepEqual(B.resolveDestination({ type: "phone", value: "+1 (555) 123-4567" }, ids), {
    kind: "href",
    href: "tel:+15551234567",
    external: false,
  });
  assert.equal(B.resolveDestination({ type: "phone", value: "555; drop table" }, ids), null);
  assert.deepEqual(B.resolveDestination({ type: "email", value: "a@b.co" }, ids), {
    kind: "href",
    href: "mailto:a@b.co",
    external: false,
  });
  assert.equal(B.resolveDestination({ type: "email", value: "not an email" }, ids), null);
  assert.equal(B.resolveDestination({ type: "email", value: 'a@b.co"><script>' }, ids), null);
  assert.deepEqual(B.resolveDestination({ type: "section", value: "services" }, ids), {
    kind: "section",
    sectionId: "services",
  });
  assert.equal(
    B.resolveDestination({ type: "section", value: "deleted-section" }, ids),
    null,
    "a deleted section makes the button inert",
  );
  assert.equal(B.resolveDestination(undefined, ids), null);
});

test("custom colors are limited to #rrggbb and always get a readable text color", () => {
  assert.equal(B.contrastText("#ffffff"), "#111111");
  assert.equal(B.contrastText("#000000"), "#ffffff");
  assert.equal(B.contrastText("#1a73e8"), "#ffffff");
  assert.equal(B.contrastText("#ffeb3b"), "#111111");
});

test("the V3 engine and editor remain template-agnostic", () => {
  const root = path.join(__dirname, "..", "..", "src", "site");
  const checkFiles = [
    ...fs.readdirSync(root).filter((f) => /\.(ts|tsx)$/.test(f)).map((f) => path.join(root, f)),
    ...fs.readdirSync(path.join(root, "editor")).filter((f) => /\.(ts|tsx)$/.test(f)).map((f) => path.join(root, "editor", f)),
    ...fs.readdirSync(path.join(root, "editor", "v3")).filter((f) => /\.(ts|tsx)$/.test(f)).map((f) => path.join(root, "editor", "v3", f)),
  ];
  const allowed = new Set(["legacyToV3.ts", "websiteStorage.ts"]);
  for (const f of checkFiles) {
    if (allowed.has(path.basename(f))) continue;
    const text = fs.readFileSync(f, "utf8");
    assert.ok(!/smithdental|smith dental|carepulse/i.test(text), `${path.basename(f)} names a specific template`);
  }
});
