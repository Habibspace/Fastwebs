// Fastwebs Milestone 4A: Maison Commercial Architecture & Interiors Template Blueprint tests.
// Verifies strict document materialization & parseWebsiteDocumentV3 validity, Ivory & Forest
// palette + Quiet Luxury typography resolution, deep document isolation, 5-page link/asset
// resolution, Pitch Mode bindings, global chrome + overrides, zero renderer template coupling,
// and SSR rendering across all 5 pages.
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

const v3 = {
  ...req("site/v3/index.js"),
  ...req("site/v3/maisonBlueprint.js"),
};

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
  const tsxOut = fs.mkdtempSync(path.join(tmpBase, "v3-maison-"));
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

  reactCache = {
    ...require(path.join(tsxOut, "site/v3/index.js")),
    ...require(path.join(tsxOut, "site/v3/maisonBlueprint.js")),
    ...require(path.join(tsxOut, "site/v3/renderRegistry.js")),
    ...require(path.join(tsxOut, "site/v3/starterRenderers.js")),
    ...require(path.join(tsxOut, "site/v3/V3WebsiteRenderer.js")),
  };
  return reactCache;
}

function readFieldByPath(data, fieldPath) {
  const parts = fieldPath.split(".");
  let cursor = data;
  for (const part of parts) {
    const match = /^([A-Za-z0-9_-]+)\[(\d+)\]$/.exec(part);
    if (match) {
      const list = cursor?.[match[1]];
      if (!Array.isArray(list)) return undefined;
      cursor = list[Number(match[2])];
    } else {
      cursor = cursor?.[part];
    }
    if (cursor === undefined) return undefined;
  }
  return cursor;
}

test("maison blueprint: materializes valid 5-page WebsiteDocumentV3 with Ivory & Forest palette and Quiet Luxury typography", () => {
  const doc = v3.createMaisonWebsiteDocument();
  const parsed = v3.parseWebsiteDocumentV3(doc);
  assert.equal(parsed.ok, true, parsed.ok ? "" : parsed.reason);

  assert.equal(doc.provenance.blueprintId, "maison-architecture");
  assert.equal(doc.provenance.industryCategory, "Architecture & Interior Design");
  assert.equal(doc.brand.name, "Maison");
  assert.equal(doc.design.theme, "light");
  assert.equal(doc.design.paletteId, "ivory-forest");
  assert.equal(doc.design.fontPairingId, "quiet-luxury");

  assert.deepEqual(
    doc.pages.map((p) => ({ id: p.id, slug: p.slug, title: p.title, kind: p.kind })),
    [
      { id: "page-home", slug: "/", title: "Home", kind: "home" },
      { id: "page-studio", slug: "/studio", title: "Studio", kind: "standard" },
      { id: "page-projects", slug: "/projects", title: "Projects", kind: "collection" },
      { id: "page-services", slug: "/services", title: "Services", kind: "standard" },
      { id: "page-contact", slug: "/contact", title: "Contact", kind: "standard" },
    ],
  );

  // Semantic palette tokens (light + dark) & Quiet Luxury font resolution
  const lightDesign = v3.resolveV3DesignVars(doc.design);
  assert.equal(lightDesign.vars["--v3-bg"], "#F5F2EA");
  assert.equal(lightDesign.vars["--v3-border"], "#D7C9B5");
  assert.equal(lightDesign.vars["--v3-primary"], "#353B32");
  assert.equal(lightDesign.vars["--v3-text"], "#1C201D");
  assert.match(lightDesign.vars["--v3-font-display"], /Instrument Serif/);
  assert.match(lightDesign.vars["--v3-font-body"], /Instrument Sans/);

  const darkDesign = v3.resolveV3DesignVars({ ...doc.design, theme: "dark" });
  assert.equal(darkDesign.vars["--v3-bg"], "#1C201D");
  assert.equal(darkDesign.vars["--v3-surface-muted"], "#353B32");
  assert.equal(darkDesign.vars["--v3-text"], "#F5F2EA");
  assert.equal(darkDesign.vars["--v3-primary"], "#D7C9B5");

  const fontHref = v3.resolveV3GoogleFontsHref(doc.design);
  assert.ok(fontHref);
  assert.match(fontHref, /Instrument\+Serif/);
  assert.match(fontHref, /Instrument\+Sans/);

  // Deep blueprint isolation across independent documents
  const secondDoc = v3.createMaisonWebsiteDocument({ websiteId: "site_maison_copy" });
  const mutatedFirst = v3.updateBrand(doc, { name: "Atelier Verbena" });
  assert.equal(mutatedFirst.brand.name, "Atelier Verbena");
  assert.equal(secondDoc.brand.name, "Maison");
  assert.equal(v3.MAISON_BLUEPRINT.defaultBrand.name, "Maison");
});

