// C1.2: strict device overrides, immutable document history, snapshots and storage traversal.
const test = require("node:test");
const assert = require("node:assert/strict");
const path = require("node:path");
const req = p => require(path.join(process.env.TEST_OUT, p));
const v3 = req("site/v3/index.js");
const { AUREL_BLUEPRINT } = req("site/v3/aurelBlueprint.js");
const { mediaDeviceAtWidth, resolveDeviceMedia, updateDeviceMedia } = req("site/v3/artDirection.js");
const { normalizeMediaAsset, mediaAssetsEqual } = req("site/v3/preview/inlineMedia.js");
const { makeSnapshot, openSnapshot } = req("site/snapshot.js");
const { saveWebsite, loadWebsite } = req("site/editor/websiteStorage.js");
const make = () => v3.materializeBlueprint(AUREL_BLUEPRINT,{websiteId:"site_art_direction"});
const find = doc => {const page=doc.pages.find(p=>p.sections.some(s=>s.id==="aurel-story"));return {page,section:page.sections.find(s=>s.id==="aurel-story")}};
const edit = (doc,media) => {const {page,section}=find(doc);return v3.updateSectionData(doc,page.id,section.id,"media",media)};
const base = {url:"/original.webp",alt:"A building",focalPoint:{x:.3,y:.4}};
const override = {url:"/phone.webp",focalPoint:{x:.75,y:.2},ratio:"portrait",fit:"contain"};

