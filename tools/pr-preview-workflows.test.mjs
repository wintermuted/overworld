import { strict as assert } from "node:assert";
import { readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { test } from "node:test";

const directory = resolve(import.meta.dirname, "..", ".github", "workflows");
const workflow = (name) =>
  readFileSync(join(directory, name), "utf8").replaceAll("\r\n", "\n");
const preview = workflow("deploy-pr-preview.yml");
const cleanup = workflow("cleanup-pr-preview.yml");
const ci = workflow("ci.yml");

/** Returns a job's YAML, from its key to the next job's. */
const job = (text, name) => {
  const start = text.indexOf(`\n  ${name}:\n`);
  assert.ok(start >= 0, `the workflow has a ${name} job`);
  const next = text.slice(start + 1).search(/\n  [\w-]+:\n/);
  return next < 0 ? text.slice(start) : text.slice(start, start + 1 + next);
};

const PER_PR_GROUP =
  "    concurrency:\n" +
  "      group: pages-pr-${{ github.event.pull_request.number }}\n" +
  "      cancel-in-progress: false\n";

test("a PR's preview and cleanup share a per-PR group, so the cleanup runs after a running preview", () => {
  assert.ok(job(preview, "deploy-preview").includes(PER_PR_GROUP));
  assert.ok(job(cleanup, "cleanup").includes(PER_PR_GROUP));
  // A workflow-wide group would hold previews of different PRs back.
  for (const text of [preview, cleanup])
    assert.doesNotMatch(text.slice(0, text.indexOf("\njobs:")), /concurrency/);
});

test("the cleanup uses an event GitHub allows in public repositories, and not the PR's code", () => {
  assert.match(cleanup, /\non:\n {2}pull_request:\n {4}types: \[closed\]\n/);
  assert.doesNotMatch(cleanup, /\n {2}pull_request_target:/);
  assert.doesNotMatch(cleanup, /github\.event\.pull_request\.head/);
  assert.match(
    cleanup,
    /ref: \$\{\{ github\.event\.repository\.default_branch \}\}/,
  );
});

test("the cleanup and the production deploy remove closed PRs' previews", () => {
  assert.match(job(cleanup, "cleanup"), /--prune-closed-previews/);
  const deploy = job(ci, "deploy");
  assert.match(deploy, /--target \.\n\s+--prune-closed-previews/);
  assert.match(deploy, /pull-requests: read/);
});
