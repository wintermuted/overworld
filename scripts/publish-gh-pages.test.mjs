import { test } from "node:test";
import assert from "node:assert/strict";
import { execFile, execFileSync } from "node:child_process";
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { createServer } from "node:http";
import os from "node:os";
import path from "node:path";
import { promisify } from "node:util";

const script = path.resolve(import.meta.dirname, "publish-gh-pages.mjs");
const run = promisify(execFile);

function git(cwd, ...args) {
  return execFileSync("git", args, { cwd, encoding: "utf8" }).trim();
}

function fixture(t) {
  const root = mkdtempSync(path.join(os.tmpdir(), "publish-gh-pages-test-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const remote = path.join(root, "remote.git");
  git(root, "init", "--quiet", "--bare", remote);
  const seed = path.join(root, "seed");
  mkdirSync(seed);
  git(seed, "init", "--quiet", "-b", "gh-pages");
  writeFileSync(path.join(seed, "index.html"), "production");
  mkdirSync(path.join(seed, "pr-1"));
  writeFileSync(path.join(seed, "pr-1", "index.html"), "old preview");
  writeFileSync(path.join(seed, "pr-1", "stale.js"), "stale");
  git(seed, "add", "--all");
  git(
    seed,
    "-c",
    "user.name=test",
    "-c",
    "user.email=test@example.com",
    "commit",
    "--quiet",
    "-m",
    "seed",
  );
  git(seed, "push", "--quiet", remote, "gh-pages");
  return { root, remote };
}

function build(root, name, files) {
  const directory = path.join(root, name);
  for (const [file, content] of Object.entries(files)) {
    mkdirSync(path.dirname(path.join(directory, file)), { recursive: true });
    writeFileSync(path.join(directory, file), content);
  }
  return directory;
}

function publish(remote, ...args) {
  return run(process.execPath, [script, ...args], {
    env: { ...process.env, GH_PAGES_REMOTE: remote },
  });
}

/**
 * Starts a stand-in for GitHub's list of open pull requests. `pages` holds each page's open
 * pull request numbers, or `null` for a page GitHub fails with 502 Bad Gateway; each page but the
 * last links to the next. Like GitHub for a pull request hidden from the token, it answers
 * 404 Not Found when asked for a single pull request.
 */
async function openPullsApi(t, pages) {
  const requests = [];
  let origin;
  const server = createServer((request, response) => {
    requests.push(request);
    const url = new URL(request.url, origin);
    const page = Number(url.searchParams.get("page") ?? 1);
    const pulls = pages[page - 1];
    if (
      url.pathname !== "/repos/owner/repo/pulls" ||
      url.searchParams.get("state") !== "open" ||
      pulls === undefined
    ) {
      response.writeHead(404, { "content-type": "application/json" });
      response.end(JSON.stringify({ message: "Not Found" }));
      return;
    }
    if (pulls === null) {
      response.writeHead(502, { "content-type": "application/json" });
      response.end("{}");
      return;
    }
    const next = new URL(url);
    next.searchParams.set("page", String(page + 1));
    response.writeHead(200, {
      "content-type": "application/json",
      ...(page < pages.length && { link: `<${next.href}>; rel="next"` }),
    });
    response.end(
      JSON.stringify(pulls.map((number) => ({ number, state: "open" }))),
    );
  });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  t.after(() => server.close());
  origin = `http://127.0.0.1:${server.address().port}`;
  return { url: origin, requests };
}

/** Publishes with --prune-closed-previews, reading pull requests from `api`. */
function publishPruning(remote, api, ...args) {
  return run(process.execPath, [script, ...args, "--prune-closed-previews"], {
    env: {
      ...process.env,
      GH_PAGES_REMOTE: remote,
      GITHUB_API_URL: api.url,
      GITHUB_REPOSITORY: "owner/repo",
      GITHUB_TOKEN: "test-token",
    },
  });
}

function checkout(root, remote) {
  const directory = mkdtempSync(path.join(root, "checkout-"));
  git(root, "clone", "--quiet", "--branch", "gh-pages", remote, directory);
  return directory;
}

test("five previews published at once all land on gh-pages", async (t) => {
  const { root, remote } = fixture(t);
  const numbers = [11, 12, 13, 14, 15];
  const results = await Promise.all(
    numbers.map((number) =>
      publish(
        remote,
        "--source",
        build(root, `build-${number}`, { "index.html": `preview ${number}` }),
        "--target",
        `pr-${number}`,
        "--message",
        `Deploy preview for PR #${number}`,
      ),
    ),
  );
  t.diagnostic(
    results.map(({ stdout }) => stdout.match(/^Published.*$/m)?.[0]).join("; "),
  );

  const pages = checkout(root, remote);
  for (const number of numbers) {
    assert.equal(
      readFileSync(path.join(pages, `pr-${number}`, "index.html"), "utf8"),
      `preview ${number}`,
    );
  }
  assert.equal(
    readFileSync(path.join(pages, "index.html"), "utf8"),
    "production",
  );
});

test("replaces a preview directory, removes it on cleanup, and keeps previews on a root deploy", async (t) => {
  const { root, remote } = fixture(t);
  await publish(
    remote,
    "--source",
    build(root, "preview", { "index.html": "new preview" }),
    "--target",
    "pr-1",
    "--message",
    "preview",
  );
  let pages = checkout(root, remote);
  assert.equal(
    readFileSync(path.join(pages, "pr-1", "index.html"), "utf8"),
    "new preview",
  );
  assert.equal(existsSync(path.join(pages, "pr-1", "stale.js")), false);

  await publish(
    remote,
    "--source",
    build(root, "production", {
      "index.html": "release",
      "coverage/index.html": "coverage",
    }),
    "--target",
    ".",
    "--message",
    "deploy",
  );
  pages = checkout(root, remote);
  assert.equal(readFileSync(path.join(pages, "index.html"), "utf8"), "release");
  assert.equal(
    readFileSync(path.join(pages, "coverage", "index.html"), "utf8"),
    "coverage",
  );
  assert.equal(
    readFileSync(path.join(pages, "pr-1", "index.html"), "utf8"),
    "new preview",
  );

  await publish(remote, "--remove", "--target", "pr-1", "--message", "cleanup");
  pages = checkout(root, remote);
  assert.equal(existsSync(path.join(pages, "pr-1")), false);
  assert.equal(readFileSync(path.join(pages, "index.html"), "utf8"), "release");

  const { stdout } = await publish(
    remote,
    "--remove",
    "--target",
    "pr-1",
    "--message",
    "cleanup again",
  );
  assert.match(stdout, /Nothing to publish/);
});

test("a root deploy removes what the previous build left behind and keeps the previews", async (t) => {
  const { root, remote } = fixture(t);
  await publish(
    remote,
    "--source",
    build(root, "old-build", {
      "index.html": "old release",
      "static/js/main.1.js": "old bundle",
      "assets/index-1.js": "old bundle",
    }),
    "--target",
    ".",
    "--message",
    "old deploy",
  );
  const { stdout } = await publish(
    remote,
    "--source",
    build(root, "new-build", {
      "index.html": "new release",
      "assets/index-2.js": "new bundle",
    }),
    "--target",
    ".",
    "--message",
    "new deploy",
  );

  const pages = checkout(root, remote);
  assert.equal(
    readFileSync(path.join(pages, "index.html"), "utf8"),
    "new release",
  );
  assert.equal(existsSync(path.join(pages, "assets", "index-2.js")), true);
  assert.equal(existsSync(path.join(pages, "assets", "index-1.js")), false);
  assert.equal(existsSync(path.join(pages, "static")), false);
  assert.equal(
    readFileSync(path.join(pages, "pr-1", "index.html"), "utf8"),
    "old preview",
  );
  assert.match(stdout, /gh-pages is [\d.]+ MB, with 1 PR previews\./);
});

/** Publishes previews of pull requests `numbers` to `remote`, one after another. */
async function publishPreviews(root, remote, numbers) {
  for (const number of numbers)
    await publish(
      remote,
      "--source",
      build(root, `build-${number}`, { "index.html": `preview ${number}` }),
      "--target",
      `pr-${number}`,
      "--message",
      `preview ${number}`,
    );
}

test("pruning keeps only the previews of open pull requests", async (t) => {
  const { root, remote } = fixture(t);
  await publishPreviews(root, remote, [11, 12, 13, 14]);
  // pr-11 and pr-13 are open, on two pages of the list. pr-1 and pr-12 aren't
  // in it, and GitHub would answer 404 for them, as it does for a closed
  // pull request hidden from the token.
  const api = await openPullsApi(t, [[11, 20], [13]]);

  const { stdout } = await publishPruning(
    remote,
    api,
    "--remove",
    "--target",
    "pr-14",
    "--message",
    "Clean up preview for PR #14",
  );

  const pages = checkout(root, remote);
  for (const number of [1, 12, 14])
    assert.equal(existsSync(path.join(pages, `pr-${number}`)), false);
  for (const number of [11, 13])
    assert.equal(
      readFileSync(path.join(pages, `pr-${number}`, "index.html"), "utf8"),
      `preview ${number}`,
    );
  assert.equal(
    readFileSync(path.join(pages, "index.html"), "utf8"),
    "production",
  );
  assert.match(stdout, /Removed pr-12: pull request #12 isn't open\./);
  assert.deepEqual(
    api.requests.map(({ url }) =>
      new URL(url, api.url).searchParams.get("page"),
    ),
    [null, "2"],
  );
  assert.deepEqual(
    [...new Set(api.requests.map(({ headers }) => headers.authorization))],
    ["Bearer test-token"],
  );
  assert.equal(
    git(pages, "log", "-1", "--format=%s"),
    "Clean up preview for PR #14",
  );
});

test("pruning keeps every preview when the open pull requests can't be read to the end", async (t) => {
  const { root, remote } = fixture(t);
  await publishPreviews(root, remote, [11, 12, 13]);
  // The first page lists only pr-11; the second fails.
  const api = await openPullsApi(t, [[11], null]);

  const { stdout } = await publishPruning(
    remote,
    api,
    "--remove",
    "--target",
    "pr-13",
    "--message",
    "Clean up preview for PR #13",
  );

  const pages = checkout(root, remote);
  assert.equal(existsSync(path.join(pages, "pr-13")), false);
  for (const number of [1, 11, 12])
    assert.equal(existsSync(path.join(pages, `pr-${number}`)), true);
  assert.match(
    stdout,
    /Keeping every preview: GitHub answered 502 for the open pull requests\./,
  );
});

test("rejects targets outside the branch", async (t) => {
  const { remote } = fixture(t);
  await assert.rejects(
    publish(remote, "--remove", "--target", "../x", "--message", "m"),
    /must stay inside the branch/,
  );
});
