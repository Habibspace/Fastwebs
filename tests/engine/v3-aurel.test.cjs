const {test}=require("node:test");
const assert=require("node:assert/strict");
const path=require("node:path");
const fs=require("node:fs");
const req=p=>require(path.join(process.env.TEST_OUT,p));

test("Aurel uses a valid editable V3 Depth Layer pair and real Buy and Rent destinations",async()=>{
  const {AUREL_BLUEPRINT}=req("site/v3/aurelBlueprint.js");
  const {materializeBlueprint,resolveV3LinkTarget}=req("site/v3/blueprint.js");
  const {parseWebsiteDocumentV3}=req("site/v3/validate.js");
  const {makeSnapshot,openSnapshot}=req("site/snapshot.js");
  const {depthPairStatus}=req("site/v3/depthLayer.js");
  const doc=materializeBlueprint(AUREL_BLUEPRINT,{websiteId:"site_v3_aurel_review"});
  const checked=parseWebsiteDocumentV3(doc);
  assert.equal(checked.ok,true,JSON.stringify(checked));
  const home=doc.pages.find(p=>p.id===doc.homePageId);
  const hero=home.sections[0];
  assert.equal(hero.variant,"depth-layer");
  assert.equal(hero.options.showcaseComposition,true);
  assert.equal(depthPairStatus(hero),"approved");
  for(const v of [hero.data.media,hero.data.foreground])assert.ok(fs.existsSync("public"+v.url),v.url);
  assert.equal(hero.data.quickLinks.length,5);
  assert.equal(hero.data.wordmark,"New Way Of Living");
  assert.ok(hero.data.showcaseIntro);
  for(const item of hero.data.quickLinks)assert.ok(resolveV3LinkTarget(item.target,doc,home.id),item.id);
  const buy=doc.pages.find(p=>p.slug==="/buy"),rent=doc.pages.find(p=>p.slug==="/rent");
  assert.equal(buy.sections[0].data.items.length,2);
  assert.equal(rent.sections[0].data.items.length,1);
  assert.ok(buy.sections[0].data.items.every(x=>x.category==="Buy"));
  assert.ok(rent.sections[0].data.items.every(x=>x.category==="Rent"));
  const packed=await makeSnapshot(doc,"2026-12-28T00:00:00.000Z");
  assert.ok(packed.ok,packed.reason);
  const opened=await openSnapshot(packed.fragment);
  assert.ok(opened.ok);
  assert.equal(opened.doc.pages[0].sections[0].data.wordmark,hero.data.wordmark);
  assert.equal(opened.doc.pages[0].sections[0].options.showcaseComposition,true);
  assert.equal(opened.doc.pages[0].sections[0].data.quickLinks[2].caption,"Collection");
  assert.equal(opened.doc.pages[0].sections[0].data.showcaseIntro,hero.data.showcaseIntro);
  const {withDepthSafeMediaEdit}=req("site/v3/depthLayer.js");
  for(const key of ["media","foreground"]){
    const edited=withDepthSafeMediaEdit(hero,{...hero.data,[key]:{...hero.data[key],url:"/test/replacement.webp"}});
    assert.equal(depthPairStatus(edited),"unconfirmed");
    assert.equal(edited.options.showcaseComposition,true);
  }
});

