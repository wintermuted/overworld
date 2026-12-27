// Publishes files to the gh-pages branch and retries when another workflow pushed first.
//
// PR previews, preview cleanup and the production deploy all push to gh-pages. A concurrency
// group shared by all of them would serialise them, but GitHub keeps only one pending run per
// group and cancels the rest, so concurrent PRs would still miss their preview. Instead, each
// push that is rejected fetches the new gh-pages tip, applies the same change again and retries.
// The change is idempotent and each caller writes its own paths, so the retries never conflict.
// A PR's own preview and cleanup do share a per-PR group, so its cleanup runs last (#1210).
//
// Usage:
//   node scripts/publish-gh-pages.mjs --source build --target pr-12 --message "..."
//   node scripts/publish-gh-pages.mjs --remove --target pr-12 --prune-closed-previews --message "..."
//   node scripts/publish-gh-pages.mjs --source build --target . --prune-closed-previews --message "..."
//
// A subdirectory target is replaced. The root target (".") replaces the site and keeps only the
// PR previews, the `pr-<number>` directories, so files an earlier build left behind don't stay
// published. --prune-closed-previews also removes each preview whose pull request GitHub says is
// closed, so a preview whose cleanup didn't run goes at the next cleanup or deploy; a preview
// whose state can't be read is kept. The remote is GH_PAGES_REMOTE, or the current GitHub
// repository authenticated with GITHUB_TOKEN. Pull requests are read from GITHUB_API_URL's
// GITHUB_REPOSITORY.

import { spawnSync } from "node:child_process";
import {
  cpSync,
  existsSync,
  lstatSync,
  mkdtempSync,
  readdirSync,
  rmSync,
} from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { parseArgs } from "node:util";

const { values } = parseArgs({
  options: {
    source: { type: "string" },
    target: { type: "string" },
    remove: { type: "boolean", default: false },
    "prune-closed-previews": { type: "boolean", default: false },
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
const prune = values["prune-closed-previews"];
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
if (prune && !process.env.GITHUB_REPOSITORY)
  fail("--prune-closed-previews needs GITHUB_REPOSITORY");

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

/** A PR preview's directory name, which holds the pull request's number. */
const PREVIEW = /^pr-(\d+)$/;
/** GitHub's limit for a published Pages site, 1 GB. */
const PAGES_LIMIT = 1024 ** 3;

const work = mkdtempSync(path.join(tmpdir(), "gh-pages-"));

function git(args, { check = true } = {}) {
  const result = spawnSync("git", args, { cwd: work, encoding: "utf8" });
  if (result.error) throw result.error;
  if (check && result.status !== 0) {
    throw new Error(`git ${args[0]} failed: ${result.stderr.trim()}`);
  }
  return result;
}

/** Returns the names of the PR preview directories at the branch's root. */
function previews() {
  return readdirSync(work).filter(
    (name) =>
      PREVIEW.test(name) && lstatSync(path.join(work, name)).isDirectory(),
  );
}

const states = new Map();

/**
 * Returns a pull request's state, `"open"` or `"closed"`, from GitHub. Returns `undefined`
 * when GitHub doesn't answer, so the caller keeps the preview. Asks once per number.
 */
async function pullState(number) {
  if (!states.has(number)) {
    const {
      GITHUB_API_URL = "https://api.github.com",
      GITHUB_REPOSITORY,
      GITHUB_TOKEN,
    } = process.env;
    let state;
    try {
      const response = await fetch(
        `${GITHUB_API_URL}/repos/${GITHUB_REPOSITORY}/pulls/${number}`,
        {
          headers: {
            accept: "application/vnd.github+json",
            ...(GITHUB_TOKEN && { authorization: `Bearer ${GITHUB_TOKEN}` }),
          },
        },
      );
      if (response.ok) ({ state } = await response.json());
      else
        console.log(
          `Keeping pr-${number}: GitHub answered ${response.status}.`,
        );
    } catch (error) {
      console.log(`Keeping pr-${number}: ${error.message}`);
    }
    states.set(number, state);
  }
  return states.get(number);
}

async function applyChange() {
  if (target === ".") {
    const keep = new Set([".git", ...previews()]);
    for (const name of readdirSync(work)) {
      if (!keep.has(name))
        rmSync(path.join(work, name), { recursive: true, force: true });
    }
    cpSync(source, work, { recursive: true, force: true });
  } else {
    const destination = path.join(work, target);
    rmSync(destination, { recursive: true, force: true });
    if (source) cpSync(source, destination, { recursive: true });
  }
  if (!prune) return;
  for (const name of previews()) {
    if ((await pullState(Number(PREVIEW.exec(name)[1]))) === "closed") {
      rmSync(path.join(work, name), { recursive: true, force: true });
      console.log(`Removed ${name}: its pull request is closed.`);
    }
  }
}

/** Returns the size in bytes of the files in `directory`, leaving out `.git`. */
function size(directory) {
  let total = 0;
  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    const file = path.join(directory, entry.name);
    if (entry.isDirectory() && entry.name !== ".git") total += size(file);
    else if (entry.isFile()) total += lstatSync(file).size;
  }
  return total;
}

/** Logs the published site's size, and warns in the job when it's over GitHub's limit. */
function reportSize() {
  const bytes = size(work);
  const megabytes = (bytes / 1024 ** 2).toFixed(1);
  console.log(
    `${branch} is ${megabytes} MB, with ${previews().length} PR previews.`,
  );
  if (bytes > PAGES_LIMIT)
    console.log(
      `::warning::${branch} is ${megabytes} MB, over GitHub Pages' 1 GB limit for a published site.`,
    );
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

    await applyChange();
    git(["add", "--all"]);
    if (git(["diff", "--cached", "--quiet"], { check: false }).status === 0) {
      console.log(`Nothing to publish to ${branch}.`);
      reportSize();
      break;
    }
    git(["commit", "--quiet", "-m", message]);

    const push = git(
      ["push", "--quiet", "origin", `HEAD:refs/heads/${branch}`],
      { check: false },
    );
    if (push.status === 0) {
      console.log(`Published to ${branch} on attempt ${attempt}.`);
      reportSize();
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
