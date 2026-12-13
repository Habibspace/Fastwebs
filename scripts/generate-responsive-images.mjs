#!/usr/bin/env node
// Generates optimized responsive WebP derivatives for bundled template photography
// and catalogue thumbnails using ImageMagick (`convert` + `identify`), and emits:
//   - src/site/v3/responsiveAssets.generated.ts
//   - src/templates/thumbnailResponsive.generated.ts

import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const ROOT = path.resolve(import.meta.dirname, "..");
const PUBLIC_DIR = path.join(ROOT, "public");
const SOURCE_DIR = path.join(PUBLIC_DIR, "v3-assets");
const DEMO_SOURCE_DIR = path.join(PUBLIC_DIR, "v3-demo");
const OUTPUT_DIR = path.join(PUBLIC_DIR, "v3-assets-responsive");
const MANIFEST_PATH = path.join(ROOT, "src", "site", "v3", "responsiveAssets.generated.ts");

const THUMB_SOURCE_DIR = path.join(PUBLIC_DIR, "template-thumbnails");
const THUMB_OUTPUT_DIR = path.join(PUBLIC_DIR, "template-thumbnails-responsive");
const THUMB_MANIFEST_PATH = path.join(
  ROOT,
  "src",
  "templates",
  "thumbnailResponsive.generated.ts",
);

const TARGET_WIDTHS = [480, 768, 1280, 1920];
const THUMB_TARGET_WIDTHS = [320, 480];
const WEBP_QUALITY = 82;
const RASTER_EXTENSIONS = new Set([".jpg", ".jpeg", ".png", ".webp", ".avif"]);

function assertImageMagickAvailable() {
  try {
    execFileSync("convert", ["-version"], { stdio: "ignore" });
    execFileSync("identify", ["-version"], { stdio: "ignore" });
  } catch {
    throw new Error(
      "ImageMagick (`convert` and `identify`) is required to generate responsive images.",
    );
  }
}

function listFilesRecursive(dir) {
  if (!fs.existsSync(dir)) return [];
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  entries.sort((a, b) => a.name.localeCompare(b.name));
  const files = [];
  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...listFilesRecursive(fullPath));
    } else if (entry.isFile()) {
      files.push(fullPath);
    }
  }
  return files;
}

function inspectSourceImage(filePath) {
  const frameOut = execFileSync("identify", ["-format", "%n\n", filePath], {
    encoding: "utf8",
  }).trim();
  const frameCount = frameOut.split(/\r?\n/).filter(Boolean).length;
  if (frameCount > 1) {
    return { animated: true, width: 0, height: 0 };
  }

  // Measure dimensions after applying EXIF orientation so portrait/landscape widths are exact.
  const dimOut = execFileSync(
    "convert",
    [filePath, "-auto-orient", "-format", "%w %h", "info:"],
    { encoding: "utf8" },
  ).trim();
  const [wStr, hStr] = dimOut.split(/\s+/);
  const width = Number(wStr);
  const height = Number(hStr);
  if (!Number.isFinite(width) || !Number.isFinite(height) || width <= 0 || height <= 0) {
    throw new Error(`Unable to read valid image dimensions for ${filePath}`);
  }
  return { animated: false, width, height };
}

function generateWebpDerivative(srcPath, destPath, targetWidth, origBytes) {
  fs.mkdirSync(path.dirname(destPath), { recursive: true });
  const tmpPath = `${destPath}.${process.pid}.tmp.webp`;
  try {
    execFileSync(
      "convert",
      [
        srcPath,
        "-auto-orient",
        "-resize",
        `${targetWidth}x>`,
        // Strip non-color metadata (EXIF/XMP/IPTC/APP) while keeping ICC profiles intact.
        "+profile",
        "!icc,*",
        "-quality",
        String(WEBP_QUALITY),
        "-define",
        "webp:method=6",
        "-define",
        "webp:alpha-quality=90",
        tmpPath,
      ],
      { stdio: "inherit" },
    );

    const actualDim = execFileSync("identify", ["-format", "%w %h", tmpPath], {
      encoding: "utf8",
    }).trim();
    const [wStr, hStr] = actualDim.split(/\s+/);
    const actualWidth = Number(wStr);
    const actualHeight = Number(hStr);
    if (
      !Number.isFinite(actualWidth) ||
      !Number.isFinite(actualHeight) ||
      actualWidth <= 0 ||
      actualHeight <= 0
    ) {
      throw new Error(`Generated derivative has invalid dimensions: ${destPath}`);
    }

    const bytes = fs.statSync(tmpPath).size;
    if (bytes >= origBytes) {
      return { width: actualWidth, height: actualHeight, bytes, skippedLarger: true };
    }

    fs.renameSync(tmpPath, destPath);
    return { width: actualWidth, height: actualHeight, bytes, skippedLarger: false };
  } finally {
    if (fs.existsSync(tmpPath)) {
      fs.rmSync(tmpPath, { force: true });
    }
  }
}

