const test = require("node:test");
const assert = require("node:assert/strict");
const { execFileSync } = require("node:child_process");
const fs = require("node:fs");
const path = require("node:path");

const ROOT = path.resolve(__dirname, "../..");
const OUT = process.env.TEST_OUT;
const { RESPONSIVE_ASSETS } = require(path.join(OUT, "site/v3/responsiveAssets.generated.js"));
const { resolveResponsiveSrcSet } = require(path.join(OUT, "site/v3/responsiveMedia.js"));
const { V3_MEDIA_SIZES, gridMediaSizes, mosaicMediaSizes } = require(
  path.join(OUT, "site/v3/mediaSizes.js"),
);
const { TEMPLATE_THUMBNAIL_RESPONSIVE } = require(
  path.join(OUT, "templates/thumbnailResponsive.generated.js"),
);
const { resolveResponsiveThumbnailSrcSet } = require(
  path.join(OUT, "templates/thumbnailMedia.js"),
);
const { PUBLIC_TEMPLATE_CATALOG } = require(path.join(OUT, "templates/catalogMeta.js"));
const v3 = {
  ...require(path.join(OUT, "site/v3/index.js")),
  ...require(path.join(OUT, "site/v3/maisonBlueprint.js")),
  ...require(path.join(OUT, "site/v3/crownBladeBlueprint.js")),
  ...require(path.join(OUT, "site/v3/serenityGlowBlueprint.js")),
};

const MAISON_ASSETS = [
  "/v3-assets/maison/maison-hero-detail.jpg",
  "/v3-assets/maison/maison-hero-salon.jpg",
  "/v3-assets/maison/maison-studio-pavilion.jpg",
];

const DEMO_ASSETS = [
  "/v3-demo/atelier-immersive.jpg",
  "/v3-demo/atelier-split.jpg",
];

function listFilesRecursive(dir) {
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...listFilesRecursive(fullPath));
    else if (entry.isFile()) out.push(fullPath);
  }
  return out.sort();
}

