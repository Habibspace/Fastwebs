const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const req = p => require(path.join(process.env.TEST_OUT,p));
const {AXIOMA_BLUEPRINT} = req("site/v3/axiomaBlueprint.js");
const {materializeBlueprint,resolveV3LinkTarget} = req("site/v3/blueprint.js");
const {defaultV3Registry} = req("site/v3/starterSchemas.js");
const {parseWebsiteDocumentV3} = req("site/v3/validate.js");
const {depthPairStatus} = req("site/v3/depthLayer.js");
const {createStudioDocumentForComponent} = req("site/v3/studio/sampleData.js");
const {makeSnapshot,openSnapshot} = req("site/snapshot.js");
const {setWebsiteMotion,updateSectionData,duplicateSection,changeVariant} = req("site/v3/operations.js");
const setup=()=>materializeBlueprint(AXIOMA_BLUEPRINT,{websiteId:"site_v3_test_axioma"});
const home=doc=>doc.pages.find(page=>page.id===doc.homePageId);

test("AXIOMA materializes through shared V3 sections, targets, and Pitch bindings",()=>{
 const doc=setup();
 assert.ok(parseWebsiteDocumentV3(doc).ok);
 assert.equal(home(doc).sections.length,5);
 assert.equal(depthPairStatus(home(doc).sections[0]),"approved");
 for(const link of doc.chrome.navigation)assert.ok(resolveV3LinkTarget(link.target,doc,doc.homePageId),link.id);
 for(const panel of home(doc).sections){
   if(panel.type==="core.about" || panel.type==="core.project"){
      for(const card of panel.data.items){
        const link=resolveV3LinkTarget(card.link,doc,doc.homePageId);
        assert.equal(link?.kind,"page",card.title);
        assert.ok(fs.statSync("public"+card.image.url).size>1000);
      }
   }
 }
 for(const binding of Object.values(doc.pitchBindings)){
    assert.ok(home(doc).sections.some(s=>s.id===binding.sectionId));
 }
});

test("AXIOMA editable Depth Layer and editorial rail options survive history-compatible operations and snapshots",async()=>{
 let doc=setup();
 const pid=doc.homePageId;
 doc=updateSectionData(doc,pid,"architecture-hero","heading","New studio heading");
 assert.equal(home(doc).sections[0].data.heading,"New studio heading");
 const dup=duplicateSection(doc,pid,"architecture-about");
 assert.equal(home(dup).sections.filter(s=>s.variant==="statement-rail").length,2);
 assert.deepEqual(home(dup).sections[2].elementMotion,home(dup).sections[1].elementMotion);
 const switched=changeVariant(dup,pid,"architecture-about","split-details");
 assert.equal(home(switched).sections[1].elementMotion,undefined);
 const frozen=await makeSnapshot(setWebsiteMotion(dup,false),"2026-12-24T00:00:00Z");
 assert.equal(frozen.ok,true,frozen.reason);
 const restored=await openSnapshot(frozen.fragment);
 assert.equal(restored.ok,true,restored.reason);
 assert.equal(restored.doc.motion,"off");
 assert.equal(home(restored.doc).sections[0].data.heading,"New studio heading");
 assert.equal(depthPairStatus(home(restored.doc).sections[0]),"approved");
});