function buildOutputStemMap(eligibleFiles, sourceDir) {
  const stemGroups = new Map();
  for (const filePath of eligibleFiles) {
    const ext = path.extname(filePath).toLowerCase();
    const relFromSource = path.relative(sourceDir, filePath);
    const baseStem = relFromSource.slice(0, relFromSource.length - ext.length);
    const group = stemGroups.get(baseStem) ?? [];
    group.push({ filePath, ext, baseStem });
    stemGroups.set(baseStem, group);
  }

  const outputStemByFile = new Map();
  for (const [baseStem, items] of stemGroups.entries()) {
    const hasCollision = items.length > 1;
    for (const item of items) {
      const extTag = item.ext.slice(1).replace(/[^a-z0-9]/gi, "");
      outputStemByFile.set(
        item.filePath,
        hasCollision ? `${baseStem}-${extTag}` : baseStem,
      );
    }
  }
  return outputStemByFile;
}

function publicUrlFor(filePath) {
  return `/${path.relative(PUBLIC_DIR, filePath).split(path.sep).join("/")}`;
}

function reportStaleFiles(outputDir, expectedOutputFiles) {
  const staleFiles = listFilesRecursive(outputDir).filter(
    (existingPath) => !expectedOutputFiles.has(existingPath),
  );
  if (staleFiles.length > 0) {
    console.warn(
      `Found ${staleFiles.length} stale file(s) in ${path.relative(ROOT, outputDir)} (not deleted):`,
    );
    for (const stalePath of staleFiles) {
      console.warn(`  - ${path.relative(ROOT, stalePath)}`);
    }
  }
}

function writeManifestAtomically(manifestPath, content) {
  const tmpManifest = `${manifestPath}.${process.pid}.tmp.ts`;
  try {
    fs.writeFileSync(tmpManifest, content, "utf8");
    fs.renameSync(tmpManifest, manifestPath);
  } finally {
    if (fs.existsSync(tmpManifest)) {
      fs.rmSync(tmpManifest, { force: true });
    }
  }
  console.log(`Wrote ${path.relative(ROOT, manifestPath)}`);
}

function formatManifest(manifestEntries, interfaceName, exportName, comment) {
  const blocks = manifestEntries.map(([canonicalUrl, candidates]) => {
    const items = candidates
      .map((c) => `    { url: ${JSON.stringify(c.url)}, width: ${c.width} },`)
      .join("\n");
    return `  ${JSON.stringify(canonicalUrl)}: [\n${items}\n  ],`;
  });

  return `// Auto-generated by scripts/generate-responsive-images.mjs.
// ${comment}

export interface ${interfaceName} {
  readonly url: string;
  readonly width: number;
}

export const ${exportName}: Readonly<
  Record<string, readonly ${interfaceName}[]>
> = {
${blocks.join("\n")}
};
`;
}

function dedupeAndValidateCandidates(candidates) {
  const byWidth = new Map();
  for (const candidate of candidates) {
    const diskPath = path.join(PUBLIC_DIR, candidate.url.slice(1));
    if (!fs.existsSync(diskPath)) continue;
    if (!byWidth.has(candidate.width)) {
      byWidth.set(candidate.width, candidate);
    }
  }
  return [...byWidth.values()].sort((a, b) => a.width - b.width);
}