test("maison blueprint: every navigation, footer, section link target, and local photo asset resolves cleanly", () => {
  const doc = v3.createMaisonWebsiteDocument();

  // Navigation & mobile bar links
  assert.equal(doc.chrome.navigation.length, 5);
  for (const nav of doc.chrome.navigation) {
    const res = v3.resolveV3LinkTarget(nav.target, doc);
    assert.notEqual(res.kind, "invalid", `Nav item "${nav.id}" failed resolution`);
  }

  const headerCtaDest = v3.resolveV3LinkTarget(doc.chrome.header.buttons.cta.link, doc);
  assert.equal(headerCtaDest.kind, "page");
  assert.equal(headerCtaDest.pageId, "page-contact");

  const mobileBarDest = v3.resolveV3LinkTarget(doc.chrome.mobileActionBar.primaryTarget, doc);
  assert.equal(mobileBarDest.kind, "page");
  assert.equal(mobileBarDest.pageId, "page-contact");

  for (const ql of doc.chrome.footer.data.quickLinks) {
    const res = v3.resolveV3LinkTarget(ql.target, doc);
    assert.equal(res.kind, "page", `Footer quickLink "${ql.id}" should resolve to a page`);
  }

  // Traverse all sections, buttons, and repeatable list items to validate links and local disk assets
  const checkMedia = (media, label) => {
    const safe = v3.resolveV3MediaUrl(media);
    assert.ok(safe && safe.startsWith("/v3-assets/"), `${label} must resolve to local /v3-assets path`);
    const diskPath = path.join(ROOT, "public", safe.slice(1));
    assert.equal(fs.existsSync(diskPath), true, `${label} image missing on disk: ${diskPath}`);
  };

  for (const page of doc.pages) {
    for (const sec of page.sections) {
      for (const [key, val] of Object.entries(sec.data)) {
        if (val && typeof val === "object" && !Array.isArray(val) && typeof val.url === "string") {
          checkMedia(val, `${page.id}/${sec.id}.${key}`);
        } else if (val && typeof val === "object" && !Array.isArray(val) && typeof val.type === "string") {
          const dest = v3.resolveV3LinkTarget(val, doc);
          assert.notEqual(dest.kind, "invalid", `${page.id}/${sec.id}.${key} link invalid`);
        } else if (Array.isArray(val)) {
          val.forEach((item, idx) => {
            if (item.image && typeof item.image === "object") {
              checkMedia(item.image, `${page.id}/${sec.id}.${key}[${idx}].image`);
            }
            if (item.portrait && typeof item.portrait === "object") {
              checkMedia(item.portrait, `${page.id}/${sec.id}.${key}[${idx}].portrait`);
            }
            if (item.link && typeof item.link === "object") {
              const dest = v3.resolveV3LinkTarget(item.link, doc);
              assert.notEqual(dest.kind, "invalid", `${page.id}/${sec.id}.${key}[${idx}].link invalid`);
            }
          });
        }
      }

      if (sec.buttons) {
        for (const [slotId, btn] of Object.entries(sec.buttons)) {
          if (btn.link) {
            const dest = v3.resolveV3LinkTarget(btn.link, doc);
            assert.notEqual(dest.kind, "invalid", `${page.id}/${sec.id}.buttons.${slotId} link invalid`);
          }
        }
      }
    }
  }
});

