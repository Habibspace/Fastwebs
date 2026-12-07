// V3 draft snapshots: universal v3 round-trips, full customization preservation, frozen copy isolation,
// tampered/unsupported payload rejection, and localStorage-free SSR rendering of opened v3 snapshots.
// Run with: npm test

const test = require("node:test");
const assert = require("node:assert/strict");
const { execFileSync } = require("node:child_process");
const fs = require("node:fs");
const path = require("node:path");
const React = require("react");
const ReactDOMServer = require("react-dom/server");

const ROOT = path.resolve(__dirname, "../..");
const OUT = process.env.TEST_OUT;
const req = (p) => require(path.join(OUT, p));

req("templates/index.js");
const { makeSnapshot, openSnapshot, SNAPSHOT_PREFIX, SNAPSHOT_MAX_FRAGMENT } = req("site/snapshot.js");
const { draftUrl, previewUrl } = req("site/share.js");
const { markConceptSent, siteStatus } = req("site/editor/siteStatus.js");
const Storage = req("site/editor/websiteStorage.js");
const v3 = req("site/v3/index.js");

const ORIGIN = "https://fastwebs.example";
const NOW = "2026-11-30T10:00:00.000Z";
const clone = (v) => JSON.parse(JSON.stringify(v));

class MemStore {
  constructor() {
    this.m = new Map();
  }
  getItem(k) {
    return this.m.has(k) ? this.m.get(k) : null;
  }
  setItem(k, v) {
    this.m.set(k, v);
  }
  removeItem(k) {
    this.m.delete(k);
  }
  keys() {
    return [...this.m.keys()];
  }
}

function collectFiles(dir, extFilter) {
  const out = [];
  for (const name of fs.readdirSync(dir)) {
    const full = path.join(dir, name);
    if (fs.statSync(full).isDirectory()) {
      out.push(...collectFiles(full, extFilter));
    } else if (extFilter(name)) {
      out.push(full);
    }
  }
  return out;
}

let reactCache = null;
let tempDir = null;

test.after(() => {
  if (tempDir && fs.existsSync(tempDir)) {
    fs.rmSync(tempDir, { recursive: true, force: true });
  }
});

function loadV3React() {
  if (reactCache) return reactCache;
  const tmpBase = path.join(ROOT, "node_modules/.tmp");
  fs.mkdirSync(tmpBase, { recursive: true });
  const tsxOut = fs.mkdtempSync(path.join(tmpBase, "v3-snapshot-ssr-"));
  tempDir = tsxOut;

  const v3TsFiles = collectFiles(
    path.join(ROOT, "src/site/v3"),
    (n) => n.endsWith(".ts") || n.endsWith(".tsx"),
  ).filter((full) => !full.includes(`${path.sep}preview${path.sep}`));

  const sharedSiteFiles = collectFiles(
    path.join(ROOT, "src/site"),
    (n) => n.endsWith(".ts") && !n.includes("SiteRenderer") && !n.includes("render"),
  );
  const uniqueFiles = Array.from(new Set([...v3TsFiles, ...sharedSiteFiles]));

  execFileSync(
    "npx",
    [
      "tsc",
      "--ignoreConfig",
      "--outDir", tsxOut,
      "--rootDir", "src",
      "--module", "commonjs",
      "--target", "es2022",
      "--moduleResolution", "bundler",
      "--jsx", "react-jsx",
      "--esModuleInterop",
      "--skipLibCheck",
      "--lib", "es2022,dom",
      "--types", "node",
      ...uniqueFiles.map((f) => path.relative(ROOT, f).split(path.sep).join("/")),
    ],
    { cwd: ROOT, shell: true, encoding: "utf8" },
  );

  const rendererMod = require(path.join(tsxOut, "site/v3/V3WebsiteRenderer.js"));
  reactCache = { V3WebsiteRenderer: rendererMod.V3WebsiteRenderer };
  return reactCache;
}