test("p2.4.3 responsiveMedia: covers bundled raster photos and preserves responsive candidates, preserves Maison URLs, and ignores external/data/cloud URLs", () => {
  const publicDir = path.join(ROOT, "public");
  const rasterFiles = ["v3-assets", "v3-demo"].flatMap((dir) =>
    listFilesRecursive(path.join(publicDir, dir))
      .filter((filePath) => /\.(?:jpe?g|png|webp|avif)$/i.test(filePath))
      .map((filePath) => `/${path.relative(publicDir, filePath).split(path.sep).join("/")}`));
  assert.deepEqual(Object.keys(RESPONSIVE_ASSETS).sort(), rasterFiles.sort(),
    "every bundled raster needs responsive coverage; SVG branding and provenance docs are not raster sources");

  for (const url of rasterFiles) {
    const srcSet = resolveResponsiveSrcSet(url);
    const candidates = RESPONSIVE_ASSETS[url];
    assert.equal(srcSet, candidates.map(({ url, width }) => `${url} ${width}w`).join(", "), url);
  }

  for (const demoUrl of DEMO_ASSETS) {
    const srcSet = resolveResponsiveSrcSet(demoUrl);
    assert.match(srcSet, /\/v3-assets-responsive\/v3-demo\//);
  }

  // Existing Maison derivative URLs remain compatible, now with native resolution candidates as well
  for (const url of MAISON_ASSETS) {
    const srcSet = resolveResponsiveSrcSet(url);
    assert.match(srcSet, /\/v3-assets-responsive\/maison\//);
  }
  const detailSet = resolveResponsiveSrcSet("/v3-assets/maison/maison-hero-detail.jpg");
  assert.ok(detailSet.includes("/v3-assets-responsive/maison/maison-hero-detail-480w.webp 480w"));
  assert.ok(detailSet.includes("/v3-assets-responsive/maison/maison-hero-detail-768w.webp 768w"));
  assert.ok(detailSet.includes("/v3-assets-responsive/maison/maison-hero-detail-1200w.webp 1200w"));

  const salonSet = resolveResponsiveSrcSet("/v3-assets/maison/maison-hero-salon.jpg");
  assert.ok(salonSet.includes("/v3-assets-responsive/maison/maison-hero-salon-480w.webp 480w"));
  assert.ok(salonSet.includes("/v3-assets-responsive/maison/maison-hero-salon-768w.webp 768w"));
  assert.ok(salonSet.includes("/v3-assets-responsive/maison/maison-hero-salon-896w.webp 896w"));

  const pavilionSet = resolveResponsiveSrcSet("/v3-assets/maison/maison-studio-pavilion.jpg");
  assert.ok(pavilionSet.includes("/v3-assets-responsive/maison/maison-studio-pavilion-480w.webp 480w"));
  assert.ok(pavilionSet.includes("/v3-assets-responsive/maison/maison-studio-pavilion-768w.webp 768w"));
  assert.ok(pavilionSet.includes("/v3-assets-responsive/maison/maison-studio-pavilion-1280w.webp 1280w"));
  assert.ok(pavilionSet.includes("/v3-assets-responsive/maison/maison-studio-pavilion-1376w.webp 1376w"));
  assert.equal(pavilionSet.includes("1920w"), false);

  // Unknown local paths retain original URL (undefined srcSet)
  for (const unknown of [
    undefined,
    "",
    "/v3-assets/maison/does-not-exist.jpg",
    "/v3-demo/does-not-exist.jpg",
    "__proto__",
    "/v3-assets/__proto__",
    "/v3-demo/__proto__",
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

test("p2.4.3 responsiveAssets.generated: all entries exist on disk, match exact widths, avoid upscaling/duplication, and include native width", () => {
  const entries = Object.entries(RESPONSIVE_ASSETS);

  for (const [canonicalUrl, candidates] of entries) {
    const origPath = path.join(ROOT, "public", canonicalUrl.slice(1));
    assert.equal(fs.existsSync(origPath), true, `Original file missing: ${canonicalUrl}`);
    const origBytes = fs.statSync(origPath).size;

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
    const seenWidths = new Set();

    for (const candidate of candidates) {
      assert.ok(candidate.width > prevWidth, `candidates not strictly ascending for ${canonicalUrl}`);
      assert.equal(seenWidths.has(candidate.width), false, `duplicate width ${candidate.width}`);
      seenWidths.add(candidate.width);
      assert.ok(candidate.width <= origW, `derivative ${candidate.url} upscaled past ${origW}px`);
      assert.ok(candidate.width <= 1920, `derivative ${candidate.url} exceeded 1920px cap`);
      prevWidth = candidate.width;

      const filePath = path.join(ROOT, "public", candidate.url.slice(1));
      assert.equal(fs.existsSync(filePath), true, `Generated file missing: ${candidate.url}`);
      if (candidate.url !== canonicalUrl) {
        const outBytes = fs.statSync(filePath).size;
        assert.ok(
          outBytes < origBytes,
          `Derivative ${candidate.url} (${outBytes} B) is not smaller than original (${origBytes} B)`,
        );
      }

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

    const expectedNative = Math.min(origW, 1920);
    assert.equal(
      seenWidths.has(expectedNative),
      true,
      `Expected native-resolution ${expectedNative}w candidate for ${canonicalUrl}`,
    );
  }
});

test("p2.4.3 catalogue thumbnails: 320w/480w derivatives + 760w canonical fallback, matching layout dimensions and TemplatePreview wiring", () => {
  assert.deepEqual(Object.keys(TEMPLATE_THUMBNAIL_RESPONSIVE).sort(),
    PUBLIC_TEMPLATE_CATALOG.map(({ thumbnailUrl }) => thumbnailUrl).sort());

  for (const template of PUBLIC_TEMPLATE_CATALOG) {
    const canonicalUrl = template.thumbnailUrl;
    const candidates = TEMPLATE_THUMBNAIL_RESPONSIVE[canonicalUrl];
    assert.ok(candidates && candidates.length === 3, `Expected 3 candidates for ${canonicalUrl}`);
    assert.deepEqual(
      candidates.map((c) => c.width),
      [320, 480, 760],
    );
    assert.equal(candidates[2].url, canonicalUrl);

    const origPath = path.join(ROOT, "public", canonicalUrl.slice(1));
    assert.equal(fs.existsSync(origPath), true);
    const origBytes = fs.statSync(origPath).size;
    const [origW, origH] = execFileSync("identify", ["-format", "%w %h", origPath], {
      encoding: "utf8",
    })
      .trim()
      .split(/\s+/)
      .map(Number);
    const origRatio = origW / origH;

    for (const candidate of candidates) {
      const filePath = path.join(ROOT, "public", candidate.url.slice(1));
      assert.equal(fs.existsSync(filePath), true, `Missing thumbnail candidate: ${candidate.url}`);
      if (candidate.url !== canonicalUrl) {
        assert.ok(fs.statSync(filePath).size < origBytes);
      }
      const [actualW, actualH] = execFileSync("identify", ["-format", "%w %h", filePath], {
        encoding: "utf8",
      })
        .trim()
        .split(/\s+/)
        .map(Number);
      assert.equal(actualW, candidate.width);
      assert.ok(Math.abs(actualW / actualH - origRatio) < 0.02);
    }

    const srcSet = resolveResponsiveThumbnailSrcSet(canonicalUrl);
    assert.ok(srcSet && srcSet.includes("320w") && srcSet.includes("480w") && srcSet.includes("760w"));
  }

  assert.equal(resolveResponsiveThumbnailSrcSet(undefined), undefined);
  assert.equal(resolveResponsiveThumbnailSrcSet("https://example.com/thumb.webp"), undefined);
  assert.equal(resolveResponsiveThumbnailSrcSet("/template-thumbnails/__proto__"), undefined);
});

test("p2.4.3 mediaSizes, intelligent lazy loading defaults, hero eager/priority, gallery lazy, and studio asset fixes", () => {
  // Sizing helpers match expected breakpoints and desktop caps
  assert.equal(V3_MEDIA_SIZES.full, "100vw");
  assert.match(V3_MEDIA_SIZES.half, /\(min-width: 1024px\) 50vw/);
  assert.match(V3_MEDIA_SIZES.fiveTwelfths, /\(min-width: 1024px\) 42vw/);
  assert.match(V3_MEDIA_SIZES.sevenTwelfths, /\(min-width: 1024px\) 59vw/);
  assert.match(gridMediaSizes(4, 2, 640), /\(min-width: 1024px\) 25vw/);
  assert.match(gridMediaSizes(4, 2, 640), /\(min-width: 640px\) 50vw/);
  assert.match(gridMediaSizes(3, 2), /\(min-width: 768px\) 50vw/);
  assert.match(mosaicMediaSizes(7), /\(min-width: 768px\) 58\.3333/);
  assert.match(mosaicMediaSizes(5), /\(min-width: 768px\) 41\.6666/);

  // V3Media defaults to lazy loading while keeping responsive fallback and focal point
  const mediaSrc = fs.readFileSync(path.join(ROOT, "src/site/v3/components/V3Media.tsx"), "utf8");
  assert.match(mediaSrc, /loading = "lazy"/);
  assert.match(mediaSrc, /sizes = "100vw"/);
  assert.match(mediaSrc, /fetchPriority = "auto"/);
  assert.match(mediaSrc, /setFailedResponsiveSrc\(src\)/);
  assert.match(mediaSrc, /objectPosition:/);

  // Heroes explicitly stay eager + high priority (secondary stays eager + auto)
  const heroSrc = fs.readFileSync(path.join(ROOT, "src/site/v3/components/V3Hero.tsx"), "utf8");
  assert.match(heroSrc, /loading="eager"/);
  assert.match(heroSrc, /fetchPriority="high"/);

  const heroCreativeSrc = fs.readFileSync(
    path.join(ROOT, "src/site/v3/components/V3HeroCreative.tsx"),
    "utf8",
  );
  assert.match(heroCreativeSrc, /fieldKey="media"[\s\S]{0,300}loading="eager"[\s\S]{0,240}fetchPriority="high"/);
  assert.match(heroCreativeSrc, /fieldKey="secondaryMedia"[\s\S]{0,300}loading="eager"[\s\S]{0,240}fetchPriority="auto"/);

  // Business logos remain immediately loaded
  const logoSrc = fs.readFileSync(
    path.join(ROOT, "src/site/v3/components/V3BusinessLogo.tsx"),
    "utf8",
  );
  assert.equal(/loading="lazy"/.test(logoSrc), false);

  // Gallery images are all lazy and pass layout sizes (no idx === 0 / idx < 2 eager overrides)
  const gallerySrc = fs.readFileSync(
    path.join(ROOT, "src/site/v3/components/V3Gallery.tsx"),
    "utf8",
  );
  assert.equal(gallerySrc.includes('idx === 0 ? "eager"'), false);
  assert.equal(gallerySrc.includes('idx < 2 ? "eager"'), false);
  assert.match(gallerySrc, /sizes=\{V3_MEDIA_SIZES\.sevenTwelfths\}/);
  assert.match(gallerySrc, /sizes=\{editorialMosaicMediaSizes\(composition.layout, span, idx, items.length\)\}/);

  // Section renderers apply slot-accurate sizes
  const aboutSrc = fs.readFileSync(path.join(ROOT, "src/site/v3/components/V3About.tsx"), "utf8");
  assert.match(aboutSrc, /sizes=\{V3_MEDIA_SIZES\.half\}/);
  assert.match(aboutSrc, /sizes=\{editorialNarrativeMediaSizes\(composition.layout\)\}/);

  const servicesSrc = fs.readFileSync(
    path.join(ROOT, "src/site/v3/components/V3ServicesEditorial.tsx"),
    "utf8",
  );
  assert.match(servicesSrc, /sizes=\{V3_MEDIA_SIZES\.sevenTwelfths\}/);
  assert.match(servicesSrc, /sizes=\{portfolioGridSizes\(gridItems\.length\)\}/);

  const teamSrc = fs.readFileSync(path.join(ROOT, "src/site/v3/components/V3Team.tsx"), "utf8");
  assert.match(teamSrc, /gridMediaSizes\(4, 2, 640\)/);
  assert.match(teamSrc, /gridMediaSizes\(2, 2\)/);
  assert.match(teamSrc, /gridMediaSizes\(3, 2\)/);
  assert.match(teamSrc, /sizes=\{imageSizes\}/);

  const articlesSrc = fs.readFileSync(
    path.join(ROOT, "src/site/v3/components/V3Articles.tsx"),
    "utf8",
  );
  assert.match(articlesSrc, /gridMediaSizes\(cols === 2 \? 2 : 3, 2\)/);

  const testimonialsSrc = fs.readFileSync(
    path.join(ROOT, "src/site/v3/components/V3Testimonials.tsx"),
    "utf8",
  );
  assert.match(testimonialsSrc, /sizes="48px"/);
  assert.match(testimonialsSrc, /sizes="56px"/);

  const contactSrc = fs.readFileSync(
    path.join(ROOT, "src/site/v3/components/V3Contact.tsx"),
    "utf8",
  );
  assert.match(contactSrc, /sizes=\{V3_MEDIA_SIZES\.sevenTwelfths\}/);

  const ctaSrc = fs.readFileSync(path.join(ROOT, "src/site/v3/components/V3Cta.tsx"), "utf8");
  assert.match(ctaSrc, /sizes=\{V3_MEDIA_SIZES\.full\}/);

  // Studio sampleData uses valid existing paths instead of broken barber-1.jpg / service-skin.jpg
  const sampleDataSrc = fs.readFileSync(
    path.join(ROOT, "src/site/v3/studio/sampleData.ts"),
    "utf8",
  );
  assert.equal(sampleDataSrc.includes("/v3-assets/crown-blade/barber-1.jpg"), false);
  assert.equal(sampleDataSrc.includes("/v3-assets/serenity-glow/service-skin.jpg"), false);
  assert.ok(sampleDataSrc.includes("/v3-assets/crown-blade/barber.jpg"));
  assert.ok(sampleDataSrc.includes("/v3-assets/serenity-glow/skin-ritual.jpg"));
  assert.equal(fs.existsSync(path.join(ROOT, "public/v3-assets/crown-blade/barber.jpg")), true);
  assert.equal(
    fs.existsSync(path.join(ROOT, "public/v3-assets/serenity-glow/skin-ritual.jpg")),
    true,
  );

  for (const doc of [
    v3.createMaisonWebsiteDocument(),
    v3.createCrownBladeWebsiteDocument(),
    v3.createSerenityGlowWebsiteDocument(),
  ]) {
    assert.equal(v3.parseWebsiteDocumentV3(doc).ok, true);
  }
});
