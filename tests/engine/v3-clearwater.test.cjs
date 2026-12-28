const {test}=require("node:test");
const assert=require("node:assert/strict");
const path=require("node:path");
const fs=require("node:fs");
const req=p=>require(path.join(process.env.TEST_OUT,p));

test("Clearwater is a valid library-first blueprint with editable waves, local media and a safe snapshot",async()=>{
  const {CLEARWATER_BLUEPRINT}=req("site/v3/clearwaterBlueprint.js");
  const {materializeBlueprint,resolveV3LinkTarget}=req("site/v3/blueprint.js");
  const {defaultV3Registry}=req("site/v3/starterSchemas.js");
  const {parseWebsiteDocumentV3}=req("site/v3/validate.js");
  const {makeSnapshot,openSnapshot}=req("site/snapshot.js");
  const doc=materializeBlueprint(CLEARWATER_BLUEPRINT,{websiteId:"site_v3_clearwater"});
  const checked=parseWebsiteDocumentV3(doc);
  assert.equal(checked.ok,true,JSON.stringify(checked));
  const page=doc.pages[0];
  const [hero,tiles,story]=page.sections;
  assert.equal(hero.variant,"split-feature");
  assert.equal(hero.options.composition,"wave");
  assert.equal(hero.options.waveMedia,"background");
  assert.equal(hero.data.media.url,"/v3-assets/clearwater/repair-hero.webp");
  assert.equal(tiles.variant,"link-tiles");
  assert.equal(tiles.options.layout,"photo");
  assert.equal(story.options.waveEdges,true);
  for(const item of page.sections){
    const variant=defaultV3Registry.getVariant(item.type,item.variant);
    assert.ok(variant,item.variant);
    for(const media of [item.data.media,...(item.data.items??[]).map(x=>x.image)].filter(Boolean))
      assert.ok(fs.existsSync("public"+media.url),media.url);
  }
  for(const target of [...doc.chrome.navigation.map(x=>x.target),doc.chrome.mobileActionBar.primaryTarget])
    assert.ok(resolveV3LinkTarget(target,doc,page.id),JSON.stringify(target));
  const packed=await makeSnapshot(doc,"2026-12-28T00:00:00.000Z");
  assert.ok(packed.ok,packed.reason);
  const opened=await openSnapshot(packed.fragment);
  assert.ok(opened.ok);
  assert.equal(opened.doc.pages[0].sections[0].options.waveMedia,"background");
  assert.equal(opened.doc.pages[0].sections[2].options.waveEdges,true);
});
