/**
 * `npm run test:e2e`: runs every browser suite in tests/e2e as its own `node --test` process, so each file gets its own
 * timeout. node:test applies --test-timeout to the whole file (a suite-level `timeout` option cannot raise it), and one
 * invocation has only one value, so a slow-by-design suite would otherwise force a long cap on everything.
 *
 *   default cap  300 s per file
 *   studio       600 s: its pointer-sweep tests move at about 50 px/s on purpose and the file needs 250-290 s
 *
 * New *.e2e.mjs files are picked up automatically with the default cap. Exit code is non-zero if any file fails.
 */
import { spawnSync } from "node:child_process";
import { readdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const dir = path.join(root, "tests", "e2e");
const DEFAULT_TIMEOUT_MS = 300_000;
const TIMEOUT_OVERRIDES_MS = { "studio.e2e.mjs": 600_000 };

const files = readdirSync(dir).filter((f) => f.endsWith(".e2e.mjs")).sort();
const failed = [];
for (const file of files) {
  const timeout = TIMEOUT_OVERRIDES_MS[file] ?? DEFAULT_TIMEOUT_MS;
  console.log(`\n=== ${file} (timeout ${timeout / 1000} s) ===`);
  const run = spawnSync(process.execPath, ["--test", "--test-concurrency=1", `--test-timeout=${timeout}`, path.join(dir, file)], { cwd: root, stdio: "inherit" });
  if (run.status !== 0) failed.push(file);
}

console.log(failed.length ? `\nBrowser suites FAILED: ${failed.join(", ")}` : `\nAll ${files.length} browser suites passed.`);
process.exit(failed.length ? 1 : 0);
