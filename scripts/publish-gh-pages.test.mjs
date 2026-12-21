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
    results.map(({ stdout }) => stdout.trim().split("\n").at(-1)).join("; "),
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

test("rejects targets outside the branch", async (t) => {
  const { remote } = fixture(t);
  await assert.rejects(
    publish(remote, "--remove", "--target", "../x", "--message", "m"),
    /must stay inside the branch/,
  );
});
