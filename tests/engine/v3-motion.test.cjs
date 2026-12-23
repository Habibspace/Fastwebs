const test = require("node:test");
const assert = require("node:assert/strict");
const path = require("node:path");

const req = (file) => require(path.join(process.env.TEST_OUT, file));
const v3 = req("site/v3/index.js");
const { elementEntranceAttrs, observeV3Entrances } = req("site/v3/entranceMotion.js");
const { createStudioDocumentForComponent } = req("site/v3/studio/sampleData.js");
const { makeSnapshot, openSnapshot } = req("site/snapshot.js");

const build = () => createStudioDocumentForComponent("core.faq", "accordion");
const sections = (doc, pageId) => doc.pages.find((page) => page.id === pageId).sections;
const section = (doc, pageId, sectionId) => sections(doc, pageId).find((item) => item.id === sectionId);

test("motion: legacy, None and unsupported values are static without stored fields", () => {
  const { doc, pageId, sectionId } = build();
  assert.equal(Object.hasOwn(section(doc, pageId, sectionId), "motion"), false);
  for (const invalid of ["none", "stagger", " Fade-in ", null, 3, { preset: "fade-up" }]) {
    const raw = structuredClone(doc);
    section(raw, pageId, sectionId).motion = invalid;
    raw.chrome.header.motion = "fade-up";
    const parsed = v3.parseWebsiteDocumentV3(raw);
    assert.equal(parsed.ok, true, parsed.reason);
    assert.deepEqual(parsed.doc, doc);
  }
});

test("motion: variant changes, duplication, validation and undo/redo preserve the preset", () => {
  const { doc, pageId, sectionId } = build();
  const off = v3.createV3History(doc);
  const on = v3.commitV3History(off, (d) => v3.setSectionMotion(d, pageId, sectionId, "fade-up"), null);
  assert.equal(section(on.present, pageId, sectionId).motion, "fade-up");
  assert.equal(v3.undoV3History(on).present, doc);
  assert.equal(section(v3.redoV3History(v3.undoV3History(on)).present, pageId, sectionId).motion, "fade-up");
  const changed = v3.changeVariant(on.present, pageId, sectionId, "editorial-accordion", {
    starterData: v3.buildStarterDataForVariant("core.faq", "editorial-accordion"),
  });
  assert.equal(section(changed, pageId, sectionId).variant, "editorial-accordion");
  assert.equal(section(changed, pageId, sectionId).motion, "fade-up");
  const copy = v3.duplicateSection(changed, pageId, sectionId);
  const duplicated = sections(copy, pageId)[1];
  assert.notEqual(duplicated.id, sectionId);
  assert.equal(duplicated.motion, "fade-up");
  const parsed = v3.parseWebsiteDocumentV3(JSON.parse(JSON.stringify(copy)));
  assert.equal(parsed.ok, true, parsed.reason);
  assert.equal(section(parsed.doc, pageId, sectionId).motion, "fade-up");
  const cleared = v3.setSectionMotion(copy, pageId, sectionId, "none");
  assert.equal(Object.hasOwn(section(cleared, pageId, sectionId), "motion"), false);
  assert.equal(section(cleared, pageId, duplicated.id).motion, "fade-up");
});

test("motion: legacy static and opted-in snapshot documents round-trip", async () => {
  const { doc, pageId, sectionId } = build();
  for (const preset of ["none", "fade-in"]) {
    const saved = v3.setSectionMotion(doc, pageId, sectionId, preset);
    const made = await makeSnapshot(saved, "2026-01-15T12:30:00.000Z");
    assert.equal(made.ok, true, made.reason);
    const opened = await openSnapshot(made.fragment);
    assert.equal(opened.ok, true, opened.reason);
    assert.deepEqual(opened.doc, saved);
    assert.equal(section(opened.doc, pageId, sectionId).motion, preset === "none" ? undefined : preset);
  }
});

