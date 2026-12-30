const test=require('node:test'),assert=require('node:assert/strict'),path=require('node:path');const req=p=>require(path.join(process.env.TEST_OUT,p));
const v3=req('site/v3/index.js'), {createStudioDocumentForComponent:studio}=req('site/v3/studio/sampleData.js');
const {resolveThemeFinish,resolvePhotoScrim,finishActionConfig}=req('site/v3/themeFinishes.js');
const {INDUSTRY_PALETTES}=req('site/v3/industryPalettes.js'),{GLOBAL_THEME_PRESETS,findThemePreset}=req('site/themeCatalogue/index.js'),{contrastRatio}=req('site/brandtheme.js');
const {makeSnapshot,openSnapshot}=req('site/snapshot.js');
const section=(d,p,s)=>d.pages.find(page=>page.id===p).sections.find(sec=>sec.id===s);
test('Phase 4 palette inspiration reuses real presets across all eight industries',()=>{
 const ids=new Set([...v3.V3_PALETTES,...GLOBAL_THEME_PRESETS].map(x=>x.id));
 assert.equal(INDUSTRY_PALETTES.length,8);
 for(const g of INDUSTRY_PALETTES){assert(g.palettes.length>=3);for(const id of g.palettes)assert(ids.has(id),id);}
 assert(findThemePreset('olive-and-fig'));
});
test('Phase 4 finish and compact controls are opt-in, strictly validated, reversible and shareable',async()=>{
 const {doc,pageId,sectionId}=studio('core.about','editorial-narrative'), get=d=>section(d,pageId,sectionId);
 const v=v3.defaultV3Registry.getVariant(get(doc).type,get(doc).variant);
 assert.deepEqual(resolveThemeFinish(doc.design,get(doc),v).vars,{});
 assert.deepEqual(v3.setSectionOption(doc,pageId,sectionId,'surfaceFinish','original'),doc);
 assert.equal(v3.setSectionOption(doc,pageId,sectionId,'surfaceFinish','url(malicious)'),doc);
 let h=v3.createV3History(doc);
 for(const [k,val] of [['surfaceFinish','accent-paper'],['sectionDensity','compact'],['surfaceTreatment','architectural-curve'],['layeringIntensity','expressive']])h=v3.commitV3History(h,d=>v3.setSectionOption(d,pageId,sectionId,k,val));
 assert.equal(get(h.present).options.surfaceFinish,'accent-paper');
 assert.equal(resolveThemeFinish(h.present.design,get(h.present),v).compact,true);
 assert.deepEqual(v3.redoV3History(v3.undoV3History(h)).present,h.present);
 const explicit=v3.setSectionStyle(h.present,pageId,sectionId,{spacing:'spacious'});
 assert.equal(resolveThemeFinish(explicit.design,get(explicit),v).compact,false);
 const m=await makeSnapshot(h.present,new Date().toISOString());assert(m.ok,m.reason);
 const opened=await openSnapshot(m.fragment);assert(opened.ok,opened.reason);assert.deepEqual(get(opened.doc).options,get(h.present).options);
 const clone=v3.parseWebsiteDocumentV3(JSON.parse(JSON.stringify(h.present)));assert(clone.ok,clone.reason);
 for(const [type,variant] of [['core.hero','cinematic-video'],['core.hero','depth-layer'],['core.gallery','room-hotspots']]){
  const f=studio(type,variant);assert.equal(v3.setSectionOption(f.doc,f.pageId,f.sectionId,'surfaceFinish','accent-paper'),f.doc);
 }
});
test('Phase 4 all curated finishes keep text and accent legible on gradient and panel surfaces in both themes',()=>{
 const {doc,pageId,sectionId}=studio('core.about','editorial-narrative'), base=section(doc,pageId,sectionId);
 const variant=v3.defaultV3Registry.getVariant(base.type,base.variant);
 const designs=[...v3.V3_PALETTES.map(p=>({paletteId:p.id})),...GLOBAL_THEME_PRESETS.map(p=>({brandTheme:{preset:p.id}}))];
 for(const design of designs) for(const theme of ['light','dark'])for(const tone of ['default','soft','muted','contrast'])for(const finish of ['mineral-wash','editorial-gradient','accent-paper']){
  const s={...base,style:{tone},options:{...base.options,surfaceFinish:finish,surfaceTreatment:'editorial-inset'}};
  const result=resolveThemeFinish({...doc.design,...design,theme},s,variant);
  for(const bg of result.backgrounds)for(const k of ['--v3-text','--v3-text-muted','--v3-accent'])assert(contrastRatio(result.vars[k],bg)>=4.5,JSON.stringify({design,theme,tone,finish,bg,k,ink:result.vars[k]}));
  assert(contrastRatio(result.vars['--v3-on-accent'],result.vars['--v3-accent'])>=4.5);
 }
});
test('Phase 4 photo scrims are optional and permitted only on compatible photo canvases',async()=>{
 for(const [type,variant] of [['core.hero','immersive'],['core.cta','cinematic-invitation']]){
  const {doc,pageId,sectionId}=studio(type,variant), get=d=>section(d,pageId,sectionId),def=v3.defaultV3Registry.getVariant(type,variant);
  assert.equal(resolvePhotoScrim(doc.design,get(doc),def),undefined);
  const edited=v3.setSectionOption(doc,pageId,sectionId,'photoScrim','palette');
  assert.match(resolvePhotoScrim(doc.design,get(edited),def),/linear-gradient/);
  assert.equal(resolvePhotoScrim(doc.design,{...get(edited),options:{photoScrim:'even'}},def),'rgba(0,0,0,.72)');
  const slot=def.buttons[0],cfg={color:'custom',customColor:'#363636',style:'outline'};
  const withButton={...get(edited),buttons:{[slot.id]:cfg}};
  const adjusted=finishActionConfig(withButton,def,doc.design,slot);assert.notEqual(adjusted.customColor,cfg.customColor);assert.deepEqual(withButton.buttons[slot.id],cfg);
  const m=await makeSnapshot(edited,new Date().toISOString());assert(m.ok,m.reason);assert.equal(get((await openSnapshot(m.fragment)).doc).options.photoScrim,'palette');
 }
});
test('Phase 6 Olive & Fig palette keeps muted and accent copy readable on both page and surface without opted-in finishes',()=>{
 const {onColour}=req('site/brandtheme.js'),p=findThemePreset('olive-and-fig');
 for(const t of Object.values(p.tokens)){
  for(const bg of [t.page,t.surface]){
   for(const ink of [t.text,t.muted,t.accent])assert(contrastRatio(ink,bg)>=4.5,`${ink} on ${bg}`);
   assert(contrastRatio(t.primary,bg)>=3);
  }
  for(const fill of [t.primary,t.accent])assert(contrastRatio(onColour(fill),fill)>=4.5);
 }
});
