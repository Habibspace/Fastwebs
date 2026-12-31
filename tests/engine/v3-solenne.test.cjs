const test = require("node:test");
const assert = require("node:assert/strict");
const path = require("node:path");
const fs = require("node:fs");
const req = p => require(path.join(process.env.TEST_OUT,p));
const { SOLENNE_BLUEPRINT } = req("site/v3/solenneBlueprint.js");
const { materializeBlueprint, resolveV3LinkTarget } = req("site/v3/blueprint.js");
const { resolveSectionEntranceV3 } = req("site/v3/types.js");
const { parseWebsiteDocumentV3 } = req("site/v3/validate.js");
const { defaultV3Registry } = req("site/v3/starterSchemas.js");
const { inspectV3PitchBindings, updateV3PitchBinding } = req("site/v3/pitch.js");
const { updateListItem, setSectionOption, addSection, duplicateSection, moveSection, removeSection } = req("site/v3/operations.js");
const { createV3History, commitV3History, undoV3History, redoV3History } = req("site/v3/editorHistory.js");
const { inspectVariantSwitch, applyInspectedVariantSwitch } = req("site/v3/studio/studioOperations.js");
const { inspectCrossPageConsistency, inspectDemoReadiness } = req("site/v3/readiness.js");
const { makeSnapshot, openSnapshot } = req("site/snapshot.js");
const { loadTemplateBlueprint } = req("templates/loadBlueprint.js");
const ROOT = path.resolve(__dirname,"../..");
const create = () => materializeBlueprint(SOLENNE_BLUEPRINT, {websiteId:"site_solenne_test"});
const offers = doc => doc.pages.find(p=>p.id==="page-stay").sections.find(s=>s.id==="sol-offers");