function observerFixture({ reduced = false, supported = true, empty = false, ids = ["initial", "below", "focus"] } = {}) {
  const runningAttr = "data-v3-entrance-running";
  const targets = empty ? [] : ids.map((id) => {
    const attr = new Map([["data-v3-entrance-id", id]]);
    const focusable = {};
    return {
      focusable,
      getAttribute: (name) => attr.get(name),
      setAttribute: (name, value) => attr.set(name, value),
      removeAttribute: (name) => attr.delete(name),
      contains: (node) => node === focusable,
      isRunning: () => attr.has(runningAttr),
    };
  });
  const observers = [];
  class FakeObserver {
    constructor(callback) {
      this.callback = callback;
      this.observed = new Set();
      this.disconnected = false;
      observers.push(this);
    }
    observe(el) { this.observed.add(el); }
    unobserve(el) { this.observed.delete(el); }
    disconnect() { this.disconnected = true; this.observed.clear(); }
    fire(target, isIntersecting) { this.callback([{ target, isIntersecting }]); }
  }
  const media = new Map();
  const focus = new Map();
  const preference = {
    matches: reduced,
    addEventListener: (key, fn) => media.set(key, fn),
    removeEventListener: (key) => media.delete(key),
  };
  const root = {
    ownerDocument: {
      activeElement: null,
      defaultView: {
        IntersectionObserver: supported ? FakeObserver : undefined,
        matchMedia: () => preference,
      },
    },
    querySelectorAll: () => targets,
    addEventListener: (key, fn) => focus.set(key, fn),
    removeEventListener: (key) => focus.delete(key),
  };
  return { root, targets, observers, preference, media, focus };
}

test("motion: no observer for static markup, unsupported observers or reduced motion", () => {
  for (const opts of [{ empty: true }, { supported: false }, { reduced: true }]) {
    const { root, targets, observers, media, focus } = observerFixture(opts);
    const stop = observeV3Entrances(root, new Set());
    assert.equal(observers.length, 0);
    assert.equal(media.size + focus.size, 0);
    assert.ok(targets.every((el) => !el.isRunning()));
    stop();
  }
});

test("motion: a page shares one observer, skips the initial viewport and never replays a section", () => {
  const { root, targets: [initial, below, focusTarget], observers, media, focus, preference } = observerFixture();
  const seen = new Set();
  const stop = observeV3Entrances(root, seen);
  assert.equal(observers.length, 1);
  const [observer] = observers;
  assert.equal(observer.observed.size, 3);
  observer.fire(initial, true);
  assert.equal(initial.isRunning(), false);
  observer.fire(below, false);
  assert.equal(below.isRunning(), false);
  observer.fire(below, true);
  assert.equal(below.isRunning(), true);
  assert.equal(observer.observed.has(below), false);
  focus.get("focusin")({ target: focusTarget.focusable });
  observer.fire(focusTarget, true);
  assert.equal(focusTarget.isRunning(), false);
  assert.deepEqual([...seen], ["initial", "below", "focus"]);

  preference.matches = true;
  media.get("change")();
  assert.equal(below.isRunning(), false);
  assert.equal(observer.disconnected, true);
  assert.equal(media.size + focus.size, 0);
  stop();

  // A queued callback and a setup on the same page cannot replay any effect.
  observer.fire(below, true);
  assert.equal(below.isRunning(), false);
  preference.matches = false;
  observeV3Entrances(root, seen)();
  assert.equal(observers.length, 1);

  // A newly mounted page gets a fresh set and cleans up its observations.
  const cleanup = observeV3Entrances(root, new Set());
  assert.equal(observers.length, 2);
  cleanup();
  assert.equal(observers[1].disconnected, true);
  assert.equal(media.size + focus.size, 0);
});

test("motion: Stagger persists on Numbered Journey and clears on incompatible variants", async () => {
  const type = "core.process";
  const variant = "numbered-journey";
  const { doc, pageId, sectionId } = createStudioDocumentForComponent(type, variant);
  const get = (d) => section(d, pageId, sectionId);
  assert.equal(get(doc).motion, undefined);
  for (const invalid of ["Stagger", "stagger ", ["stagger"]]) {
    const raw = structuredClone(doc);
    get(raw).motion = invalid;
    assert.deepEqual(v3.parseWebsiteDocumentV3(raw).doc, doc);
  }
  const unsupported = build();
  assert.equal(v3.setSectionMotion(unsupported.doc, unsupported.pageId, unsupported.sectionId, "stagger"), unsupported.doc);

  const history = v3.commitV3History(v3.createV3History(doc),
    (d) => v3.setSectionMotion(d, pageId, sectionId, "stagger"), null);
  assert.equal(get(history.present).motion, "stagger");
  assert.equal(v3.undoV3History(history).present, doc);
  assert.equal(get(v3.redoV3History(v3.undoV3History(history)).present).motion, "stagger");

  const duplicated = v3.duplicateSection(history.present, pageId, sectionId);
  assert.equal(sections(duplicated, pageId).filter((s) => s.motion === "stagger").length, 2);
  const snapshot = await makeSnapshot(duplicated, "2026-01-15T12:30:00.000Z");
  assert.equal(snapshot.ok, true, snapshot.reason);
  const reopened = await openSnapshot(snapshot.fragment);
  assert.equal(reopened.ok, true, reopened.reason);
  assert.deepEqual(reopened.doc, duplicated);

  // A test-only second process variant exercises the real switch without changing the library.
  const registry = v3.createV3Registry();
  const meta = v3.defaultV3Registry.getComponent(type);
  const original = v3.defaultV3Registry.getVariant(type, variant);
  registry.register({ ...meta, variants: [original, { ...original, id: "static-steps" }] });
  const switched = v3.changeVariant(history.present, pageId, sectionId, "static-steps", { registry });
  assert.equal(get(switched).variant, "static-steps");
  assert.equal(Object.hasOwn(get(switched), "motion"), false);
  const back = v3.changeVariant(switched, pageId, sectionId, variant, { registry });
  assert.equal(get(back).variant, variant);
  assert.equal(Object.hasOwn(get(back), "motion"), false);
});

