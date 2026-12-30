const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const req = p => require(path.join(process.env.TEST_OUT, p));
const v3 = req("site/v3/index.js");
const { createMaisonWebsiteDocument } = req("site/v3/maisonBlueprint.js");
const { makeSnapshot, openSnapshot } = req("site/snapshot.js");
const root = path.resolve(__dirname, "../..");

test("Typography V2 preserves authored pairings, activates only licensed families, and resolves independent roles", () => {
  const doc = createMaisonWebsiteDocument();
  assert.equal(doc.design.typography, undefined);
  const old = v3.resolveV3ActiveFonts(doc.design);
  assert.equal(old.displayFontId, "instrument-serif");
  assert.equal(old.headingFontId, old.displayFontId);
  assert.equal(old.bodyFontId, "instrument-sans");
  for (const id of ["ortica","ronzino","apfel-grotezk","bricolage-grotesque","italiana","unbounded","gloock","young-serif","spectral"]) {
    const font = v3.findV3FontFamily(id);
    assert.equal(font.status, "active");
    assert.equal(font.license, "SIL OFL 1.1");
    assert.ok(v3.v3FontWeights(id).length);
  }
  const design = {theme:"light", fontPairingId:"botanical-editorial",
    typography:{displayFontId:"unbounded",headingFontId:"ortica",bodyFontId:"spectral",accentFontId:"apfel-grotezk",displayWeight:700,headingWeight:300}};
  const fonts = v3.resolveV3ActiveFonts(design);
  assert.equal(fonts.displayFontId,"unbounded");
  assert.equal(fonts.headingFontId,"ortica");
  assert.equal(fonts.bodyFontId,"spectral");
  assert.equal(fonts.accentFontId,"apfel-grotezk");
  assert.equal(v3.resolveV3GoogleFontsHref(design),null);
  assert.deepEqual(v3.resolveV3LocalFontHrefs(design),[
    "/fonts/curated/unbounded/faces.css","/fonts/curated/ortica/faces.css",
    "/fonts/curated/spectral/faces.css","/fonts/curated/apfel-grotezk/faces.css",
  ]);
  assert.deepEqual(v3.resolveV3LocalFontHrefs({theme:"light",fontPairingId:"quiet-luxury"}),[]);
  assert.equal(v3.resolveV3GoogleFontsHref({theme:"light",fontPairingId:"botanical-editorial"}),null);
  const {vars} = v3.resolveV3DesignVars(design);
  assert.match(vars["--v3-font-display"],/Unbounded/);
  assert.match(vars["--v3-font-heading"],/Ortica Linear/);
  assert.match(vars["--v3-font-body"],/Spectral/);
  assert.match(vars["--v3-font-accent"],/Apfel Grotezk/);
  assert.equal(vars["--v3-display-weight"],"700");
  assert.equal(vars["--v3-heading-weight"],"300");
});

test("Validated typography choices reject unknown fonts, unsupported weights, injected values and display-only body fonts", () => {
  const doc = createMaisonWebsiteDocument();
  for (const typography of [
    {displayFontId:"satoshi"}, {accentFontId:"missing"}, {bodyFontId:"unbounded"},
    {displayFontId:"italiana",displayWeight:700}, {scale:"enormous"}, {tracking:"-100px"},
    {leading:8}, {displayFontId:"url(https://bad.example)"}, {foo:"bar"}, []
  ]) {
    assert.equal(v3.updateDesign(doc,{typography}),doc,JSON.stringify(typography));
    assert.equal(v3.parseWebsiteDocumentV3({...doc,design:{...doc.design,typography}}).ok,false);
  }
  assert.equal(v3.updateDesign(doc,{typography:{}}),doc);
  const initial = {...doc.design,typography:{displayFontId:"unbounded",displayWeight:800,scale:"compact"}};
  const after = v3.reconcileV3Typography(initial,{displayFontId:"italiana"});
  assert.deepEqual(after,{displayFontId:"italiana",scale:"compact"});
});

