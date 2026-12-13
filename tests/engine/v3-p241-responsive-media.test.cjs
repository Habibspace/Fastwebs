const test = require("node:test");
const assert = require("node:assert/strict");
const { execFileSync } = require("node:child_process");
const fs = require("node:fs");
const path = require("node:path");

const ROOT = path.resolve(__dirname, "../..");
const OUT = process.env.TEST_OUT;
const { RESPONSIVE_ASSETS } = require(path.join(OUT, "site/v3/responsiveAssets.generated.js"));
const { resolveResponsiveSrcSet } = require(path.join(OUT, "site/v3/responsiveMedia.js"));
const v3 = require(path.join(OUT, "site/v3/index.js"));

const MAISON_ASSETS = [
  "/v3-assets/maison/maison-hero-detail.jpg",
  "/v3-assets/maison/maison-hero-salon.jpg",
  "/v3-assets/maison/maison-studio-pavilion.jpg",
];

test("p2.4.1 responsiveMedia: resolves known Maison assets and ignores unknown, external, data, and cloud URLs", () => {
  for (const url of MAISON_ASSETS) {
    const srcSet = resolveResponsiveSrcSet(url);
    assert.ok(srcSet && srcSet.includes("480w"), `expected 480w candidate for ${url}`);
    assert.ok(srcSet.includes("768w"), `expected 768w candidate for ${url}`);
    assert.match(srcSet, /^\/v3-assets-responsive\/maison\//);
  }

  // Pavilion original is 1376w, so 1280w is included without upscaling to 1920w
  const pavilionSet = resolveResponsiveSrcSet("/v3-assets/maison/maison-studio-pavilion.jpg");
  assert.ok(pavilionSet.includes("1280w"));
  assert.equal(pavilionSet.includes("1920w"), false);

  // Unknown local paths retain original URL (undefined srcSet)
  for (const unknown of [
    undefined,
    "",
    "/v3-assets/maison/does-not-exist.jpg",
    "/v3-demo/atelier-split.jpg",
    "/v3-assets/heroes/monument-architecture.jpg",
    "__proto__",
    "/v3-assets/__proto__",
  ]) {
    assert.equal(resolveResponsiveSrcSet(unknown), undefined);
  }

  // External, data, and private cloud storage URLs must never get responsive srcSet
  for (const nonStatic of [
    "https://images.unsplash.com/photo-1629909613654-28e377c37b09?w=1200",
    "http://example.com/photo.jpg",
    "data:image/png;base64,iVBORw0KGgo=",
    "storage://website-media/owner_1/site_1/hero.webp",
  ]) {
    assert.equal(resolveResponsiveSrcSet(nonStatic), undefined);
  }
});

test("p2.4.1 responsiveAssets.generated: all derivative files exist on disk with exact widths and no upscaling", () => {
  const entries = Object.entries(RESPONSIVE_ASSETS);
  assert.equal(entries.length, MAISON_ASSETS.length);

  for (const [canonicalUrl, candidates] of entries) {
    const origPath = path.join(ROOT, "public", canonicalUrl.slice(1));
    assert.equal(fs.existsSync(origPath), true, `Original file missing: ${canonicalUrl}`);

    const [origW, origH] = execFileSync("identify", ["-format", "%w %h", origPath], {
      encoding: "utf8",
    })
      .trim()
      .split(/\s+/)
      .map(Number);
    assert.ok(origW > 0 && origH > 0);
    const origRatio = origW / origH;

    assert.ok(Array.isArray(candidates) && candidates.length > 0);
    let prevWidth = 0;

    for (const candidate of candidates) {
      assert.ok(candidate.width > prevWidth, "candidates should be strictly ascending");
      assert.ok(candidate.width <= origW, `derivative ${candidate.url} upscaled past ${origW}px`);
      prevWidth = candidate.width;

      const filePath = path.join(ROOT, "public", candidate.url.slice(1));
      assert.equal(fs.existsSync(filePath), true, `Generated file missing: ${candidate.url}`);

      const [actualW, actualH] = execFileSync("identify", ["-format", "%w %h", filePath], {
        encoding: "utf8",
      })
        .trim()
        .split(/\s+/)
        .map(Number);
      assert.equal(actualW, candidate.width, `Width mismatch for ${candidate.url}`);
      const ratioDiff = Math.abs(actualW / actualH - origRatio);
      assert.ok(ratioDiff < 0.02, `Aspect ratio drifted for ${candidate.url}: diff=${ratioDiff}`);
    }
  }
});

test("p2.4.1 V3Media & Hero integration: fallback, focal points, sizes, and primary fetchPriority wiring", () => {
  const mediaSrc = fs.readFileSync(path.join(ROOT, "src/site/v3/components/V3Media.tsx"), "utf8");
  assert.match(mediaSrc, /sizes = "100vw"/);
  assert.match(mediaSrc, /fetchPriority = "auto"/);
  assert.match(mediaSrc, /const \[failedResponsiveSrc, setFailedResponsiveSrc\]/);
  assert.match(mediaSrc, /resolveResponsiveSrcSet\(src\)/);
  assert.match(mediaSrc, /sizes=\{srcSet \? sizes : undefined\}/);
  assert.match(mediaSrc, /setFailedResponsiveSrc\(src\)/);
  assert.match(mediaSrc, /objectPosition:/);

  const heroSrc = fs.readFileSync(path.join(ROOT, "src/site/v3/components/V3Hero.tsx"), "utf8");
  assert.match(heroSrc, /fetchPriority="high"/);
  assert.match(heroSrc, /sizes="100vw"/);

  const heroCreativeSrc = fs.readFileSync(
    path.join(ROOT, "src/site/v3/components/V3HeroCreative.tsx"),
    "utf8",
  );
  // editorial-mosaic renders primary media at high priority and secondaryMedia at auto priority
  assert.match(heroCreativeSrc, /fieldKey="media"[\s\S]{0,300}fetchPriority="high"/);
  assert.match(heroCreativeSrc, /fieldKey="secondaryMedia"[\s\S]{0,300}fetchPriority="auto"/);

  // Maison blueprint continues referencing canonical original URLs cleanly
  const maison = v3.createMaisonWebsiteDocument();
  assert.equal(v3.parseWebsiteDocumentV3(maison).ok, true);
});
