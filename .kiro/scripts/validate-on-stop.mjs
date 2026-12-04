// Kiro Stop hook: runs `npm run validate` when the agent ends a turn.
//
// Skips when the working tree is clean, or when it is identical to the last state that
// passed, so conversation-only turns cost a few git calls instead of a full validation.
// Exit 1 sends stderr back to the agent and keeps it working until the checks pass.
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import {
  existsSync,
  mkdirSync,
  readFileSync,
  realpathSync,
  writeFileSync,
} from "node:fs";

// Kiro may start this script with a lowercase drive letter (`c:\...`) on Windows.
// Vitest then loads itself twice under two spellings of the same path and every test
// file fails with "failed to find the current suite". The native realpath restores
// the canonical casing (`C:\...`) for this process and the `npm` it spawns.
process.chdir(realpathSync.native(process.cwd()));

const CACHE_FILE = "node_modules/.cache/kiro-validate.sha256";
const OUTPUT_TAIL_LINES = 80;

function git(args) {
  return (
    spawnSync("git", args, { encoding: "utf8", maxBuffer: 64 * 1024 * 1024 })
      .stdout ?? ""
  );
}

function workingTreeFingerprint() {
  const trackedDiff = git(["diff", "HEAD", "--no-ext-diff", "--binary"]);
  const untracked = git(["ls-files", "--others", "--exclude-standard", "-z"])
    .split("\0")
    .filter(Boolean);

  if (!trackedDiff && untracked.length === 0) return null;

  const hash = createHash("sha256").update(trackedDiff);
  for (const file of untracked) {
    // Paths come from `git ls-files`, so they are repository files.
    // eslint-disable-next-line security/detect-non-literal-fs-filename
    hash.update(file).update(existsSync(file) ? readFileSync(file) : "");
  }
  return hash.digest("hex");
}

function readCache() {
  return existsSync(CACHE_FILE) ? readFileSync(CACHE_FILE, "utf8").trim() : "";
}

function writeCache(fingerprint) {
  mkdirSync("node_modules/.cache", { recursive: true });
  writeFileSync(CACHE_FILE, fingerprint);
}

const fingerprint = workingTreeFingerprint();
if (!fingerprint || fingerprint === readCache()) process.exit(0);

// A single command string: `shell: true` resolves npm.cmd on Windows.
const result = spawnSync("npm run validate", { shell: true, encoding: "utf8" });

if (result.status === 0) {
  writeCache(fingerprint);
  process.exit(0);
}

const output = `${result.stdout ?? ""}\n${result.stderr ?? ""}`
  .trim()
  .split("\n");
process.stderr.write(
  [
    "`npm run validate` failed after your changes. Fix the problems below before finishing.",
    "",
    ...output.slice(-OUTPUT_TAIL_LINES),
  ].join("\n"),
);
process.exit(1);
