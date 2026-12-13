const test = require("node:test");
const assert = require("node:assert/strict");
const path = require("node:path");
const { preferredScrollBehavior } = require(path.join(process.env.TEST_OUT, "site/scrollBehavior.js"));

test("navigation reads the current reduced-motion preference at each scroll", (t) => {
  assert.equal(preferredScrollBehavior(), "smooth"); // server rendering
  let reduce = true;
  global.window = { matchMedia(query) {
    assert.equal(query, "(prefers-reduced-motion: reduce)");
    return { matches: reduce };
  } };
  t.after(() => { delete global.window; });
  assert.equal(preferredScrollBehavior(), "instant");
  reduce = false;
  assert.equal(preferredScrollBehavior(), "smooth");
});