test("Gallery showcase edits use V3 Pitch and Build history and survive an offline snapshot",async()=>{
  const {AUREL_BLUEPRINT}=req("site/v3/aurelBlueprint.js");
  const {materializeBlueprint,resolveV3LinkTarget}=req("site/v3/blueprint.js");
  const {updateSectionData,updateListItem,setSectionOption}=req("site/v3/operations.js");
  const {updateV3PitchBinding}=req("site/v3/pitch.js");
  const {createV3History,commitV3History,undoV3History,redoV3History}=req("site/v3/editorHistory.js");
  const {makeSnapshot,openSnapshot}=req("site/snapshot.js");
  const doc=materializeBlueprint(AUREL_BLUEPRINT,{websiteId:"site_v3_aurel_edit"});
  const page=doc.homePageId,section="aurel-hero";
  const hero=d=>d.pages.find(p=>p.id===page).sections.find(s=>s.id===section);
  const {depthPairStatus}=req("site/v3/depthLayer.js");
  const imageEdit=commitV3History(createV3History(doc),d=>updateSectionData(d,page,section,"foreground",
    {...hero(d).data.foreground,url:"/v3-assets/safe-test-cutout.webp"}));
  assert.equal(depthPairStatus(hero(imageEdit.present)),"unconfirmed");
  assert.equal(depthPairStatus(hero(undoV3History(imageEdit).present)),"approved");
  const pitch=updateV3PitchBinding(doc,"heroTitle","Living With Curves");
  assert.ok(pitch.ok);
  assert.equal(hero(pitch.doc).data.wordmark,"Living With Curves");
  const history=commitV3History(createV3History(pitch.doc),d=>{
    d=updateSectionData(d,page,section,"showcaseLocation","New test location");
    d=updateListItem(d,page,section,"showcaseFacts","beds",{label:"4 bedrooms"});
    d=updateListItem(d,page,section,"quickLinks","location",{alternateLabel:"Terrace",alternateTarget:{type:"page",value:"page-terrace"}});
    return setSectionOption(d,page,section,"showBrandEmblem",false);
  });
  assert.equal(hero(history.present).data.showcaseLocation,"New test location");
  assert.equal(hero(history.present).data.showcaseFacts[1].label,"4 bedrooms");
  assert.notEqual(hero(history.present).options.showBrandEmblem,true);
  const undone=undoV3History(history);
  assert.equal(hero(undone.present).data.showcaseLocation,hero(doc).data.showcaseLocation);
  const restored=redoV3History(undone).present;
  assert.equal(hero(restored).data.showcaseLocation,"New test location");
  const packed=await makeSnapshot(restored,"2026-12-29T00:00:00.000Z");
  assert.ok(packed.ok,packed.reason);
  const reopened=await openSnapshot(packed.fragment);
  assert.ok(reopened.ok);
  const nav=hero(reopened.doc).data.quickLinks[1];
  assert.equal(nav.alternateLabel,"Terrace");
  assert.equal(resolveV3LinkTarget(nav.alternateTarget,reopened.doc,page).pageId,"page-terrace");
  assert.equal(hero(reopened.doc).data.wordmark,"Living With Curves");
  // A Pitch name is an intentionally scoped field, not a site-wide listing rename.
  const renamed=updateV3PitchBinding(doc,"featureTitle","New card title");
  assert.ok(renamed.ok);
  assert.equal(hero(renamed.doc).data.heading,"New card title");
  assert.equal(renamed.doc.pages.find(p=>p.id==="page-arc").title,"The Arc House");
});

test("Aurel uses registered opt-in V3 compositions and real collection destinations",async()=>{
  const {AUREL_BLUEPRINT}=req("site/v3/aurelBlueprint.js");
  const {materializeBlueprint,resolveV3LinkTarget}=req("site/v3/blueprint.js");
  const {parseWebsiteDocumentV3}=req("site/v3/validate.js");
  const {setSectionOption}=req("site/v3/operations.js");
  const {createV3History,commitV3History,undoV3History}=req("site/v3/editorHistory.js");
  const {makeSnapshot,openSnapshot}=req("site/snapshot.js");
  const doc=materializeBlueprint(AUREL_BLUEPRINT,{websiteId:"site_v3_aurel_full"});
  const page=doc.pages.find(p=>p.id===doc.homePageId);
  const get=id=>page.sections.find(s=>s.id===id);
  for(const id of ["aurel-collection","aurel-story","aurel-collections","aurel-finder","aurel-experience","aurel-contact"]){
    assert.equal(get(id).options.sculptedSurface,true,id);
  }
  assert.equal(doc.chrome.footer.options.sculptedSurface,true);
  assert.equal(get("aurel-hero").options.sculptedSurface,undefined);
  const choices=get("aurel-collections").data.items;
  assert.deepEqual(choices.map(x=>resolveV3LinkTarget(x.link,doc,page.id).pageId),["page-buy","page-rent"]);
  assert.ok(fs.existsSync("public"+get("aurel-story").data.media.url));
  const hist=commitV3History(createV3History(doc),d=>setSectionOption(d,page.id,"aurel-story","sculptedSurface",false));
  assert.notEqual(hist.present.pages[0].sections.find(s=>s.id==="aurel-story").options.sculptedSurface,true);
  const restored=undoV3History(hist).present;
  assert.equal(restored.pages[0].sections.find(s=>s.id==="aurel-story").options.sculptedSurface,true);
  assert.equal(parseWebsiteDocumentV3(restored).ok,true);
  const packed=await makeSnapshot(restored,"2026-12-29T00:00:00.000Z");
  assert.ok(packed.ok,packed.reason);
  const reopened=await openSnapshot(packed.fragment);
  assert.ok(reopened.ok);
  assert.equal(reopened.doc.pages[0].sections.find(s=>s.id==="aurel-experience").data.items.length,4);
});
