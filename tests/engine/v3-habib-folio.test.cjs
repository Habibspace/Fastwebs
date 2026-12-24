const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const req = (p) => require(path.join(process.env.TEST_OUT, p + ".js"));
const V3 = req("site/v3/index");
const { loadTemplateBlueprint } = req("templates/loadBlueprint");
const { getCatalogTemplate } = req("templates/registry");
const { HABIB_FOLIO_BLUEPRINT } = req("templates/habib-folio/v3Blueprint");
const { makeSnapshot, openSnapshot } = req("site/snapshot");
const { saveWebsite, loadWebsite } = req("site/editor/websiteStorage");
const root = path.resolve(__dirname, "../..");

test("Habib Folio catalogue lazy-loads a valid template with six main and four native case-study pages", async () => {
  const entry = await loadTemplateBlueprint("habib-folio");
  assert.ok(entry?.valid, JSON.stringify(V3.getV3BlueprintEntry("habib-folio")?.issues));
  assert.equal(getCatalogTemplate("habib-folio").nicheId, "portfolio");
  assert.equal(entry.blueprint, HABIB_FOLIO_BLUEPRINT);
  const doc = V3.createV3TemplateCopyDocument(entry.blueprint);
  assert.deepEqual(doc.pages.slice(0, 6).map(p => p.title), ["Home", "My Work", "My Services", "About", "Contact", "Resume"]);
  assert.equal(doc.pages.filter(p => p.kind === "detail").length, 4);
  for (const item of doc.pages[1].sections[0].data.items) {
    const target = doc.pages.find(p => p.id === item.link.value);
    assert.ok(target && target.kind === "detail" && target.sections.some(s => s.type === "core.gallery"));
  }
  for (const url of new Set(JSON.stringify(doc).match(/\/v3-assets\/habib-folio\/[\w.-]+/g))) {
    assert.ok(fs.existsSync(path.join(root, "public", url)), url);
  }
  const bindings = V3.inspectV3PitchBindings(doc);
  assert.equal(bindings.length, 8);
  assert.ok(bindings.every(b => b.status === "bound"));
  assert.ok(bindings.every(b => !/media|link/.test(b.binding.fieldPath)));
});

test("Habib Folio edits Pitch text and Build media, links and repeated content without a special document model", async () => {
  const doc = V3.createV3TemplateCopyDocument(HABIB_FOLIO_BLUEPRINT);
  const edited = V3.updateV3PitchBinding(doc, "profession", "Brand Designer");
  assert.ok(edited.ok, edited.reason);
  const hero = d => d.pages[0].sections.find(s => s.id === "folio-hero");
  assert.equal(hero(edited.doc).data.profession, "Brand Designer");
  const photo = { url: "/v3-assets/habib-folio/fieldwork.svg", alt: "New profile image" };
  let changed = V3.updateSectionData(edited.doc, "page-home", "folio-hero", "media", photo);
  changed = V3.setButtonConfig(changed, "page-home", "folio-hero", "primary", { ...hero(changed).buttons.primary,
    link: { type: "page", value: "page-about" },
  });
  changed = V3.updateListItem(changed, "page-home", "folio-featured", "items", "fieldwork", { title: "Revised project" });
  assert.equal(hero(changed).data.media.alt, "New profile image");
  assert.equal(hero(changed).buttons.primary.link.value, "page-about");
  assert.equal(changed.pages[0].sections.find(s => s.id === "folio-featured").data.items[0].title, "Revised project");
  assert.ok(V3.parseWebsiteDocumentV3(changed).ok);
  const map = new Map();
  const store = { getItem: k => map.get(k) ?? null, setItem: (k,v) => map.set(k,v), removeItem: k => map.delete(k) };
  assert.ok(saveWebsite(store, changed.websiteId, changed).ok);
  const reopened = hero(loadWebsite(store, changed.websiteId).doc);
  assert.equal(reopened.data.media.alt, "New profile image");
  assert.deepEqual(reopened.elementMotion, { heading: "fade-up", body: "fade-up" });
  const snapshot = await makeSnapshot(changed, "2026-12-24T00:00:00Z");
  assert.ok(snapshot.ok, snapshot.reason);
  const restored = await openSnapshot(snapshot.fragment);
  assert.ok(restored.ok);
  assert.equal(hero(restored.doc).buttons.primary.link.value, "page-about");
  assert.deepEqual(hero(restored.doc).elementMotion, reopened.elementMotion);
});