test("maison blueprint: pitchBindings target existing pages, sections, and data fields", () => {
  const doc = v3.createMaisonWebsiteDocument();
  assert.ok(doc.pitchBindings && Object.keys(doc.pitchBindings).length >= 10);

  for (const [key, binding] of Object.entries(doc.pitchBindings)) {
    const page = doc.pages.find((p) => p.id === binding.pageId);
    assert.ok(page, `Pitch binding "${key}" targets missing page "${binding.pageId}"`);
    const sec = page.sections.find((s) => s.id === binding.sectionId);
    assert.ok(sec, `Pitch binding "${key}" targets missing section "${binding.sectionId}" on "${binding.pageId}"`);
    const val = readFieldByPath(sec.data, binding.fieldPath);
    assert.equal(
      typeof val === "string" && val.trim().length > 0,
      true,
      `Pitch binding "${key}" field "${binding.fieldPath}" must resolve to non-empty string`,
    );
  }
});

test("maison blueprint: SSR renders all 5 pages cleanly without fallbacks, preserves chrome overrides, and keeps renderers decoupled", () => {
  const r = loadV3React();
  const doc = r.createMaisonWebsiteDocument();

  const expectedMarkers = [
    { pageId: "page-home", marker: /editorial-mosaic/, titlePattern: /Quiet architecture shaped by light and permanence/ },
    { pageId: "page-studio", marker: /framed-cinematic/, titlePattern: /Grounded in site, refined by restraint/ },
    { pageId: "page-projects", marker: /project-journal/, titlePattern: /Selected Works &amp; Interiors/ },
    { pageId: "page-services", marker: /editorial-index/, titlePattern: /Capabilities &amp; Architectural Directory/ },
    { pageId: "page-contact", marker: /editorial-enquiry/, titlePattern: /Begin a quiet conversation/ },
  ];

  for (const entry of expectedMarkers) {
    const html = ReactDOMServer.renderToStaticMarkup(
      React.createElement(r.V3WebsiteRenderer, { doc, pageId: entry.pageId }),
    );
    assert.equal(html.includes('data-v3-fallback="true"'), false, `${entry.pageId} triggered unknown section fallback`);
    assert.match(html, new RegExp(`data-v3-page-id="${entry.pageId}"`));
    assert.match(html, /data-v3-section-variant="editorial-centered"/);
    assert.match(html, /data-v3-section-variant="editorial-signature"/);
    assert.match(html, /data-v3-role="mobile-action-bar"/);
    assert.match(html, entry.marker);
    assert.match(html, entry.titlePattern);
  }

  // Page chrome override compatibility (minimal / hidden)
  const overridden = v3.setPageChromeOverride(doc, "page-studio", { header: "minimal", footer: "hidden" });
  const studioHtml = ReactDOMServer.renderToStaticMarkup(
    React.createElement(r.V3WebsiteRenderer, { doc: overridden, pageId: "page-studio" }),
  );
  assert.match(studioHtml, /data-v3-header-mode="minimal"/);
  assert.equal(studioHtml.includes('data-v3-role="footer"'), false);

  // Ensure zero Maison template-specific logic inside shared renderer or section components
  const rendererFile = fs.readFileSync(path.join(ROOT, "src/site/v3/V3WebsiteRenderer.tsx"), "utf8");
  assert.equal(rendererFile.includes("maison"), false);
  assert.equal(rendererFile.includes("MAISON_BLUEPRINT"), false);

  const componentFiles = collectFiles(
    path.join(ROOT, "src/site/v3/components"),
    (n) => n.endsWith(".ts") || n.endsWith(".tsx"),
  );
  for (const file of componentFiles) {
    const src = fs.readFileSync(file, "utf8");
    assert.equal(src.includes("maison-architecture"), false, `${file} must stay template-agnostic`);
    assert.equal(src.includes("MAISON_BLUEPRINT"), false, `${file} must stay template-agnostic`);
  }
});
