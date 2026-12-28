const {test}=require("node:test");
const assert=require("node:assert/strict");
const path=require("node:path");
const fs=require("node:fs");
const req=p=>require(path.join(process.env.TEST_OUT,p));
test("Northline is a valid, editable V3 blueprint with safe destinations and local media",async()=>{
  const {NORTHLINE_BLUEPRINT}=req("site/v3/northlineBlueprint.js");
  const {materializeBlueprint,resolveV3LinkTarget}=req("site/v3/blueprint.js");
  const {defaultV3Registry}=req("site/v3/starterSchemas.js");
  const {parseWebsiteDocumentV3}=req("site/v3/validate.js");
  const {makeSnapshot,openSnapshot}=req("site/snapshot.js");
  const doc=materializeBlueprint(NORTHLINE_BLUEPRINT,{websiteId:"site_v3_northline"});
  const checked=parseWebsiteDocumentV3(doc);
  assert.equal(checked.ok,true,JSON.stringify(checked));
  const home=doc.pages.find(x=>x.id===doc.homePageId);
  for(const section of home.sections) assert.ok(defaultV3Registry.getVariant(section.type,section.variant),section.variant);
  const gallery=home.sections.find(x=>x.variant==="expanding-panels");
  assert.equal(gallery.data.items.length,4);
  assert.ok(gallery.data.items.every(i=>fs.existsSync("public"+i.image.url)));
  for(const section of home.sections.filter(x=>x.variant==="link-tiles" || x.variant==="filter-rail"))
    for(const item of section.data.items) assert.ok(resolveV3LinkTarget(item.link,doc,home.id),item.id);
  const packed=await makeSnapshot(doc,"2026-12-28T00:00:00.000Z");
  assert.ok(packed.ok,packed.reason);
  const opened=await openSnapshot(packed.fragment);
  assert.ok(opened.ok);
  assert.deepEqual(opened.doc.pages[0].sections.find(x=>x.id===gallery.id).data.items,gallery.data.items);
});