async function gzipBytes(bytes) {
  const stream = new Blob([bytes]).stream().pipeThrough(new CompressionStream("gzip"));
  return new Uint8Array(await new Response(stream).arrayBuffer());
}

function customizeV3(blueprintId) {
  const entry = v3.getV3BlueprintEntry(blueprintId);
  assert.ok(entry && entry.valid && entry.available, `Expected available blueprint ${blueprintId}`);
  let doc = v3.materializeBlueprint(entry.blueprint, {
    websiteId: `site_${blueprintId.replace(/[^a-z0-9]/gi, "_")}_custom`,
    createdAt: NOW,
  });

  doc = v3.applyBrandValuesToV3Document(doc, {
    name: `Custom Studio ${blueprintId}`,
    phone: "+1 415 555 0199",
    email: `team@${blueprintId}.example`,
    instagram: `https://instagram.com/${blueprintId}_custom`,
  });
  const addrRes = v3.updateV3BrandField(doc, "address", "420 Custom Boulevard, Suite 9");
  assert.equal(addrRes.ok, true);
  doc = addrRes.doc;
  const hrsRes = v3.updateV3BrandField(doc, "hours", "Tue-Sat 10:00 AM - 7:00 PM");
  assert.equal(hrsRes.ok, true);
  doc = hrsRes.doc;

  doc = v3.updateDesign(doc, {
    theme: doc.design.theme === "dark" ? "light" : "dark",
    paletteId: "rose-editorial",
    brandTheme: { preset: "plain-light", primary: "#1b4332", accent: "#d9865b" },
    fontPairingId: "editorial-display",
    headingFont: "serif",
  });

  const homePage = doc.pages.find((p) => p.id === doc.homePageId);
  assert.ok(homePage && homePage.sections.length > 0);
  const firstHero = homePage.sections[0];
  doc = v3.setSectionStyle(doc, doc.homePageId, firstHero.id, { tone: "muted", spacing: "spacious" });

  // Customize pitch fields when bindings exist
  for (const key of Object.keys(doc.pitchBindings ?? {})) {
    const res = v3.updateV3PitchBinding(doc, key, `Custom pitch copy for ${key}`);
    if (res.ok) doc = res.doc;
  }

  // Customize a media asset and add an extra section
  const heroImageKey = Object.entries(firstHero.data).find(
    ([, val]) => val && typeof val === "object" && !Array.isArray(val) && "url" in val && "alt" in val,
  )?.[0];
  if (heroImageKey) {
    doc = v3.updateSectionData(doc, doc.homePageId, firstHero.id, heroImageKey, {
      url: "https://images.example.com/custom-hero-banner.jpg",
      alt: "Custom client workspace",
      focalPoint: { x: 0.35, y: 0.65 },
    });
  }

  doc = v3.addSection(doc, doc.homePageId, "core.faq", "accordion", {
    starterData: v3.buildStarterDataForVariant("core.faq", "accordion", v3.defaultV3Registry, doc),
  });

  return doc;
}

// ---- Universal V3 round-trips ----------------------------------------------------------------------

for (const entry of v3.listAvailableV3Blueprints()) {
  test(`v3 ${entry.id} snapshot round-trips cleanly and stays compact`, async (t) => {
    const doc = v3.materializeBlueprint(entry.blueprint, {
      websiteId: `site_${entry.id.replace(/[^a-z0-9]/gi, "_")}`,
      createdAt: NOW,
    });
    const made = await makeSnapshot(doc, NOW);
    assert.equal(made.ok, true, made.reason);
    assert.ok(made.fragment.length < SNAPSHOT_MAX_FRAGMENT);

    const opened = await openSnapshot(made.fragment);
    assert.equal(opened.ok, true, opened.reason);
    assert.deepEqual(clone(opened.doc), clone(doc));
    assert.equal(opened.sharedAt, NOW);
    t.diagnostic(`${entry.id}: fragment ${made.fragment.length} chars`);
  });

  test(`heavily customized v3 ${entry.id} preserves all edits (brand, sections, pages, colors, typography, images)`, async () => {
    const original = v3.materializeBlueprint(entry.blueprint, {
      websiteId: `site_orig_${entry.id.replace(/[^a-z0-9]/gi, "_")}`,
      createdAt: NOW,
    });
    const custom = customizeV3(entry.id);
    assert.notDeepEqual(clone(custom), clone(original));

    const made = await makeSnapshot(custom, NOW);
    assert.equal(made.ok, true, made.reason);

    const opened = await openSnapshot(made.fragment);
    assert.equal(opened.ok, true, opened.reason);
    assert.deepEqual(clone(opened.doc), clone(custom));
    assert.equal(opened.doc.brand.name, `Custom Studio ${entry.id}`);
    assert.equal(opened.doc.design.brandTheme.primary, "#1b4332");
    assert.equal(opened.doc.design.fontPairingId, "editorial-display");
  });
}