test("AXIOMA is registered lazily as an Architecture template with responsive catalogue artwork",async()=>{
 const registry=fs.readFileSync("src/site/v3/starterRenderers.tsx","utf8");
 for(const [type,variant] of [["core.about","statement-rail"],["core.services","image-rail"],["core.project","filter-rail"]]){
   assert.ok(defaultV3Registry.getVariant(type,variant));
   assert.ok(registry.includes(`"${type}/${variant}": V3EditorialRail`));
   assert.ok(parseWebsiteDocumentV3(createStudioDocumentForComponent(type,variant).doc).ok);
 }
 const {PUBLIC_TEMPLATE_CATALOG,TEMPLATE_PUBLIC_NICHE_IDS}=req("templates/catalogMeta.js");
 const {loadTemplateBlueprint}=req("templates/loadBlueprint.js");
 const {getV3BlueprintEntry}=req("site/v3/blueprintRegistry.js");
 const {TEMPLATE_THUMBNAIL_RESPONSIVE}=req("templates/thumbnailResponsive.generated.js");
 const [card]=PUBLIC_TEMPLATE_CATALOG.filter(t=>t.id==="axioma");
 assert.ok(card?.available);
 assert.equal(PUBLIC_TEMPLATE_CATALOG.filter(t=>t.id==="axioma").length,1);
 assert.equal(TEMPLATE_PUBLIC_NICHE_IDS.axioma,"architecture");
 assert.equal(card.defaultBrandName,AXIOMA_BLUEPRINT.defaultBrand.name);
 assert.equal(card.thumbnailWidth,760);
 assert.equal(card.thumbnailHeight,1525);
 assert.equal(getV3BlueprintEntry("axioma"),undefined);
 assert.deepEqual(TEMPLATE_THUMBNAIL_RESPONSIVE[card.thumbnailUrl].map(x=>x.width),[320,480,760]);
 for(const candidate of TEMPLATE_THUMBNAIL_RESPONSIVE[card.thumbnailUrl]) {
   assert.ok(fs.statSync("public"+candidate.url).size<135_000);
 }
 const registered=await loadTemplateBlueprint("AXIOMA");
 assert.equal(registered?.blueprint.id,"axioma");
 assert.equal(registered?.available,true);
});
test("AXIOMA creates, edits, saves, and reopens through the shared website adapter and history",async()=>{
 const {createCloudWebsite,saveCloudWebsite,loadCloudWebsite}=req("site/editor/cloudWebsites.js");
 const {updateV3PitchBinding}=req("site/v3/pitch.js");
 const {createV3History,commitV3History,undoV3History,redoV3History}=req("site/v3/editorHistory.js");
 const {setButtonConfig,updateListItem,updateDesign}=req("site/v3/operations.js");
 const timestamp="2026-12-24T00:00:00.000Z";
 const owner="axioma-test-owner";
 let row;
 const clone=x=>structuredClone(x);
 const adapter={
   getSessionUserId:async()=>owner,
   insertRow:async input=>{row={...clone(input),revision:1,created_at:timestamp,updated_at:timestamp};return {ok:true,data:clone(row)};},
   getRow:async(ownerId,id)=>({ok:true,data:ownerId===owner && id===row?.id ? clone(row) : null}),
   updateRowWithRevision:async({ownerId,websiteId,expectedRevision,document})=>{
     if(ownerId!==owner || websiteId!==row.id || expectedRevision!==row.revision)return {ok:true,data:null};
     row={...row,document:clone(document),revision:row.revision+1};
     return {ok:true,data:clone(row)};
   },
 };
 const created=await createCloudWebsite(adapter,owner,"axioma",new Date(timestamp),{brandName:"AXIOMA test studio"});
 assert.equal(created.ok,true,created.message);
 assert.equal(created.site.doc.brand.name,"AXIOMA test studio");
 const p=updateV3PitchBinding(created.site.doc,"headline","New hero text");
 assert.equal(p.ok,true,p.reason);
 let h=createV3History(p.doc);
 const id=p.doc.homePageId;
 const hero=home(p.doc).sections[0];
 h=commitV3History(h,d=>updateSectionData(d,id,hero.id,"media",{ ...hero.data.media,url:"/v3-assets/axioma/aurora.webp" }));
 assert.equal(depthPairStatus(home(h.present).sections[0]),"unconfirmed");
 assert.equal(Object.hasOwn(home(h.present).sections[0].options,"confirmDepthPair"),false);
 const changedPairSnapshot=await makeSnapshot(h.present,timestamp);
 assert.equal(changedPairSnapshot.ok,true,changedPairSnapshot.reason);
 const changedPairReopened=await openSnapshot(changedPairSnapshot.fragment);
 assert.equal(changedPairReopened.ok,true,changedPairReopened.reason);
 assert.deepEqual(changedPairReopened.doc,h.present);
 h=undoV3History(h);
 assert.equal(depthPairStatus(home(h.present).sections[0]),"approved");
 h=redoV3History(h);
 assert.equal(depthPairStatus(home(h.present).sections[0]),"unconfirmed");
 h=undoV3History(h);
 h=commitV3History(h,d=>setButtonConfig(d,id,hero.id,"primary",{...hero.buttons.primary,link:{type:"section",value:"architecture-about"}}));
 h=commitV3History(h,d=>updateListItem(d,id,"architecture-projects","items","ridge",{category:"Renovations"}));
 h=commitV3History(h,d=>setWebsiteMotion(updateDesign(d,{theme:"dark"}),false));
 const saved=await saveCloudWebsite(adapter,owner,created.websiteId,h.present,1);
 assert.equal(saved.ok,true,saved.message);
 const loaded=await loadCloudWebsite(adapter,owner,created.websiteId);
 assert.equal(loaded.kind,"ok");
 assert.equal(loaded.site.revision,2);
 const doc=loaded.site.doc;
 assert.equal(home(doc).sections[0].data.heading,"New hero text");
 assert.equal(home(doc).sections[0].buttons.primary.link.value,"architecture-about");
 assert.equal(home(doc).sections[3].data.items[0].category,"Renovations");
 assert.equal(doc.design.theme,"dark");
 assert.equal(doc.motion,"off");
});
