const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const req = p => require(path.join(process.env.TEST_OUT,p));

test("Dayridge uses registered editable V3 sections, five pages and valid solution links", async () => {
  const { loadTemplateBlueprint } = req("templates/loadBlueprint.js");
  const entry = await loadTemplateBlueprint("dayridge");
  assert.ok(entry?.valid && entry.available);
  const DAYRIDGE_BLUEPRINT = entry.blueprint;
  const { defaultV3Registry } = req("site/v3/starterSchemas.js");
  const { materializeBlueprint, resolveV3LinkTarget } = req("site/v3/blueprint.js");
  const { parseWebsiteDocumentV3 } = req("site/v3/validate.js");
  const { updateV3PitchBinding } = req("site/v3/pitch.js");
  const { makeSnapshot, openSnapshot } = req("site/snapshot.js");
  const { resolveResponsiveSrcSet } = req("site/v3/responsiveMedia.js");
  const doc = materializeBlueprint(DAYRIDGE_BLUEPRINT, { websiteId: "site_v3_test_dayridge" });
  assert.equal(parseWebsiteDocumentV3(doc).ok, true);
  assert.equal(doc.pages.length, 5);
  const home = doc.pages.find(p => p.id === doc.homePageId);
  const services = home.sections.find(s => s.id === "dayridge-services");
  const uses = doc.pages.flatMap(p => p.sections).concat(doc.chrome.header, doc.chrome.footer);
  for (const s of uses) assert.ok(defaultV3Registry.getVariant(s.type, s.variant), s.variant);
  for (const card of services.data.items) {
    assert.equal(resolveV3LinkTarget(card.link, doc, home.id)?.kind, "page");
    assert.ok(fs.existsSync("public" + card.image.url));
    const set = resolveResponsiveSrcSet(card.image.url);
    assert.match(set, /480w/);
    for (const candidate of set.split(", ")) assert.ok(fs.existsSync("public" + candidate.split(" ")[0]));
  }
  assert.equal(uses.find(s => s.type === "core.contact").data.demoNotice, "Template preview. No enquiries are sent.");
  const edited = updateV3PitchBinding(doc, "headline", "Solar that fits the way you live.");
  assert.equal(edited.ok, true);
  const snapshot = await makeSnapshot(edited.doc, "2026-12-26T00:00:00.000Z");
  assert.equal(snapshot.ok, true, snapshot.reason);
  const reopened = await openSnapshot(snapshot.fragment);
  assert.equal(reopened.ok, true);
  assert.equal(reopened.doc.pages[0].sections[0].data.heading, "Solar that fits the way you live.");
});