test("v3 customized snapshot renders offline/without localStorage via V3WebsiteRenderer including secondary pages", async () => {
  const { V3WebsiteRenderer } = loadV3React();
  const custom = customizeV3("maison-architecture");
  const made = await makeSnapshot(custom, NOW);
  assert.equal(made.ok, true, made.reason);

  // Open purely from fragment string (simulating incognito/separate browser with no storage)
  const opened = await openSnapshot(made.fragment);
  assert.equal(opened.ok, true, opened.reason);

  const homeHtml = ReactDOMServer.renderToStaticMarkup(
    React.createElement(V3WebsiteRenderer, {
      doc: opened.doc,
      pageId: opened.doc.homePageId,
      interactive: true,
    }),
  );
  assert.match(homeHtml, /Custom Studio maison-architecture/);
  assert.match(homeHtml, /custom-hero-banner\.jpg/);
  assert.match(homeHtml, /Custom pitch copy for/);
  assert.match(homeHtml, /#1b4332/);

  // Secondary page also renders cleanly from the frozen snapshot alone
  const secondaryPage = opened.doc.pages.find((p) => p.id !== opened.doc.homePageId);
  assert.ok(secondaryPage);
  const subHtml = ReactDOMServer.renderToStaticMarkup(
    React.createElement(V3WebsiteRenderer, {
      doc: opened.doc,
      pageId: secondaryPage.id,
      interactive: true,
    }),
  );
  assert.match(subHtml, /Custom Studio maison-architecture/);
  assert.match(subHtml, /data-v3-page-id="/);
});

// ---- Frozen snapshot immutability & dashboard integration ------------------------------------------

test("subsequent v3 edits and saves do not alter an already created snapshot", async () => {
  const store = new MemStore();
  const created = Storage.createWebsite(store, "crown-blade", new Date(NOW), { brandName: "Barber One" });
  assert.equal(created.ok, true);

  const snap1 = await makeSnapshot(created.doc, NOW);
  assert.equal(snap1.ok, true, snap1.reason);

  // Subsequent edit + save
  const renamed = v3.updateV3BrandField(created.doc, "name", "Barber Two Later Edit");
  assert.equal(renamed.ok, true);
  const saved = Storage.saveWebsite(store, created.websiteId, renamed.doc, new Date(NOW));
  assert.equal(saved.ok, true);

  const snap2 = await makeSnapshot(renamed.doc, NOW);
  assert.equal(snap2.ok, true, snap2.reason);
  assert.notEqual(snap1.fragment, snap2.fragment);

  const opened1 = await openSnapshot(snap1.fragment);
  const opened2 = await openSnapshot(snap2.fragment);
  assert.equal(opened1.ok, true);
  assert.equal(opened2.ok, true);
  assert.equal(opened1.doc.brand.name, "Barber One");
  assert.equal(opened2.doc.brand.name, "Barber Two Later Edit");
});

test("v3 draft sharing URLs and concept sharing URLs remain distinct and dashboard status updates consistently", async () => {
  const custom = customizeV3("serenity-glow");
  const made = await makeSnapshot(custom, NOW);
  assert.equal(made.ok, true);

  const draft = draftUrl(ORIGIN, made.fragment);
  const concept = previewUrl(ORIGIN, "serenity-glow", { name: custom.brand.name });
  assert.ok(draft.startsWith(`${ORIGIN}/draft#fw1.`));
  assert.ok(concept.startsWith(`${ORIGIN}/custom-studio-serenity-glow/preview/serenity-glow`));

  const store = new MemStore();
  assert.equal(
    siteStatus(store, { id: custom.websiteId, templateId: custom.provenance.blueprintId, brandName: custom.brand.name }),
    "draft",
  );
  markConceptSent(store, custom.provenance.blueprintId, custom.brand.name);
  assert.equal(
    siteStatus(store, { id: custom.websiteId, templateId: custom.provenance.blueprintId, brandName: custom.brand.name }),
    "sent",
  );
});

// ---- Validation, tampering & security checks -------------------------------------------------------

test("tampered or truncated v3 snapshot fragments are rejected", async () => {
  const custom = customizeV3("crown-blade");
  const made = await makeSnapshot(custom, NOW);
  assert.equal(made.ok, true);

  const truncated = await openSnapshot(made.fragment.slice(0, made.fragment.length - 120));
  assert.equal(truncated.ok, false);

  const body = made.fragment.slice(SNAPSHOT_PREFIX.length);
  const original = clone(custom);
  let refused = 0;
  for (let at = 0; at < body.length - 2; at += Math.max(1, Math.floor(body.length / 40))) {
    const flipped = body[at] === "A" ? "B" : "A";
    const tampered = body.slice(0, at) + flipped + body.slice(at + 1);
    const opened = await openSnapshot(SNAPSHOT_PREFIX + tampered);
    if (!opened.ok) refused++;
    else assert.deepEqual(clone(opened.doc), original);
  }
  assert.ok(refused > 20);
});

test("v3 snapshot validation rejects unknown keys, future schema versions, and unsafe URLs", async () => {
  const custom = customizeV3("serenity-glow");

  const withExtra = clone(custom);
  withExtra.unexpectedKey = "tamper";
  const extraGz = await gzipBytes(new TextEncoder().encode(JSON.stringify({ format: "fastwebs-draft", version: 1, sharedAt: NOW, doc: withExtra })));
  const extraOpened = await openSnapshot(SNAPSHOT_PREFIX + Buffer.from(extraGz).toString("base64url"));
  assert.equal(extraOpened.ok, false);
  assert.match(extraOpened.reason, /can't be shown/);

  const v4Doc = clone(custom);
  v4Doc.schemaVersion = 4;
  const v4Gz = await gzipBytes(new TextEncoder().encode(JSON.stringify({ format: "fastwebs-draft", version: 1, sharedAt: NOW, doc: v4Doc })));
  const v4Opened = await openSnapshot(SNAPSHOT_PREFIX + Buffer.from(v4Gz).toString("base64url"));
  assert.equal(v4Opened.ok, false);
  assert.match(v4Opened.reason, /newer version/);

  const v2Future = { schemaVersion: 3, websiteId: "site_future", templateId: "smithdental", brand: { name: "X", phone: "", email: "" }, sections: [] };
  const v2FutureGz = await gzipBytes(new TextEncoder().encode(JSON.stringify({ format: "fastwebs-draft", version: 1, sharedAt: NOW, doc: v2Future })));
  const v2FutureOpened = await openSnapshot(SNAPSHOT_PREFIX + Buffer.from(v2FutureGz).toString("base64url"));
  assert.equal(v2FutureOpened.ok, false);
  assert.match(v2FutureOpened.reason, /newer version/);

  const unsafeDoc = clone(custom);
  unsafeDoc.pages[0].sections[0].data.image = { url: "javascript:alert(1)", alt: "bad" };
  const unsafeMade = await makeSnapshot(unsafeDoc, NOW);
  assert.equal(unsafeMade.ok, false);
});
