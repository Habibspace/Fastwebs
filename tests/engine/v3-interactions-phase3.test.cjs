// Phase 3: allowlisted motion/interaction lifecycle, immutable history and frozen snapshots.
const test=require('node:test'),assert=require('node:assert/strict'),path=require('node:path');
const req=p=>require(path.join(process.env.TEST_OUT,p));
const v3=req('site/v3/index.js'),{createStudioDocumentForComponent}=req('site/v3/studio/sampleData.js');
const {makeSnapshot,openSnapshot}=req('site/snapshot.js');
const {scrollPhotoProgress,scrollPhotoTransform}=req('site/v3/editorialScroll.js');
const {visibleViewport}=req('site/v3/visibleViewport.js');
const {nextTabIndex}=req('site/v3/rovingTabs.js');
const get=(d,p,s)=>d.pages.find(x=>x.id===p).sections.find(x=>x.id===s);
const studio=(type,variant)=>createStudioDocumentForComponent(type,variant);
test('Phase 3 gallery interaction controls default off and persist validated alternate media, history and sharing',async()=>{
 const {doc,pageId,sectionId}=studio('core.gallery','curated-mosaic');
 const original=get(doc,pageId,sectionId);
 for(const [key,value] of [['lightbox',false],['galleryTransition','instant'],['photoHover','original'],['scrollPhoto','original']])assert.deepEqual(v3.setSectionOption(doc,pageId,sectionId,key,value),doc);
 for(const [key,value] of [['lightbox','yes'],['galleryTransition','spin'],['photoHover','rotate'],['scrollPhoto',999]])assert.equal(v3.setSectionOption(doc,pageId,sectionId,key,value),doc);
 let h=v3.createV3History(doc);
 for(const [key,value] of [['lightbox',true],['galleryTransition','slide'],['photoHover','swap'],['scrollPhoto','drift']])h=v3.commitV3History(h,d=>v3.setSectionOption(d,pageId,sectionId,key,value));
 const alt={url:'/v3-assets/sections/gallery-villa-pool.jpg',alt:'A second photograph',responsive:{mobile:{url:'/v3-assets/aurel/horizon-room.webp',focalPoint:{x:.3,y:.6}}}};
 h=v3.commitV3History(h,d=>v3.updateListItem(d,pageId,sectionId,'items',original.data.items[0].id,{alternateImage:alt}));
 assert.deepEqual(get(h.present,pageId,sectionId).data.items[0].alternateImage,alt);
 assert.equal(get(v3.undoV3History(h).present,pageId,sectionId).data.items[0].alternateImage,undefined);
 assert.deepEqual(v3.redoV3History(v3.undoV3History(h)).present,h.present);
 const parsed=v3.parseWebsiteDocumentV3(JSON.parse(JSON.stringify(h.present)));assert.equal(parsed.ok,true,parsed.reason);
 const m=await makeSnapshot(parsed.doc,new Date().toISOString());assert.equal(m.ok,true,m.reason);
 const reopened=await openSnapshot(m.fragment);assert.equal(reopened.ok,true,reopened.reason);
 assert.deepEqual(get(reopened.doc,pageId,sectionId).data.items[0].alternateImage,alt);
 assert.equal(get(reopened.doc,pageId,sectionId).options.lightbox,true);
 const hide=v3.setSectionOption(h.present,pageId,sectionId,'photoHover','original');
 assert.deepEqual(get(hide,pageId,sectionId).data.items[0].alternateImage,alt);
 assert.deepEqual(v3.setSectionOption(hide,pageId,sectionId,'photoHover','swap'),h.present);
});
test('Phase 3 curated sequences and stagger use existing motion precedence and strict compatibility',()=>{
 for(const [type,variant] of [['core.about','editorial-narrative'],['core.about','split-details'],['core.features','split-benefits'],['core.project','editorial-case-study'],['core.process','media-steps']]){
  const {doc,pageId,sectionId}=studio(type,variant),d=v3.setSectionMotion(doc,pageId,sectionId,'editorial-image-first');
  const section=get(d,pageId,sectionId);
  assert.equal(section.motion,'editorial-image-first');
  const active=v3.resolveSectionEntranceV3(section);assert.equal(active.kind,'elements');assert.equal(active.choreography,'editorial-image-first');
  assert.ok(['reveal-left','reveal-right'].includes(active.recipe.media));
  assert.equal(get(v3.setSectionMotion(d,pageId,sectionId,'none'),pageId,sectionId).motion,undefined);
  assert.equal(v3.parseWebsiteDocumentV3(d).ok,true);
 }
 for(const [t,v] of [['core.gallery','curated-mosaic'],['core.gallery','project-journal'],['core.project','filter-rail'],['core.features','split-benefits'],['core.process','media-steps']])assert.equal(v3.supportsSectionStaggerV3(t,v),true);
 const {doc,pageId,sectionId}=studio('core.hero','depth-layer');
 assert.equal(v3.setSectionMotion(doc,pageId,sectionId,'editorial-text-first'),doc);
 assert.equal(v3.setSectionOption(doc,pageId,sectionId,'scrollPhoto','drift'),doc);
});
test('Phase 3 scroll transforms are finite and bounded, frame mapping and roving tab keys are safe',()=>{
 assert.equal(scrollPhotoProgress(700,400,0,700),0);
 assert.equal(scrollPhotoProgress(-400,400,0,700),1);
 assert.equal(scrollPhotoProgress(0,0,0,0),.5);
 for(const p of [-100,0,.5,1,100,NaN])for(const h of [1,50,400,1200]) {
  const drift=scrollPhotoTransform('drift',p,h);assert(Math.abs(drift.shift)<=18&&drift.scale<=1.116&&drift.scale>=1);
  const focus=scrollPhotoTransform('focus',p,h);assert.equal(focus.shift,0);assert(focus.scale>=1&&focus.scale<=1.08);
 }
 const parent={innerHeight:800};
 const view={innerHeight:2000,parent,frameElement:{tagName:'IFRAME',clientHeight:2000,getBoundingClientRect:()=>({top:-300,height:1600})}};
 const mapped=visibleViewport(view,true);assert.equal(mapped.top,375);assert.equal(mapped.height,1000);assert.equal(mapped.scroller,parent);
 assert.equal(visibleViewport(view,false).height,2000);
 assert.equal(nextTabIndex('ArrowRight',2,3),0);assert.equal(nextTabIndex('ArrowLeft',0,3),2);
 assert.equal(nextTabIndex('ArrowDown',2,3,true),0);assert.equal(nextTabIndex('ArrowUp',0,3,true),2);
 assert.equal(nextTabIndex('Home',2,3),0);assert.equal(nextTabIndex('End',0,3),2);assert.equal(nextTabIndex('Tab',0,3),undefined);
});
test('Phase 3 story layout validates and protected photo canvases cannot receive new scroll/hover/lightbox options',async()=>{
 const {doc,pageId,sectionId}=studio('core.process','media-steps');
 const next=v3.setSectionOption(doc,pageId,sectionId,'storyLayout','sticky-steps');
 assert.equal(get(next,pageId,sectionId).options.storyLayout,'sticky-steps');
 assert.deepEqual(v3.setSectionOption(next,pageId,sectionId,'storyLayout','original'),doc);
 assert.equal(v3.setSectionOption(doc,pageId,sectionId,'storyLayout','invalid'),doc);
 const m=await makeSnapshot(next,new Date().toISOString());assert.equal(m.ok,true,m.reason);
 assert.equal(get((await openSnapshot(m.fragment)).doc,pageId,sectionId).options.storyLayout,'sticky-steps');
 for(const [type,variant] of [['core.hero','depth-layer'],['core.hero','cinematic-video'],['core.gallery','room-hotspots']]){
  const result=studio(type,variant);
  for(const [key,value] of [['scrollPhoto','drift'],['photoHover','swap'],['lightbox',true]])assert.equal(v3.setSectionOption(result.doc,result.pageId,result.sectionId,key,value),result.doc);
 }
});
