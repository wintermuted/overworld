// Publishes files to the gh-pages branch and retries when another workflow pushed first.
//
// PR previews, preview cleanup and the production deploy all push to gh-pages. A shared
// concurrency group would serialise them, but GitHub keeps only one pending run per group and
// cancels the rest, so concurrent PRs would still miss their preview. Instead, each push that
// is rejected fetches the new gh-pages tip, applies the same change again and retries. The
// change is idempotent and each caller writes its own paths, so the retries never conflict.
//
// Usage:
//   node scripts/publish-gh-pages.mjs --source build --target pr-12 --message "..."
//   node scripts/publish-gh-pages.mjs --remove --target pr-12 --message "..."
//   node scripts/publish-gh-pages.mjs --source build --target . --message "..."
//
// A subdirectory target is replaced. The root target (".") copies files over the branch and
// keeps everything else, including the PR previews. The remote is GH_PAGES_REMOTE, or the
// current GitHub repository authenticated with GITHUB_TOKEN.

import { spawnSync } from "node:child_process";
import { cpSync, existsSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { parseArgs } from "node:util";

const { values } = parseArgs({
  options: {
    source: { type: "string" },
    target: { type: "string" },
    remove: { type: "boolean", default: false },
    message: { type: "string" },
    branch: { type: "string", default: "gh-pages" },
    attempts: { type: "string", default: "10" },
  },
});

function fail(message) {
  console.error(`publish-gh-pages: ${message}`);
  process.exit(1);
}

const { target, message, branch } = values;
const attempts = Number(values.attempts);
if (!target || !message) fail("--target and --message are required");
if (values.remove === Boolean(values.source))
  fail("pass exactly one of --source and --remove");
if (values.remove && target === ".")
  fail("--remove needs a subdirectory target");
if (path.isAbsolute(target) || target.split(/[\\/]/).includes(".."))
  fail("--target must stay inside the branch");
if (!Number.isInteger(attempts) || attempts < 1)
  fail("--attempts must be a positive integer");

const source = values.source && path.resolve(values.source);
if (source && !existsSync(source)) fail(`${values.source} does not exist`);

let remote = process.env.GH_PAGES_REMOTE;
if (!remote) {
  const {
    GITHUB_TOKEN,
    GITHUB_REPOSITORY,
    GITHUB_SERVER_URL = "https://github.com",
  } = process.env;
  if (!GITHUB_TOKEN || !GITHUB_REPOSITORY)
    fail("set GH_PAGES_REMOTE, or GITHUB_TOKEN and GITHUB_REPOSITORY");
  const url = new URL(`${GITHUB_SERVER_URL}/${GITHUB_REPOSITORY}.git`);
  url.username = "x-access-token";
  url.password = GITHUB_TOKEN;
  remote = url.href;
}

const work = mkdtempSync(path.join(tmpdir(), "gh-pages-"));

function git(args, { check = true } = {}) {
  const result = spawnSync("git", args, { cwd: work, encoding: "utf8" });
  if (result.error) throw result.error;
  if (check && result.status !== 0) {
    throw new Error(`git ${args[0]} failed: ${result.stderr.trim()}`);
  }
  return result;
}

function applyChange() {
  if (target === ".") {
    cpSync(source, work, { recursive: true, force: true });
    return;
  }
  const destination = path.join(work, target);
  rmSync(destination, { recursive: true, force: true });
  if (source) cpSync(source, destination, { recursive: true });
}

try {
  git(["init", "--quiet"]);
  git(["config", "user.name", "github-actions[bot]"]);
  git([
    "config",
    "user.email",
    "41898282+github-actions[bot]@users.noreply.github.com",
  ]);
  git(["remote", "add", "origin", remote]);

  for (let attempt = 1; ; attempt++) {
    if (
      git(["fetch", "--quiet", "--depth", "1", "origin", branch], {
        check: false,
      }).status === 0
    ) {
      git(["checkout", "--quiet", "--force", "-B", branch, "FETCH_HEAD"]);
      git(["clean", "-qfdx"]);
    } else if (
      attempt === 1 &&
      git(["ls-remote", "--exit-code", "origin", branch], { check: false })
        .status === 2
    ) {
      git(["checkout", "--quiet", "--orphan", branch]);
    } else {
      throw new Error(`could not fetch ${branch}`);
    }

    applyChange();
    git(["add", "--all"]);
    if (git(["diff", "--cached", "--quiet"], { check: false }).status === 0) {
      console.log(`Nothing to publish to ${branch}.`);
      break;
    }
    git(["commit", "--quiet", "-m", message]);

    const push = git(
      ["push", "--quiet", "origin", `HEAD:refs/heads/${branch}`],
      { check: false },
    );
    if (push.status === 0) {
      console.log(`Published to ${branch} on attempt ${attempt}.`);
      break;
    }
    // Retry only when another push won the race; fail fast on errors such as a read-only token.
    const raced =
      /\[rejected\]|fetch first|non-fast-forward|cannot lock ref|failed to update ref/i.test(
        push.stderr,
      );
    if (!raced || attempt >= attempts)
      throw new Error(
        `push failed on attempt ${attempt}: ${push.stderr.trim()}`,
      );
    const delay = 1000 * attempt + Math.floor(Math.random() * 2000);
    console.log(
      `Push to ${branch} was rejected (attempt ${attempt}); retrying on the new tip in ${delay} ms.`,
    );
    await new Promise((resolve) => setTimeout(resolve, delay));
  }
} catch (error) {
  console.error(`publish-gh-pages: ${error.message}`);
  process.exitCode = 1;
} finally {
  rmSync(work, { recursive: true, force: true });
}
