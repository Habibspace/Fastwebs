const test=require('node:test'),assert=require('node:assert/strict'),path=require('node:path');const req=p=>require(path.join(process.env.TEST_OUT,p));
const v3=req('site/v3/index.js'),{createStudioDocumentForComponent:studio}=req('site/v3/studio/sampleData.js'),{makeSnapshot,openSnapshot}=req('site/snapshot.js');
const get=(d,p,s)=>d.pages.find(x=>x.id===p).sections.find(x=>x.id===s);
const variants=[['core.gallery','image-comparison','comparisonLayout','plates'],['core.logos','credential-directory','credentialLayout','grid'],['core.contact','service-areas','coverageLayout','grid'],['core.features','amenity-directory','amenityLayout','columns'],['industry.practice-hours','split','imagePosition','left'],['signature.atelier-showcase','editorial','arrangement','grid']];
test('Phase 5 six commercial compositions have valid starter data, insertion, history, duplicate and frozen snapshots',async()=>{
 for(const [type,variant,key,value] of variants){
  const {doc,pageId,sectionId}=studio(type,variant),original=get(doc,pageId,sectionId);
  assert.equal(v3.parseWebsiteDocumentV3(doc).ok,true,type);
  const starter=v3.buildStarterDataForVariant(type,variant,v3.defaultV3Registry,doc);
  const added=v3.addSection(doc,pageId,type,variant,{starterData:starter});
  assert.notEqual(added,doc,type);assert.equal(v3.parseWebsiteDocumentV3(added).ok,true,type);
  assert.equal(v3.setSectionOption(doc,pageId,sectionId,key,'arbitrary'),doc);
  let h=v3.createV3History(doc);
  h=v3.commitV3History(h,d=>v3.setSectionOption(d,pageId,sectionId,key,value));
  h=v3.commitV3History(h,d=>v3.updateSectionData(d,pageId,sectionId,'heading','A custom business heading'));
  assert.equal(get(h.present,pageId,sectionId).options[key],value);assert.equal(get(v3.undoV3History(h).present,pageId,sectionId).data.heading,original.data.heading);
  assert.deepEqual(v3.redoV3History(v3.undoV3History(h)).present,h.present);
  const duplicated=v3.duplicateSection(h.present,pageId,sectionId),copy=duplicated.pages.find(p=>p.id===pageId).sections.find(s=>s.id!==sectionId&&s.type===type);
  assert(copy);assert.deepEqual(copy.data,get(h.present,pageId,sectionId).data);
  const m=await makeSnapshot(duplicated,new Date().toISOString());assert(m.ok,m.reason);const reopened=await openSnapshot(m.fragment);assert(reopened.ok,reopened.reason);
  assert.equal(get(reopened.doc,pageId,sectionId).options[key],value);assert.equal(get(reopened.doc,pageId,sectionId).data.heading,'A custom business heading');
 }
});
test('Phase 5 comparison uses two editable media assets, device directions, layout and safe variant switching',async()=>{
 const {doc,pageId,sectionId}=studio('core.gallery','image-comparison'),original=get(doc,pageId,sectionId);
 const photo={...original.data.before,responsive:{mobile:{url:'/v3-assets/sections/gallery-villa-pool.jpg',focalPoint:{x:.7,y:.3}}}};
 let d=v3.updateSectionData(doc,pageId,sectionId,'before',photo);
 assert.deepEqual(get(d,pageId,sectionId).data.after,original.data.after);
 assert.deepEqual(get(d,pageId,sectionId).data.before,photo);
 d=v3.setSectionOption(d,pageId,sectionId,'imageRatio','square');
 const m=await makeSnapshot(d,new Date().toISOString());assert(m.ok,m.reason);assert.deepEqual(get((await openSnapshot(m.fragment)).doc,pageId,sectionId).data.before,photo);
 const other=v3.changeVariant(d,pageId,sectionId,'curated-mosaic',{starterData:v3.buildStarterDataForVariant('core.gallery','curated-mosaic')});
 assert.equal(v3.parseWebsiteDocumentV3(other).ok,true);assert.equal(get(other,pageId,sectionId).variant,'curated-mosaic');assert.equal(get(other,pageId,sectionId).data.before,undefined);
 assert.equal(v3.changeVariant(other,pageId,sectionId,'image-comparison',{starterData:v3.buildStarterDataForVariant('core.gallery','image-comparison')}).pages[0].sections[0].variant,'image-comparison');
});
test('Phase 5 commercial rows, amenity grouping and safe appointment destinations use existing operations',()=>{
 for(const [type,variant,field] of [['core.logos','credential-directory','items'],['core.contact','service-areas','items'],['core.features','amenity-directory','items'],['industry.practice-hours','split','hours'],['signature.atelier-showcase','editorial','projects']]){
  const {doc,pageId,sectionId}=studio(type,variant),items=get(doc,pageId,sectionId).data[field];
  const edited=v3.addListItem(doc,pageId,sectionId,field,{...items[0],id:'inserted'});
  assert.equal(get(edited,pageId,sectionId).data[field].length,items.length+1);
  const shifted=v3.moveListItem(edited,pageId,sectionId,field,'inserted',-1);
  assert.equal(v3.parseWebsiteDocumentV3(shifted).ok,true,type);
  assert.equal(get(v3.removeListItem(shifted,pageId,sectionId,field,'inserted'),pageId,sectionId).data[field].length,items.length);
 }
 for(const [type,variant] of [['industry.practice-hours','split'],['core.contact','service-areas']]){
  const {doc,pageId,sectionId}=studio(type,variant);
  assert.equal(v3.updateSectionData(doc,pageId,sectionId,'ctaLink',{type:'url',value:'javascript:alert(1)'}),doc);
  const configured=v3.setButtonConfig(doc,pageId,sectionId,'cta',{link:{type:'url',value:'https://example.com/appointments'},shape:'pill'});
  assert.equal(get(configured,pageId,sectionId).buttons.cta.link.value,'https://example.com/appointments');assert.equal(v3.parseWebsiteDocumentV3(configured).ok,true);
 }
});