test("Typography overrides survive history, document roundtrip, duplication of sections and frozen snapshots", async () => {
  const initial = createMaisonWebsiteDocument();
  const choices = {displayFontId:"ortica",bodyFontId:"ronzino",headingFontId:"gloock",
    accentFontId:"apfel-grotezk",scale:"expressive",tracking:"tight",leading:"balanced",displayWeight:700,headingWeight:400};
  let history=v3.createV3History(initial);
  history=v3.commitV3History(history,d=>v3.updateDesign(d,{typography:choices}));
  assert.deepEqual(history.present.design.typography,choices);
  const undo=v3.undoV3History(history);
  assert.deepEqual(undo.present.design,initial.design);
  const redo=v3.redoV3History(undo);
  assert.deepEqual(redo.present.design.typography,choices);
  const parsed=v3.parseWebsiteDocumentV3(JSON.parse(JSON.stringify(redo.present)));
  assert.equal(parsed.ok,true);assert.deepEqual(parsed.doc.design.typography,choices);
  const section=parsed.doc.pages[0].sections[0];
  const duplicate=v3.duplicateSection(parsed.doc,parsed.doc.pages[0].id,section.id);
  assert.deepEqual(duplicate.design.typography,choices);
  const storeData = new Map();
  const store = {
    getItem: key => storeData.get(key) ?? null, setItem: (key,val)=>storeData.set(key,val),
    removeItem: key=>storeData.delete(key), keys:()=>[...storeData.keys()],
  };
  const storage=req("site/editor/websiteStorage.js");
  const library=req("site/editor/websiteLibrary.js");
  const date=new Date("2026-12-30T00:00:00.000Z");
  assert.equal(storage.saveWebsite(store,parsed.doc.websiteId,parsed.doc,date).ok,true);
  const saved=storage.loadWebsite(store,parsed.doc.websiteId);
  assert.equal(saved.kind,"ok");
  assert.deepEqual(saved.doc.design.typography,choices);
  const copied=library.duplicateWebsite(store,parsed.doc.websiteId,date);
  assert.equal(copied.ok,true,copied.message);
  const openedCopy=storage.loadWebsite(store,copied.websiteId);
  assert.equal(openedCopy.kind,"ok");
  assert.deepEqual(openedCopy.doc.design.typography,choices);
  const snapshot=await makeSnapshot(parsed.doc,"2026-12-30T00:00:00.000Z");
  assert.equal(snapshot.ok,true,snapshot.reason);
  const reopened=await openSnapshot(snapshot.fragment);
  assert.equal(reopened.ok,true,reopened.reason);
  assert.deepEqual(reopened.doc.design.typography,choices);
  assert.deepEqual(v3.updateDesign(parsed.doc,{typography:undefined}).design,initial.design);
});

test("Typography preview is intersection-gated and local font assets carry the original notices", () => {
  const panel=fs.readFileSync(path.join(root,"src/site/editor/v3/V3DesignPanel.tsx"),"utf8");
  assert.match(panel,/new IntersectionObserver/);
  assert.match(panel,/resolveV3FontIdsHref\(\[id\]\)/);
  assert.doesNotMatch(panel,/resolveV3CatalogueGoogleFontsHref/);
  assert.match(panel,/showAdvancedTypography && <AdvancedTypography/);
  for (const id of ["ortica","ronzino","apfel-grotezk","bricolagegrotesque","italiana","unbounded","gloock","youngserif","spectral"]) {
    const dir=path.join(root,"public/fonts/curated",id);
    assert.match(fs.readFileSync(path.join(dir,["ortica","ronzino","apfel-grotezk"].includes(id)?"LICENSE.txt":"OFL.txt"),"utf8"),/SIL OPEN FONT LICENSE Version 1.1/);
    assert.match(fs.readFileSync(path.join(dir,"faces.css"),"utf8"),/@font-face/);
    for(const f of fs.readdirSync(dir).filter(f=>f.endsWith(".woff2"))) assert.equal(fs.readFileSync(path.join(dir,f)).subarray(0,4).toString(),"wOF2");
  }
});
