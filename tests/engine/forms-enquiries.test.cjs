const assert=require("node:assert/strict");
const path=require("node:path");
const fs=require("node:fs");
const test=require("node:test");
const req=(p)=>require(path.join(process.env.TEST_OUT,p));
const {AXIOMA_BLUEPRINT}=req("site/v3/axiomaBlueprint.js");
const {materializeBlueprint}=req("site/v3/blueprint.js");
const {duplicateSection,updateSectionData,setEnquiryDelivery,updateBrand,changeVariant}=req("site/v3/operations.js");
const {parseWebsiteDocumentV3}=req("site/v3/validate.js");
const {listEnquiryForms}=req("site/forms/catalogue.js");
const {resolveEnquiryDelivery,normalizeWhatsApp,normalizeEnquiryEmail,whatsAppEnquiryUrl}=req("site/forms/delivery.js");
const {createV3History,commitV3History,undoV3History,redoV3History}=req("site/v3/editorHistory.js");
const {makeSnapshot,openSnapshot}=req("site/snapshot.js");
const {areWebsiteDocumentsEqual}=req("site/hostedPreview.js");
const sample=()=>materializeBlueprint(AXIOMA_BLUEPRINT);
const contact=d=>d.pages[0].sections.find(s=>s.id==="architecture-contact");
const resolution=d=>resolveEnquiryDelivery(d,contact(d));
const edit=(d,option)=>setEnquiryDelivery(d,d.homePageId,contact(d).id,option);

test("Enquiry delivery inherits business email and only an explicitly set WhatsApp number",()=>{
 const doc=sample();
 assert.deepEqual(resolution(doc),{method:"email",email:"studio@axioma.example",emailSource:"business",whatsapp:undefined,whatsappSource:"business"});
 assert.ok(doc.brand.phone);
 const details=updateBrand(doc,{email:"office@example.com",whatsapp:"+91 98765-43210"});
 assert.equal(resolution(details).email,"office@example.com");
 assert.equal(resolution(details).whatsapp,"+919876543210");
 const custom=edit(details,{method:"both",email:"Projects@example.com",whatsapp:"+1 (202) 555-0123"});
 assert.equal(resolution(custom).email,"projects@example.com");
 assert.equal(resolution(custom).emailSource,"custom");
 const changed=updateBrand(custom,{email:"new@example.com",whatsapp:"+12025550199"});
 assert.equal(resolution(changed).email,"projects@example.com");
 assert.equal(resolution(changed).whatsapp,"+12025550123");
 const reset=edit(changed,{method:"both"});
 assert.equal(resolution(reset).email,"new@example.com");
 assert.equal(resolution(reset).whatsapp,"+12025550199");
 assert.equal(resolution(reset).whatsappSource,"business");
 assert.equal(edit(changed,{email:"x@bad"}),changed);
});
test("Delivery editing survives history, reload, duplication and compatible variants",()=>{
 const doc=sample();
 const original=listEnquiryForms(doc);
 assert.equal(original.length,1);
 assert.equal(original[0].id,"page-home:architecture-contact");
 assert.equal(listEnquiryForms(updateSectionData(doc,doc.homePageId,contact(doc).id,"heading","Ask the studio"))[0].id,original[0].id);
 const h=createV3History(doc);
 const next=commitV3History(h,d=>edit(d,{method:"whatsapp",whatsapp:"+12025550149"}));
 assert.equal(resolution(undoV3History(next).present).method,"email");
 assert.equal(resolution(redoV3History(undoV3History(next)).present).method,"whatsapp");
 const saved=parseWebsiteDocumentV3(JSON.parse(JSON.stringify(next.present)));
 assert.equal(saved.ok,true,saved.reason);
 assert.equal(resolution(saved.doc).whatsapp,"+12025550149");
 const duplicate=duplicateSection(saved.doc,saved.doc.homePageId,contact(saved.doc).id);
 assert.equal(new Set(listEnquiryForms(duplicate).map(f=>f.id)).size,2);
 assert.equal(duplicate.pages[0].sections.at(-1).enquiryDelivery.method,"whatsapp");
 const compatible=changeVariant(saved.doc,saved.doc.homePageId,contact(saved.doc).id,"editorial-enquiry");
 assert.equal(contact(compatible).enquiryDelivery.whatsapp,"+12025550149");
 const directory=changeVariant(saved.doc,saved.doc.homePageId,contact(saved.doc).id,"studio-directory");
 assert.equal(contact(directory).enquiryDelivery,undefined);
});
test("WhatsApp destination formatting and email header controls are strict",()=>{
 assert.equal(normalizeWhatsApp("+1 (202) 555-0123"),"+12025550123");
 assert.equal(normalizeWhatsApp("020 555 0123"),undefined);
 assert.equal(normalizeWhatsApp("https://wa.me/12025550123"),undefined);
 assert.equal(normalizeEnquiryEmail("x@example.com\r\nBcc: x@y.com"),undefined);
 assert.equal(normalizeEnquiryEmail("first+alias@example.com"),"first+alias@example.com");
 const url=new URL(whatsAppEnquiryUrl("+12025550123",{name:"Ren & Co",email:"visitor@example.com",message:"Studio? Include a garden."}));
 assert.equal(url.origin,"https://wa.me");
 assert.equal(url.pathname,"/12025550123");
 assert.match(url.searchParams.get("text"),/Ren & Co[\s\S]*garden/);
});
test("Draft snapshots redact private routing and draft/editor renderers do not acquire delivery",async()=>{
 let doc=updateBrand(sample(),{whatsapp:"+12025550123"});
 doc=edit(doc,{method:"both",email:"private@example.com",whatsapp:"+12025550124"});
 const snap=await makeSnapshot(doc,"2026-12-25T00:00:00Z");
 assert.equal(snap.ok,true,snap.reason);
 const opened=await openSnapshot(snap.fragment);
 assert.equal(opened.ok,true,opened.reason);
 assert.equal(opened.doc.brand.whatsapp,undefined);
 assert.equal(opened.doc.brand.email,doc.brand.email);
 assert.equal(contact(opened.doc).enquiryDelivery,undefined);
 assert.equal(areWebsiteDocumentsEqual(opened.doc,doc),true);
 for(const file of ["src/pages/DraftPreviewPage.tsx","src/pages/HostedPreviewPage.tsx","src/pages/WebsitePreviewPage.tsx",
    "src/site/preview/SiteFramePage.tsx","src/site/v3/preview/V3FrameHost.tsx","src/pages/PublicPreviewPage.tsx"]){
    assert.doesNotMatch(fs.readFileSync(file,"utf8"),/publishedEnquiries|forms-submit/);
 }
 assert.doesNotMatch(fs.readFileSync("src/App.tsx","utf8"),/\/settings\/forms|\/forms\/verify/);
});