test("C1.2 validates bounded responsive media, omits empty overrides and rejects invalid inputs",()=>{
  assert.deepEqual(v3.parseMediaAssetV3(base,true).value,base);
  const media=updateDeviceMedia(base,"mobile",override);
  assert.deepEqual(v3.parseMediaAssetV3(media,true).value,media);
  const empty=v3.parseMediaAssetV3({...base,responsive:{mobile:{},tablet:{url:""}}},true);
  assert.deepEqual(empty.value,base);
  for (const responsive of [{phone:{}},{mobile:{url:null}},{mobile:{url:"javascript:alert(1)"}},{mobile:{ratio:"100rem"}},{mobile:{fit:"fill"}},{mobile:{focalPoint:{x:2,y:0}}},{mobile:{alt:"different"}},{mobile:{responsive:{}}},null]) assert.equal(v3.parseMediaAssetV3({...base,responsive},true).ok,false,JSON.stringify(responsive));
  assert.deepEqual(updateDeviceMedia(media,"mobile",undefined),base);
});
test("C1.2 selects device source, framing and crop without cross-device inheritance",()=>{
  const media=updateDeviceMedia(updateDeviceMedia(base,"mobile",override),"tablet",{focalPoint:{x:.1,y:.3}});
  for(const [width,device] of [[320,"mobile"],[639,"mobile"],[640,"tablet"],[768,"tablet"],[1023,"tablet"],[1024,"desktop"],[1440,"desktop"]])assert.equal(mediaDeviceAtWidth(width),device);
  assert.equal(resolveDeviceMedia(media,"desktop").url,base.url);
  assert.equal(resolveDeviceMedia(media,"tablet").url,base.url);
  assert.deepEqual(resolveDeviceMedia(media,"tablet").focalPoint,{x:.1,y:.3});
  assert.equal(resolveDeviceMedia(media,"mobile").url,override.url);
  assert.equal(resolveDeviceMedia(media,"mobile").alt,base.alt);
  assert.equal(resolveDeviceMedia(media,"mobile").ratio,"portrait");
  assert.equal(resolveDeviceMedia(media,"mobile").fit,"contain");
  assert.equal(mediaAssetsEqual(media,base),false);
  assert.deepEqual(normalizeMediaAsset(media).responsive,media.responsive);
});
test("C1.2 document operations preserve responsive fields through history, serialization, duplicate and snapshots",async()=>{
  const doc=make(), original=find(doc).section.data.media;
  const media=updateDeviceMedia(original,"mobile",override);
  const h=v3.commitV3History(v3.createV3History(doc),d=>edit(d,media));
  assert.deepEqual(find(h.present).section.data.media,media);
  assert.deepEqual(v3.undoV3History(h).present,doc);
  assert.deepEqual(v3.redoV3History(v3.undoV3History(h)).present,h.present);
  const parsed=v3.parseWebsiteDocumentV3(JSON.parse(JSON.stringify(h.present)));
  assert.equal(parsed.ok,true,parsed.reason);assert.deepEqual(find(parsed.doc).section.data.media,media);
  const {page,section}=find(h.present);
  const dup=v3.duplicateSection(h.present,page.id,section.id);
  assert.ok(dup.pages.find(p=>p.id===page.id).sections.some(s=>s.id!==section.id&&s.data.media?.responsive?.mobile?.url===override.url));
  const switched=v3.changeVariant(h.present,page.id,section.id,"split-details");
  assert.deepEqual(find(switched).section.data.media,media);
  const data=new Map(),store={getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v),removeItem:k=>data.delete(k),keys:()=>[...data.keys()]};
  assert.equal(saveWebsite(store,h.present.websiteId,h.present,new Date()).ok,true);
  assert.deepEqual(find(loadWebsite(store,h.present.websiteId).doc).section.data.media,media);
  const snapshot=await makeSnapshot(h.present,new Date().toISOString());assert.equal(snapshot.ok,true,snapshot.reason);
  const opened=await openSnapshot(snapshot.fragment);assert.equal(opened.ok,true,opened.reason);
  assert.deepEqual(find(opened.doc).section.data.media,media);
});
test("C1.2 discovers and replaces private alternate storage sources, including list items",()=>{
  const owned="storage://website-media/owner_alpha/site_art_direction/mobile.png";
  const alternate="storage://website-media/owner_alpha/site_art_direction/tablet.png";
  const doc=edit(make(),updateDeviceMedia(base,"mobile",{url:owned}));
  const page=doc.pages.find(p=>p.sections.some(s=>s.variant==="filter-rail"));
  const rail=page.sections.find(s=>s.variant==="filter-rail");
  const item=rail.data.items[0];
  item.image=updateDeviceMedia(item.image,"tablet",{url:alternate});
  assert.deepEqual(v3.collectCloudMediaUris(doc).sort(),[owned,alternate].sort());
  const replaced=v3.replaceCloudMediaUris(doc,new Map([[owned,"/frozen-phone.png"],[alternate,"/frozen-tablet.png"]]));
  assert.equal(find(replaced).section.data.media.responsive.mobile.url,"/frozen-phone.png");
  assert.equal(replaced.pages.find(p=>p.id===page.id).sections.find(s=>s.id===rail.id).data.items[0].image.responsive.tablet.url,"/frozen-tablet.png");
  assert.equal(find(doc).section.data.media.responsive.mobile.url,owned);
  assert.deepEqual(v3.collectCloudMediaUris(replaced),[]);
});
test("C1.2 schema only exposes responsive controls for safe photo fields",()=>{
  const rail=v3.defaultV3Registry.getVariant("core.project","filter-rail");
  assert.equal(rail.fields.find(f=>f.key==="items").itemFields.find(f=>f.key==="image").artDirection,"crop");
  const expanding=v3.defaultV3Registry.getVariant("core.gallery","expanding-panels");
  assert.equal(expanding.fields.find(f=>f.key==="items").itemFields.find(f=>f.key==="image").artDirection,"crop");
  for(const [type,variant,key,mode] of [["core.about","editorial-narrative","media","frame"],["core.features","split-benefits","media","frame"],["core.hero","cinematic-video","media","crop"],["core.hero","depth-layer","media",undefined],["core.hero","depth-layer","foreground",undefined]]){
    assert.equal(v3.defaultV3Registry.getVariant(type,variant).fields.find(f=>f.key===key).artDirection,mode);
  }
});