function processV3Assets() {
  const sourceRoots = [
    { sourceDir: SOURCE_DIR, outputSubdir: "" },
    ...(fs.existsSync(DEMO_SOURCE_DIR)
      ? [{ sourceDir: DEMO_SOURCE_DIR, outputSubdir: "v3-demo" }]
      : []),
  ];

  if (!fs.existsSync(SOURCE_DIR)) {
    throw new Error(`Source directory not found: ${SOURCE_DIR}`);
  }

  fs.mkdirSync(OUTPUT_DIR, { recursive: true });
  const expectedOutputFiles = new Set();
  const manifest = [];
  let totalOrigBytes = 0;
  let generatedCount = 0;

  for (const { sourceDir, outputSubdir } of sourceRoots) {
    const sourceFiles = listFilesRecursive(sourceDir);
    const eligibleFiles = sourceFiles.filter((srcPath) => {
      const ext = path.extname(srcPath).toLowerCase();
      return ext !== ".svg" && RASTER_EXTENSIONS.has(ext);
    });

    const outputStemByFile = buildOutputStemMap(eligibleFiles, sourceDir);

    for (const srcPath of eligibleFiles) {
      const meta = inspectSourceImage(srcPath);
      if (meta.animated) {
        console.log(`Skipping animated image: ${path.relative(ROOT, srcPath)}`);
        continue;
      }

      const canonicalUrl = publicUrlFor(srcPath);
      const baseStem = outputStemByFile.get(srcPath);
      const outputStem = outputSubdir ? path.join(outputSubdir, baseStem) : baseStem;
      const origBytes = fs.statSync(srcPath).size;
      totalOrigBytes += origBytes;

      const maxWidth = Math.min(meta.width, 1920);
      const widths = [...new Set([
        ...TARGET_WIDTHS.filter((w) => w <= maxWidth),
        maxWidth,
      ])].sort((a, b) => a - b);

      const candidates = [];
      let skippedNativeLarger = false;

    console.log(
      `${canonicalUrl} (${meta.width}x${meta.height}, ${(origBytes / 1024).toFixed(1)} KB)`,
    );

    for (const targetWidth of widths) {
      const destPath = path.join(OUTPUT_DIR, `${outputStem}-${targetWidth}w.webp`);
      if (expectedOutputFiles.has(destPath)) {
        throw new Error(`Output filename collision detected: ${destPath}`);
      }

      const generated = generateWebpDerivative(srcPath, destPath, targetWidth, origBytes);
      if (generated.width > meta.width) {
        fs.rmSync(destPath, { force: true });
        throw new Error(
          `Refusing upscaled derivative for ${canonicalUrl}: ${generated.width}w > ${meta.width}w`,
        );
      }

      if (generated.skippedLarger) {
        console.log(
          `  -> skipped ${targetWidth}w (${(generated.bytes / 1024).toFixed(1)} KB >= original ${(origBytes / 1024).toFixed(1)} KB)`,
        );
        if (generated.width === meta.width) {
          skippedNativeLarger = true;
        }
        continue;
      }

      expectedOutputFiles.add(destPath);
      generatedCount += 1;
      const outUrl = publicUrlFor(destPath);
      candidates.push({ url: outUrl, width: generated.width });
      console.log(
        `  -> ${outUrl} (${generated.width}x${generated.height}, ${(generated.bytes / 1024).toFixed(1)} KB)`,
      );
    }

    if (skippedNativeLarger && candidates.length > 0 && meta.width <= 1920) {
      candidates.push({ url: canonicalUrl, width: meta.width });
    }

      const validCandidates = dedupeAndValidateCandidates(candidates);
      if (validCandidates.length > 0) {
        manifest.push([canonicalUrl, validCandidates]);
      }
    }
  }

  reportStaleFiles(OUTPUT_DIR, expectedOutputFiles);
  manifest.sort(([a], [b]) => a.localeCompare(b));

  writeManifestAtomically(
    MANIFEST_PATH,
    formatManifest(
      manifest,
      "ResponsiveImageCandidate",
      "RESPONSIVE_ASSETS",
      "Maps canonical bundled photo URLs to generated WebP responsive derivatives.",
    ),
  );

  console.log(
    `V3 assets: covered ${manifest.length} originals (${(totalOrigBytes / 1024 / 1024).toFixed(2)} MB), generated ${generatedCount} derivatives.`,
  );
}

