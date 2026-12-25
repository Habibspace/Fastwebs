const { test } = require("node:test");
const assert = require("node:assert/strict");
const path = require("node:path");
const { installVisitorMomentum } = require(path.join(process.env.TEST_OUT, "site/visitorMomentum.js"));

function surface() {
  const doc = new EventTarget();
  const media = new EventTarget();
  const jobs = new Map();
  let time = 1000, nextId = 0;
  let blocked = false;
  doc.querySelector = () => blocked ? {} : null;
  doc.scrollingElement = { scrollHeight: 4000 };
  media.matches = true;
  const view = {
    document: doc, innerHeight: 900, scrollY: 0,
    matchMedia: () => media,
    requestAnimationFrame: (f) => { jobs.set(++nextId, f); return nextId; },
    cancelAnimationFrame: (id) => jobs.delete(id),
    performance: { now: () => time },
    scrollTo: ({ top }) => { view.scrollY = top; },
  };
  view.top = view;
  doc.defaultView = view;
  view.getComputedStyle = () => ({ overflowY: "auto" });
  return {
    doc, view, media, jobs,
    block: () => { blocked = true; },
    wheel(deltaY, opts, target = doc) {
      const e = new Event("wheel", { cancelable: true });
      Object.assign(e, { deltaY, deltaX: 0, ...opts });
      target.dispatchEvent(e);
      return e;
    },
    advance(n = 1) {
      for (let i = 0; i < n; i++) {
        time += 16;
        const callbacks = [...jobs.values()];
        jobs.clear();
        callbacks.forEach(f => f(time));
      }
    },
  };
}

test("desktop wheel settles over real scroll positions, reverses, then goes idle", () => {
  const s = surface();
  const cleanup = installVisitorMomentum(s.view);
  assert.equal(s.wheel(220).defaultPrevented, true);
  assert.equal(s.view.scrollY, 0);
  s.advance(1);
  const first = s.view.scrollY;
  s.advance(4);
  assert.ok(first > 0 && s.view.scrollY > first && s.view.scrollY < 220);
  const before = s.view.scrollY;
  assert.equal(s.wheel(-100).defaultPrevented, true);
  s.advance();
  assert.ok(s.view.scrollY < before);
  s.advance(50);
  assert.equal(s.view.scrollY, before - 100);
  assert.equal(s.jobs.size, 0);
  cleanup();
  assert.equal(s.wheel(220).defaultPrevented, false);
});

test("pointer and keyboard cancel momentum; reduced motion, document Off and zoom stay native", () => {
  const s = surface();
  const cleanup = installVisitorMomentum(s.view);
  assert.equal(s.wheel(200, { ctrlKey: true }).defaultPrevented, false);
  assert.equal(s.wheel(10, { deltaX: 30 }).defaultPrevented, false);
  s.wheel(200);
  s.advance();
  s.doc.dispatchEvent(new Event("keydown"));
  assert.equal(s.jobs.size, 0);
  s.media.matches = false;
  s.media.dispatchEvent(new Event("change"));
  assert.equal(s.wheel(250).defaultPrevented, false);
  s.media.matches = true;
  s.media.dispatchEvent(new Event("change"));
  assert.equal(s.wheel(250).defaultPrevented, true);
  s.doc.dispatchEvent(new Event("pointerdown"));
  assert.equal(s.jobs.size, 0);
  s.block();
  assert.equal(s.wheel(250).defaultPrevented, false);
  cleanup();
});

test("viewer frame uses one outer scroller and releases listeners on frame replacement", () => {
  const s = surface(), child = surface(), next = surface();
  const frame = Object.assign(new EventTarget(), { contentDocument: child.doc });
  const cleanup = installVisitorMomentum(s.view, frame);
  assert.equal(s.wheel(160, null, child.doc).defaultPrevented, true);
  s.advance(50);
  assert.equal(s.view.scrollY, 160);
  assert.equal(child.view.scrollY, 0);
  frame.contentDocument = next.doc;
  frame.dispatchEvent(new Event("load"));
  assert.equal(s.wheel(160, null, child.doc).defaultPrevented, false);
  assert.equal(s.wheel(160, null, next.doc).defaultPrevented, true);
  cleanup();
  assert.equal(s.jobs.size, 0);
  assert.equal(s.wheel(160, null, next.doc).defaultPrevented, false);
});