test("motion: curated metadata, manual override and explicit None have distinct precedence", () => {
  const { doc, pageId, sectionId } = createStudioDocumentForComponent("core.about", "editorial-narrative");
  const get = (d) => section(d, pageId, sectionId);
  const recipe = { heading: "fade-up", media: "reveal-left" };
  const raw = structuredClone(doc);
  get(raw).elementMotion = { ...recipe, body: "invalid", eyebrow: "reveal-right" };
  const parsed = v3.parseWebsiteDocumentV3(raw);
  assert.equal(parsed.ok, true, parsed.reason);
  const curated = parsed.doc;
  assert.deepEqual(get(curated).elementMotion, recipe);
  assert.deepEqual(v3.resolveSectionEntranceV3(get(curated)), { kind: "elements", recipe });
  const manual = v3.setSectionMotion(curated, pageId, sectionId, "fade-in");
  assert.deepEqual(v3.resolveSectionEntranceV3(get(manual)), { kind: "section", preset: "fade-in" });
  const none = v3.setSectionMotion(manual, pageId, sectionId, "none");
  assert.equal(get(none).motion, "none");
  assert.equal(v3.resolveSectionEntranceV3(get(none)), undefined);
  assert.deepEqual(v3.setSectionMotion(none, pageId, sectionId, undefined), curated);

  const duplicated = v3.duplicateSection(none, pageId, sectionId);
  assert.equal(sections(duplicated, pageId).length, 2);
  for (const item of sections(duplicated, pageId)) {
    assert.deepEqual(item.elementMotion, recipe);
    assert.equal(item.motion, "none");
  }
  const switched = v3.changeVariant(none, pageId, sectionId, "split-details", {
    starterData: v3.buildStarterDataForVariant("core.about", "split-details"),
  });
  assert.equal(get(switched).variant, "split-details");
  assert.equal(Object.hasOwn(get(switched), "elementMotion"), false);
  assert.equal(Object.hasOwn(get(switched), "motion"), false);

  const broken = structuredClone(raw);
  broken.chrome.header.elementMotion = recipe;
  broken.motion = "off";
  const salvaged = v3.salvageWebsiteDocumentV3(broken);
  assert.equal(salvaged.ok, true, salvaged.reason);
  assert.deepEqual(get(salvaged.doc).elementMotion, recipe);
  assert.equal(salvaged.doc.chrome.header.elementMotion, undefined);
  assert.equal(salvaged.doc.motion, "off");
});

test("motion: site Off is undoable, round-trips, and never erases recipes or presets", async () => {
  const { doc, pageId, sectionId } = createStudioDocumentForComponent("core.about", "editorial-narrative");
  const get = (d) => section(d, pageId, sectionId);
  get(doc).elementMotion = { heading: "fade-up" };
  const on = v3.setSectionMotion(doc, pageId, sectionId, "fade-in");
  const start = v3.createV3History(on);
  const history = v3.commitV3History(start, (d) => v3.setWebsiteMotion(d, false), null);
  const off = history.present;
  assert.equal(off.motion, "off");
  assert.deepEqual(get(off), get(on));
  assert.equal(v3.setWebsiteMotion(off, false), off);
  assert.equal(v3.undoV3History(history).present, on);
  assert.deepEqual(v3.redoV3History(v3.undoV3History(history)).present, off);
  const restored = v3.setWebsiteMotion(off, true);
  assert.equal(Object.hasOwn(restored, "motion"), false);
  assert.deepEqual(restored, on);
  const snapshot = await makeSnapshot(off, "2026-01-15T12:30:00.000Z");
  assert.equal(snapshot.ok, true, snapshot.reason);
  const reopened = await openSnapshot(snapshot.fragment);
  assert.equal(reopened.ok, true, reopened.reason);
  assert.deepEqual(reopened.doc, off);

  const memory = new Map();
  const storage = {
    getItem: (key) => memory.get(key) ?? null,
    setItem: (key, value) => memory.set(key, value),
    removeItem: (key) => memory.delete(key),
  };
  const { loadWebsite, saveWebsite } = req("site/editor/websiteStorage.js");
  assert.equal(saveWebsite(storage, doc.websiteId, off).ok, true);
  const loaded = loadWebsite(storage, doc.websiteId);
  assert.equal(loaded.kind, "ok");
  assert.deepEqual(loaded.doc, off);
  const { preferredScrollBehavior } = req("site/scrollBehavior.js");
  assert.equal(preferredScrollBehavior(true), "instant");
  assert.equal(preferredScrollBehavior(false), "smooth");
});

