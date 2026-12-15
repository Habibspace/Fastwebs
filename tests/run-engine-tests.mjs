// Runs the site-engine tests without adding a test dependency.
//
// 1. Compiles the pure engine modules (src/site and src/templates, excluding React components)
//    to CommonJS in a temporary folder, using the project's TypeScript compiler.
// 2. Runs tests/engine/*.test.cjs with Node's built-in test runner.
//
// The TypeScript compile only emits JavaScript; type checking is done separately by `npm run typecheck`.

import { spawnSync } from "node:child_process";
import { mkdtempSync, readdirSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

function listTs(dir) {
  const found = [];
  for (const name of readdirSync(dir)) {
    const full = path.join(dir, name);
    if (statSync(full).isDirectory()) found.push(...listTs(full));
    else if (name.endsWith(".ts")) found.push(path.relative(root, full));
  }
  return found;
}

const outDir = mkdtempSync(path.join(tmpdir(), "fastwebs-engine-"));
const authUnitFiles = [
  "src/auth/redirectSafety.ts",
  "src/auth/authErrors.ts",
  "src/auth/userDisplayName.ts",
  "src/theme/platformTheme.ts",
];
const engineFiles = [
  ...listTs(path.join(root, "src/site")),
  ...listTs(path.join(root, "src/templates")),
  ...authUnitFiles,
].filter(
  (f) => !f.startsWith(path.join("src", "ui")),
);

const compile = spawnSync(
  "npx",
  [
    "tsc",
    "--ignoreConfig",
    "--outDir", outDir,
    "--rootDir", "src",
    "--module", "commonjs",
    "--target", "es2022",
    "--moduleResolution", "bundler",
    "--skipLibCheck",
    "--lib", "es2022,dom",
    "--types", "node",
    ...engineFiles.map((f) => f.split(path.sep).join("/")),
  ],
  { cwd: root, shell: true, encoding: "utf8" },
);
// JavaScript is emitted even when the compiler reports diagnostics, and the tests themselves fail
// if a module is missing. Diagnostics are printed here; `npx tsc -p tsconfig.app.json --noEmit` is the gate.
if (compile.status !== 0) {
  console.warn("TypeScript reported diagnostics while compiling the engine modules:\n" + compile.stdout);
}

const edgeCompile = spawnSync(
  "npx",
  [
    "tsc",
    "--ignoreConfig",
    "--outDir", path.join(outDir, "_edge"),
    "--rootDir", "supabase/functions/preview-snapshot",
    "--module", "commonjs",
    "--target", "es2022",
    "--moduleResolution", "bundler",
    "--skipLibCheck",
    "--lib", "es2022,dom",
    "supabase/functions/preview-snapshot/handler.ts",
  ],
  { cwd: root, shell: true, encoding: "utf8" },
);
if (edgeCompile.status !== 0) {
  console.warn("TypeScript reported diagnostics while compiling Edge Function handler:\n" + edgeCompile.stdout);
}

const testDir = path.join(root, "tests", "engine");
const testFiles = readdirSync(testDir)
  .filter((f) => f.endsWith(".test.cjs"))
  .map((f) => path.join(testDir, f));

const run = spawnSync(process.execPath, ["--test", ...testFiles], {
  cwd: root,
  stdio: "inherit",
  env: { ...process.env, TEST_OUT: path.join(outDir, "") },
});
process.exit(run.status ?? 1);
