const test = require("node:test");
const assert = require("node:assert/strict");
const path = require("node:path");
const req = p => require(path.join(process.env.TEST_OUT, p));
const v3 = req("site/v3/index.js");
const { AUREL_BLUEPRINT } = req("site/v3/aurelBlueprint.js");
const { CURATED_COMPOSITION_OPTIONS, resolveCuratedComposition, supportsCuratedComposition } = req("site/v3/composition.js");
const { makeSnapshot, openSnapshot } = req("site/snapshot.js");
const storage = req("site/editor/websiteStorage.js");
const library = req("site/editor/websiteLibrary.js");
const defaults = CURATED_COMPOSITION_OPTIONS.map(option => [option.key,option.defaultValue]);
const choices = {surfaceTreatment:"architectural-curve",imageMask:"arch",layeringIntensity:"expressive"};
const create = () => v3.materializeBlueprint(AUREL_BLUEPRINT,{websiteId:"site_composition_test"});
const find = (d, type) => {
  for (const page of d.pages) {
    const section=page.sections.find(s=>s.type===type && (s.variant==="editorial-narrative"||s.variant==="filter-rail"));
    if(section)return {page,section};
  }
  throw new Error("missing pilot");
};
const apply = (d, type, options=choices) => {
  const {page,section}=find(d,type);
  return Object.entries(options).reduce((next,[key,value])=>v3.setSectionOption(next,page.id,section.id,key,value),d);
};
test("C1.1 options apply only to explicitly compatible shared variants and default to no override",()=>{
  const supported=[];
  for(const component of v3.STARTER_V3_COMPONENTS) for(const variant of component.variants) {
    if(supportsCuratedComposition(variant)) supported.push(component.type+"/"+variant.id);
    const keys=variant.options?.map(o=>o.key)??[];
    assert.equal(keys.filter(k=>defaults.some(([key])=>k===key)).length,supportsCuratedComposition(variant)?3:0);
  }
  assert.deepEqual(supported.sort(),["core.about/editorial-narrative","core.gallery/curated-mosaic","core.gallery/project-journal","core.project/filter-rail"]);
  const doc=create();
  for(const type of ["core.about","core.project"]){
    const {section}=find(doc,type), variant=v3.defaultV3Registry.getVariant(section.type,section.variant);
    assert.equal(section.options.sculptedSurface,true);
    assert.equal(resolveCuratedComposition(section.options,variant).active,false);
    assert.deepEqual(apply(doc,type,Object.fromEntries(defaults)),doc);
  }
});
test("C1.1 strict schema rejects injection and unsupported sections, and resetting restores legacy options",()=>{
  const doc=create(),{page,section}=find(doc,"core.about");
  const variant=v3.defaultV3Registry.getVariant(section.type,section.variant);
  for(const [k,v] of [["surfaceTreatment","url(https://bad.example)"],["imageMask","custom-path"],["layeringIntensity",999]]){
    assert.equal(v3.setSectionOption(doc,page.id,section.id,k,v),doc);
    assert.equal(v3.parseSectionOptionsV3({[k]:v},variant,"test").ok,false);
    assert.equal(resolveCuratedComposition({[k]:v},variant).active,false);
  }
  const changed=apply(doc,"core.about");
  const s=find(changed,"core.about").section;
  assert.equal(s.options.sculptedSurface,true);
  assert.equal(resolveCuratedComposition(s.options,variant).active,true);
  assert.deepEqual(apply(changed,"core.about",Object.fromEntries(defaults)),doc);
  const switched=v3.changeVariant(changed,page.id,section.id,"split-details");
  const changedSection=switched.pages.find(p=>p.id===page.id).sections.find(s=>s.id===section.id);
  assert.equal(changedSection.variant,"split-details");
  for(const [k] of defaults)assert.equal(changedSection.options?.[k],undefined);
  assert.equal(v3.parseWebsiteDocumentV3(switched).ok,true);
  const hero=page.sections.find(s=>s.type==="core.hero");
  if(hero)assert.equal(v3.setSectionOption(doc,page.id,hero.id,"imageMask","arch"),doc);
});
test("C1.1 retains curations through immutable history, saved docs, duplicates and frozen snapshots",async()=>{
  const doc=create();
  let history=v3.createV3History(doc);
  history=v3.commitV3History(history,d=>apply(d,"core.about"));
  history=v3.commitV3History(history,d=>apply(d,"core.project",{surfaceTreatment:"editorial-inset",imageMask:"editorial-frame",layeringIntensity:"subtle"}));
  const edited=history.present;
  const {page,section}=find(edited,"core.about");
  assert.equal(find(v3.undoV3History(history).present,"core.project").section.options.layeringIntensity,undefined);
  assert.deepEqual(v3.redoV3History(v3.undoV3History(history)).present,edited);
  const dup=v3.duplicateSection(edited,page.id,section.id);
  assert.ok(dup.pages.find(p=>p.id===page.id).sections.some(s=>s.id!==section.id&&s.variant===section.variant&&s.options?.imageMask==="arch"));
  const parsed=v3.parseWebsiteDocumentV3(JSON.parse(JSON.stringify(edited)));
  assert.equal(parsed.ok,true,parsed.reason);
  assert.deepEqual(find(parsed.doc,"core.about").section.options,section.options);
  const data=new Map(), store={getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v),removeItem:k=>data.delete(k),keys:()=>[...data.keys()]};
  const now=new Date("2026-12-30T00:00:00Z");
  assert.equal(storage.saveWebsite(store,edited.websiteId,edited,now).ok,true);
  const loaded=storage.loadWebsite(store,edited.websiteId);assert.equal(loaded.kind,"ok");
  assert.deepEqual(find(loaded.doc,"core.project").section.options,find(edited,"core.project").section.options);
  const copy=library.duplicateWebsite(store,edited.websiteId,now);assert.equal(copy.ok,true,copy.message);
  assert.deepEqual(find(storage.loadWebsite(store,copy.websiteId).doc,"core.about").section.options,section.options);
  const made=await makeSnapshot(edited,now.toISOString());assert.equal(made.ok,true,made.reason);
  const opened=await openSnapshot(made.fragment);assert.equal(opened.ok,true,opened.reason);
  assert.deepEqual(find(opened.doc,"core.about").section.options,section.options);
  assert.equal(find(opened.doc,"core.project").section.options.imageMask,"editorial-frame");
});
test("Curated narrative action contrast adapts only in an opted-in composition and preserves saved color",()=>{
  const {compositionActionSection}=req("site/v3/compositionColors.js");
  const {contrastRatio}=req("site/brandtheme.js");
  const original=create(), doc=v3.updateDesign(apply(original,"core.about"),{theme:"dark",paletteId:"obsidian-ivory"});
  const {section}=find(doc,"core.about"),variant=v3.defaultV3Registry.getVariant(section.type,section.variant),slot=variant.buttons[0];
  const saved=structuredClone(section.buttons.cta);
  const adjusted=compositionActionSection(section,variant,doc.design,slot);
  const bg=v3.resolveV3DesignVars(doc.design).vars["--v3-surface"];
  assert.deepEqual(section.buttons.cta,saved);
  assert.notEqual(adjusted.buttons.cta.customColor,saved.customColor);
  assert.ok(contrastRatio(adjusted.buttons.cta.customColor,bg)>=4.5);
  const {mix}=req("site/themeCatalogue/derive.js");
  assert.ok(contrastRatio(mix(bg,adjusted.buttons.cta.customColor,.8),bg)>=4.5,
    "Custom outline text remains readable through its inherited opacity-80 hover");
  assert.deepEqual(adjusted.buttons.cta.link,saved.link);
  const old=find(original,"core.about").section;
  assert.equal(compositionActionSection(old,variant,doc.design,slot),old);
});
