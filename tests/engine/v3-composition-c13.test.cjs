const test=require('node:test'),assert=require('node:assert/strict'),path=require('node:path');const req=p=>require(path.join(process.env.TEST_OUT,p));
const v3=req('site/v3/index.js'),{createMaisonWebsiteDocument}=req('site/v3/maisonBlueprint.js'),{resolveCuratedComposition}=req('site/v3/composition.js'),{makeSnapshot,openSnapshot}=req('site/snapshot.js');
const lookup=(d,v)=>{for(const page of d.pages){const section=page.sections.find(s=>s.variant===v);if(section)return{page,section}}throw Error(v)};
const set=(d,v,opts)=>{const {page,section}=lookup(d,v);return Object.entries(opts).reduce((doc,[k,val])=>v3.setSectionOption(doc,page.id,section.id,k,val),d)};
test('C1.3 editorial arrangements validated and scoped to supported variants, original defaults stay unchanged',()=>{
 const doc=createMaisonWebsiteDocument();
 for(const [variant,choices] of [['editorial-narrative',['image-led','copy-led','photo-spread']],['curated-mosaic',['staggered-grid','feature-grid']],['project-journal',['image-led','copy-led']]]){
  const {page,section}=lookup(doc,variant), schema=v3.defaultV3Registry.getVariant(section.type,variant);
  assert.equal(resolveCuratedComposition(section.options,schema).active,false);
  for(const layout of choices){
   const edited=set(doc,variant,{editorialLayout:layout});
   assert.equal(resolveCuratedComposition(lookup(edited,variant).section.options,schema).layout,layout);
   assert.deepEqual(lookup(edited,variant).section.data,section.data);
   assert.deepEqual(set(edited,variant,{editorialLayout:'original'}),doc);
  }
  assert.equal(v3.setSectionOption(doc,page.id,section.id,'editorialLayout','arbitrary-css'),doc);
  assert.equal(resolveCuratedComposition({editorialLayout:'arbitrary-css'},schema).active,false);
 }
});
test('C1.3 composes image direction, typography, surface, mask and layout with immutable history/draft snapshots',async()=>{
 const doc=createMaisonWebsiteDocument();
 let h=v3.createV3History(doc);
 h=v3.commitV3History(h,d=>set(d,'editorial-narrative',{editorialLayout:'photo-spread',surfaceTreatment:'architectural-curve',imageMask:'arch',layeringIntensity:'expressive'}));
 h=v3.commitV3History(h,d=>set(d,'curated-mosaic',{editorialLayout:'staggered-grid',surfaceTreatment:'editorial-inset',imageMask:'editorial-frame',layeringIntensity:'subtle'}));
 h=v3.commitV3History(h,d=>set(d,'project-journal',{editorialLayout:'image-led',imageMask:'sculpted-corner',layeringIntensity:'expressive'}));
 assert.equal(lookup(v3.undoV3History(h).present,'project-journal').section.options?.editorialLayout,undefined);
 assert.deepEqual(v3.redoV3History(v3.undoV3History(h)).present,h.present);
 const edited=h.present,{page,section}=lookup(edited,'editorial-narrative');
 const media={...section.data.media,responsive:{mobile:{ratio:'square',fit:'contain'}}};
 const combined=v3.updateSectionData(edited,page.id,section.id,'media',media);
 assert.equal(v3.parseWebsiteDocumentV3(combined).ok,true);
 const m=await makeSnapshot(combined,new Date().toISOString());assert.equal(m.ok,true,m.reason);
 const opened=await openSnapshot(m.fragment);assert.equal(opened.ok,true,opened.reason);
 assert.equal(lookup(opened.doc,'curated-mosaic').section.options.editorialLayout,'staggered-grid');
 assert.equal(lookup(opened.doc,'project-journal').section.options.layeringIntensity,'expressive');
 assert.deepEqual(lookup(opened.doc,'editorial-narrative').section.data.media.responsive,media.responsive);
});

test("C1.3 image sizes preserve original mosaic and choose bounded layouts for complete/incomplete rows",()=>{
 const {editorialNarrativeMediaSizes,editorialMosaicMediaSizes,mosaicMediaSizes,gridMediaSizes,V3_MEDIA_SIZES}=req("site/v3/mediaSizes.js");
 assert.equal(editorialMosaicMediaSizes("original",7,0,4),mosaicMediaSizes(7));
 assert.equal(editorialNarrativeMediaSizes("original"),V3_MEDIA_SIZES.fiveTwelfths);
 assert.equal(editorialNarrativeMediaSizes("photo-spread"),V3_MEDIA_SIZES.content);
 assert.match(editorialNarrativeMediaSizes("image-led"),/820px/);
 assert.equal(editorialMosaicMediaSizes("feature-grid",7,0,4),V3_MEDIA_SIZES.content);
 assert.equal(editorialMosaicMediaSizes("staggered-grid",7,1,6),gridMediaSizes(3,2));
 assert.match(editorialMosaicMediaSizes("staggered-grid",7,3,4),/760px/);
 assert.equal(editorialMosaicMediaSizes("staggered-grid",7,3,5),gridMediaSizes(2,2));
});
