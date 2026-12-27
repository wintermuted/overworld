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
 * Starts a stand-in for GitHub's pull request API that answers with each number's state in
 * `states`, and with 502 Bad Gateway for any other number.
 */
async function pullRequestApi(t, states) {
  const requests = [];
  const server = createServer((request, response) => {
    requests.push(request);
    const number = /^\/repos\/owner\/repo\/pulls\/(\d+)$/.exec(
      request.url,
    )?.[1];
    const state = number && states[number];
    response.writeHead(state ? 200 : 502, {
      "content-type": "application/json",
    });
    response.end(
      JSON.stringify(state ? { number: Number(number), state } : {}),
    );
  });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  t.after(() => server.close());
  return { url: `http://127.0.0.1:${server.address().port}`, requests };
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

test("pruning removes the previews of closed pull requests and keeps the rest", async (t) => {
  const { root, remote } = fixture(t);
  for (const number of [11, 12, 13, 14])
    await publish(
      remote,
      "--source",
      build(root, `build-${number}`, { "index.html": `preview ${number}` }),
      "--target",
      `pr-${number}`,
      "--message",
      `preview ${number}`,
    );
  // pr-1 and pr-12 belong to closed pull requests, pr-11 to an open one, and
  // GitHub doesn't answer for pr-13.
  const api = await pullRequestApi(t, {
    1: "closed",
    11: "open",
    12: "closed",
    14: "closed",
  });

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
  assert.match(stdout, /Keeping pr-13: GitHub answered 502\./);
  assert.deepEqual(
    [...new Set(api.requests.map(({ headers }) => headers.authorization))],
    ["Bearer test-token"],
  );
  assert.equal(
    git(pages, "log", "-1", "--format=%s"),
    "Clean up preview for PR #14",
  );
});

test("rejects targets outside the branch", async (t) => {
  const { remote } = fixture(t);
  await assert.rejects(
    publish(remote, "--remove", "--target", "../x", "--message", "m"),
    /must stay inside the branch/,
  );
});