function processCatalogueThumbnails() {
  if (!fs.existsSync(THUMB_SOURCE_DIR)) {
    throw new Error(`Thumbnail source directory not found: ${THUMB_SOURCE_DIR}`);
  }

  fs.mkdirSync(THUMB_OUTPUT_DIR, { recursive: true });
  const sourceFiles = listFilesRecursive(THUMB_SOURCE_DIR).filter((srcPath) => {
    const ext = path.extname(srcPath).toLowerCase();
    return ext !== ".svg" && RASTER_EXTENSIONS.has(ext);
  });

  const outputStemByFile = buildOutputStemMap(sourceFiles, THUMB_SOURCE_DIR);
  const expectedOutputFiles = new Set();
  const manifest = [];
  let totalOrigBytes = 0;
  let generatedCount = 0;

  for (const srcPath of sourceFiles) {
    const meta = inspectSourceImage(srcPath);
    if (meta.animated) {
      console.log(`Skipping animated thumbnail: ${path.relative(ROOT, srcPath)}`);
      continue;
    }

    const canonicalUrl = publicUrlFor(srcPath);
    const outputStem = outputStemByFile.get(srcPath);
    const origBytes = fs.statSync(srcPath).size;
    totalOrigBytes += origBytes;

    const widths = THUMB_TARGET_WIDTHS.filter((w) => w < meta.width);
    const candidates = [];

    console.log(
      `${canonicalUrl} (${meta.width}x${meta.height}, ${(origBytes / 1024).toFixed(1)} KB)`,
    );

    for (const targetWidth of widths) {
      const destPath = path.join(THUMB_OUTPUT_DIR, `${outputStem}-${targetWidth}w.webp`);
      if (expectedOutputFiles.has(destPath)) {
        throw new Error(`Thumbnail output filename collision detected: ${destPath}`);
      }

      const generated = generateWebpDerivative(srcPath, destPath, targetWidth, origBytes);
      if (generated.width >= meta.width) {
        fs.rmSync(destPath, { force: true });
        continue;
      }

      if (generated.skippedLarger) {
        console.log(
          `  -> skipped ${targetWidth}w (${(generated.bytes / 1024).toFixed(1)} KB >= original ${(origBytes / 1024).toFixed(1)} KB)`,
        );
        continue;
      }

      expectedOutputFiles.add(destPath);
      generatedCount += 1;
      const outUrl = publicUrlFor(destPath);
      candidates.push({ url: outUrl, width: generated.width });
      console.log(
        `  -> ${outUrl} (${generated.width}x${generated.height}, ${(generated.bytes / 1024).toFixed(1)} KB)`,
      );
    }

    // Preserve the original 760px thumbnail as the largest candidate and fallback.
    if (candidates.length > 0) {
      candidates.push({ url: canonicalUrl, width: meta.width });
      const validCandidates = dedupeAndValidateCandidates(candidates);
      manifest.push([canonicalUrl, validCandidates]);
    }
  }

  reportStaleFiles(THUMB_OUTPUT_DIR, expectedOutputFiles);
  manifest.sort(([a], [b]) => a.localeCompare(b));

  writeManifestAtomically(
    THUMB_MANIFEST_PATH,
    formatManifest(
      manifest,
      "ResponsiveThumbnailCandidate",
      "TEMPLATE_THUMBNAIL_RESPONSIVE",
      "Maps canonical /template-thumbnails/<id>.webp URLs to responsive WebP candidates.",
    ),
  );

  console.log(
    `Thumbnails: covered ${manifest.length} originals (${(totalOrigBytes / 1024).toFixed(1)} KB), generated ${generatedCount} derivatives.`,
  );
}

function main() {
  assertImageMagickAvailable();
  processV3Assets();
  processCatalogueThumbnails();
}

main();