test("motion: semantic slots share the observer with legacy sections and enter independently", () => {
  const recipe = { media: "reveal-left", heading: "fade-up" };
  const media = elementEntranceAttrs("studio", "media", recipe);
  const heading = elementEntranceAttrs("studio", "heading", recipe);
  assert.deepEqual(media, { "data-v3-element-entrance": "reveal-left", "data-v3-entrance-id": "studio:media" });
  assert.equal(elementEntranceAttrs("studio", "body", recipe), undefined);
  const { root, targets: [manual, image, title], observers, focus } = observerFixture({
    ids: ["legacy", media["data-v3-entrance-id"], heading["data-v3-entrance-id"]],
  });
  const query = root.querySelectorAll;
  root.querySelectorAll = (selector) => {
    assert.match(selector, /\[data-v3-entrance\]/);
    assert.match(selector, /\[data-v3-element-entrance\]/);
    return query();
  };
  const seen = new Set();
  const stop = observeV3Entrances(root, seen);
  assert.equal(observers.length, 1);
  const [observer] = observers;
  observer.fire(manual, true);
  observer.fire(image, false);
  observer.fire(title, false);
  observer.fire(image, true);
  assert.equal(manual.isRunning(), false);
  assert.equal(image.isRunning(), true);
  assert.equal(title.isRunning(), false);
  observer.fire(title, true);
  assert.equal(title.isRunning(), true);
  focus.get("focusin")({ target: title.focusable });
  observer.fire(title, true);
  assert.equal(title.isRunning(), false);
  assert.deepEqual([...seen], ["legacy", "studio:media", "studio:heading"]);
  stop();
  assert.equal(image.isRunning(), false);
});

test("motion: Maison seeds one Studio recipe; saved and frozen documents retain their own copy", async () => {
  const { createMaisonWebsiteDocument } = req("site/v3/maisonBlueprint.js");
  const doc = createMaisonWebsiteDocument();
  const page = doc.pages.find((p) => p.id === "page-studio");
  const id = "sec-maison-studio-story";
  const list = doc.pages.flatMap(p => p.sections).filter(s => s.elementMotion);
  assert.deepEqual(list.map(s => s.id), [id]);
  assert.deepEqual(list[0].elementMotion, { heading: "fade-up", media: "reveal-left" });

  const oldDoc = structuredClone(doc);
  delete section(oldDoc, page.id, id).elementMotion;
  const freeze = async (d) => {
    const made = await makeSnapshot(d, "2026-01-15T12:30:00.000Z");
    assert.equal(made.ok, true, made.reason);
    const opened = await openSnapshot(made.fragment);
    assert.equal(opened.ok, true, opened.reason);
    return opened.doc;
  };
  assert.deepEqual(await freeze(oldDoc), oldDoc);
  assert.deepEqual(await freeze(doc), doc);
  const memory = new Map();
  const store = { getItem: k => memory.get(k) ?? null, setItem: (k, v) => memory.set(k, v), removeItem: k => memory.delete(k) };
  const { saveWebsite, loadWebsite } = req("site/editor/websiteStorage.js");
  assert.equal(saveWebsite(store, doc.websiteId, doc).ok, true);
  const saved = loadWebsite(store, doc.websiteId);
  assert.equal(saved.kind, "ok");
  const copied = v3.duplicateSection(saved.doc, page.id, id);
  assert.equal(sections(copied, page.id).filter(s => s.elementMotion?.media === "reveal-left").length, 2);
  const other = v3.changeVariant(saved.doc, page.id, id, "split-details", {
    starterData: v3.buildStarterDataForVariant("core.about", "split-details"),
  });
  assert.equal(section(other, page.id, id).variant, "split-details");
  assert.equal(section(other, page.id, id).elementMotion, undefined);
});