test("Solenne is valid, lazily registered, contains six complete pages, and has no fake booking actions", async () => {
  const doc = create();
  assert.equal(parseWebsiteDocumentV3(doc).ok, true);
  assert.equal(doc.pages.length,6);
  for (const original of SOLENNE_BLUEPRINT.pages.flatMap(p=>p.sections).filter(s=>s.motion||s.elementMotion)) {
    const materialized = doc.pages.flatMap(p=>p.sections).find(s=>s.id===original.id);
    assert.ok(resolveSectionEntranceV3(materialized), original.id + " must retain its authored entrance");
  }
  assert.equal(doc.pages.flatMap(p=>p.sections).filter(s=>s.variant==="offer-collection").length,1);
  assert.deepEqual(offers(doc).data.items.map(x=>x.title),["Cove Suite","Terrace Suite","Limestone Residence"]);
  assert.ok(offers(doc).data.items.every(row=>row.capacity&&row.configuration&&row.area&&row.amenities&&!row.rate));
  assert.equal(offers(doc).options?.showRates ?? false,false, "Normalization can omit options equal to schema defaults");
  assert.ok(doc.chrome.navigation.every(nav=>resolveV3LinkTarget(nav.target,doc,doc.homePageId)));
  assert.ok(offers(doc).data.items.every(row=>resolveV3LinkTarget(row.link,doc,"page-stay")));
  const issues=inspectDemoReadiness(doc);
  assert.deepEqual(issues.filter(x=>x.severity==="error"),[]);
  assert.ok(issues.some(x=>x.code==="example-contact"));
  assert.ok(issues.some(x=>x.code==="sample-content"));
  const entry=await loadTemplateBlueprint("solenne");
  assert.equal(entry.blueprint.id,"solenne");
  const all = JSON.stringify(doc);
  for(const [,src] of all.matchAll(/"(\/v3-assets\/solenne\/[^"]+)"/g))assert.ok(fs.existsSync(path.join(ROOT,"public",src)),src);
});
test("All authored Pitch controls target meaningful edit fields and room facts have one authoritative placement", () => {
  const doc=create();
  assert.ok(inspectV3PitchBindings(doc).every(x=>x.status==="bound"));
  const edit=updateV3PitchBinding(doc,"serviceOne","Extended Cove Residence");
  assert.equal(edit.ok,true,edit.reason);
  assert.equal(offers(edit.doc).data.items[0].title,"Extended Cove Residence");
  assert.ok(!JSON.stringify(edit.doc.pages.find(p=>p.id==="page-home")).includes("Cove Suite"));
  assert.equal(inspectCrossPageConsistency(edit.doc).filter(x=>x.code==="repeated-record").length,0);
});
test("Offer facts, rates, responsive media, layouts and history persist in frozen snapshots", async () => {
  const doc=create();const base=createV3History(doc);
  const h=commitV3History(base,current=>setSectionOption(updateListItem(current,"page-stay","sol-offers","items","offer-cove",
    {capacity:"3 guests",configuration:"King + daybed",area:"54 m²",amenities:"Sea view\nAccessible shower",rate:"320",currency:"EUR",rateNote:"Illustrative per night", image:{url:"/v3-assets/solenne/suite-villa.webp",alt:"Replacement residence",responsive:{mobile:{url:"/v3-assets/solenne/hero-portrait.webp",focalPoint:{x:.35,y:.6}}}}}),"page-stay","sol-offers","showRates",true));
  assert.equal(offers(h.present).data.items[0].capacity,"3 guests");
  assert.equal(offers(undoV3History(h).present).data.items[0].capacity,"2 guests");
  assert.equal(offers(redoV3History(undoV3History(h)).present).data.items[0].rate,"320");
  assert.equal(parseWebsiteDocumentV3(h.present).ok,true);
  const result=await makeSnapshot(h.present,"2026-12-31T00:00:00Z");
  assert.ok(result.ok,result.reason);
  const opened=await openSnapshot(result.fragment);
  assert.ok(opened.ok,opened.reason);
  assert.deepEqual(offers(opened.doc).data.items,offers(h.present).data.items);
  assert.equal(offers(opened.doc).options.showRates,true);
});
test("Structured offer section uses ordinary insert, duplicate, reorder, variant recovery and consistency review", () => {
  const doc=create();
  const inserted=addSection(doc,"page-stay","core.project","offer-collection");
  assert.equal(inserted.pages.find(x=>x.id==="page-stay").sections.length,doc.pages.find(x=>x.id==="page-stay").sections.length+1);
  const dup=duplicateSection(doc,"page-stay","sol-offers");
  const copy=dup.pages.find(x=>x.id==="page-stay").sections.filter(x=>x.variant==="offer-collection")[1];
  assert.ok(copy && copy.id!=="sol-offers");
  const changed=updateListItem(dup,"page-stay",copy.id,"items","offer-cove",{capacity:"6 guests"});
  assert.ok(inspectCrossPageConsistency(changed).some(x=>x.label==="Cove Suite"&&x.detail.includes("capacity")));
  const moved=moveSection(changed,"page-stay",copy.id,-1);
  assert.equal(moved.pages.find(x=>x.id==="page-stay").sections[1].id,copy.id);
  assert.ok(parseWebsiteDocumentV3(removeSection(moved,"page-stay",copy.id)).ok);
  const preview=inspectVariantSwitch(doc,"body","page-stay","sol-offers","editorial-case-study");
  assert.ok(preview.changed.length && preview.canKeepCopy);
  const switched=applyInspectedVariantSwitch(doc,"body","page-stay","sol-offers","offer-collection","editorial-case-study",true);
  assert.equal(offers(switched).variant,"editorial-case-study");
  assert.equal(switched.pages.find(x=>x.id==="page-stay").sections.filter(x=>x.variant==="offer-collection").length,1);
  assert.equal(parseWebsiteDocumentV3(switched).ok,true);
});
test("Offer registration declares every meaningful data field, no additional engine type", () => {
  const variant=defaultV3Registry.getVariant("core.project","offer-collection");
  assert.ok(variant);
  const fields=variant.fields.find(x=>x.key==="items").itemFields.map(x=>x.key);
  for(const k of ["image","alternateImage","title","description","capacity","configuration","area","amenities","rate","currency","rateNote","linkLabel","link"])assert.ok(fields.includes(k),k);
  assert.equal(defaultV3Registry.listComponents().length,22);
});


test("Solenne enquiry hides inactive scenic or phone controls without deleting configuration", () => {
  const {isContextualFieldVisible,isContextualOptionVisible}=req("site/v3/studio/contextualControls.js");
  const doc=create();const sec=doc.pages.find(p=>p.id==="page-contact").sections.find(s=>s.id==="sol-enquiry");
  assert.equal(isContextualFieldVisible(sec,"media"),true);
  assert.equal(isContextualFieldVisible(sec,"projectLabel"),false);
  assert.equal(isContextualFieldVisible(sec,"phoneLabel"),false);
  assert.equal(isContextualOptionVisible(sec,"requirePhone"),false);
  const scenic=setSectionOption(doc,"page-contact",sec.id,"cardWidth","scenic").pages.find(p=>p.id==="page-contact").sections.find(s=>s.id===sec.id);
  assert.equal(isContextualFieldVisible(scenic,"projectLabel"),true);
  assert.equal(scenic.data.projectLabel,sec.data.projectLabel);
});
