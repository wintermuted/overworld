import { strict as assert } from "node:assert";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join, resolve } from "node:path";
import { test } from "node:test";

// The Cloudflare deploy and previews follow corpo's hosting runbook (ADR 0007): only the default
// branch can read the `cloudflare` environment, and the jobs that use it run only Wrangler on the
// site CI built, never the repository's scripts or a pull request's code.
const root = resolve(import.meta.dirname, "..");
const directory = join(root, ".github", "workflows");
const read = (path) => readFileSync(path, "utf8").replaceAll("\r\n", "\n");
const workflow = (name) => read(join(directory, name));
const ci = workflow("ci.yml");
const preview = workflow("cloudflare-preview.yml");
const cleanup = workflow("cloudflare-preview-cleanup.yml");
const wrangler = read(join(root, "wrangler.jsonc"));

/** Returns a job's YAML, from its key to the next job's. */
const job = (text, name) => {
  const start = text.indexOf(`\n  ${name}:\n`);
  assert.ok(start >= 0, `the workflow has a ${name} job`);
  const next = text.slice(start + 1).search(/\n  [\w-]+:\n/);
  return next < 0 ? text.slice(start) : text.slice(start, start + 1 + next);
};

/** Returns the names of a workflow's jobs. */
const jobs = (text) =>
  [...text.slice(text.indexOf("\njobs:\n")).matchAll(/\n {2}([\w-]+):\n/g)].map(
    (match) => match[1],
  );

const ONLY_WRANGLER_FILES =
  "          sparse-checkout: |\n" +
  "            wrangler.jsonc\n" +
  "            package-lock.json\n" +
  "            .nvmrc\n" +
  "          sparse-checkout-cone-mode: false\n" +
  "          persist-credentials: false\n";

const DOWNLOAD_SITE =
  /\n +name: site\n +path: build # assets\.directory in wrangler\.jsonc\.\n/;

/** Asserts that a job runs Wrangler on the site and nothing from the repository or the PR. */
const assertOnlyWrangler = (text) => {
  assert.ok(
    text.includes(ONLY_WRANGLER_FILES),
    "checks out only Wrangler's files",
  );
  assert.doesNotMatch(text, /\n +ref:/, "checks out the default branch");
  assert.doesNotMatch(text, /npm (ci|install|run)|npx nx|node scripts\//);
  assert.match(text, /npx --yes "wrangler@\$version" /);
};

test("wrangler.jsonc serves the folder the jobs download the site into, at go-by-transit.jnyeholt.io", () => {
  assert.match(wrangler, /"directory": "\.\/build",/);
  assert.match(
    wrangler,
    /"pattern": "go-by-transit\.jnyeholt\.io", "custom_domain": true/,
  );
  // overworld.jnyeholt.io only redirects, by the zone's Redirect Rule. Each deploy replaces the
  // Worker's custom domains with this list, so dropping it would detach it and delete its DNS
  // record, and the rule would stop applying.
  assert.match(
    wrangler,
    /"pattern": "overworld\.jnyeholt\.io", "custom_domain": true/,
  );
  assert.equal(
    [...wrangler.matchAll(/"custom_domain": true/g)].length,
    2,
    "no other custom domains",
  );
  assert.doesNotMatch(wrangler, /"(main|build)":/);
});

test("CI deploys to Cloudflare only on pushes to master, once checks and the site passed", () => {
  const deploy = job(ci, "cloudflare");
  assert.match(deploy, /\n {4}needs: \[checks, site\]\n/);
  assert.ok(
    deploy.includes(
      "needs.checks.result == 'success' && needs.site.result == 'success' && " +
        "github.event_name == 'push' && github.ref == 'refs/heads/master'",
    ),
  );
  assert.match(
    deploy,
    /\n {4}environment:\n {6}name: cloudflare\n {6}url: https:\/\/go-by-transit\.jnyeholt\.io\/\n/,
  );
  // Each push's deploy waits its turn; without queue: max, a newer push cancels the one waiting.
  assert.match(
    deploy,
    /\n {6}group: cloudflare\n {6}cancel-in-progress: false\n {6}queue: max\n/,
  );
  assert.match(deploy, /gh api "repos\/\$REPO\/commits\/master"/);
  assert.match(deploy, DOWNLOAD_SITE);
  assert.match(deploy, /npx --yes "wrangler@\$version" deploy\n/);
  assertOnlyWrangler(deploy);
});

test("the health check reads only the public site and retries connection errors, and CI requires both Cloudflare jobs", () => {
  const health = job(ci, "cloudflare-health");
  assert.match(health, /\n {4}permissions: \{\}\n/);
  assert.doesNotMatch(health, /environment|secrets\./);
  assert.match(health, /needs\.cloudflare\.outputs\.deployed == 'true'/);
  // Actions runs `bash -e`, so a curl connection error would end the job instead of retrying.
  const curls = health.split("\n").filter((line) => line.includes("curl "));
  assert.ok(curls.length > 0, "the health check uses curl");
  for (const line of curls)
    assert.ok(
      line.includes(' || true)"'),
      `keeps retrying after: ${line.trim()}`,
    );
  assert.match(health, /grep -qF -- "\$2" response/);
  assert.match(health, /\n {4}name: Check go-by-transit\.jnyeholt\.io\n/);
  assert.ok(health.includes('url="https://go-by-transit.jnyeholt.io/$1"'));
  assert.ok(
    health.includes(
      `check "" 'property="og:url" content="https://go-by-transit.jnyeholt.io/"'`,
    ),
  );
  const gate = job(ci, "ci");
  for (const name of jobs(ci).filter((name) => name !== "ci"))
    assert.match(gate, new RegExp(`\\n {6}- ${name}\\n`), `CI needs ${name}`);
});

test("CI tests robots.txt and the sitemap, checks them in the build, and finds them after a deploy", () => {
  const build = job(ci, "pages-build");
  assert.match(build, /\n +run: npm run test:search\n/);
  for (const file of ["build/robots.txt", "build/sitemap.xml"])
    assert.ok(build.includes(`fs.readFileSync('${file}'`), file);
  // The single-page fallback answers a missing file with the app page and a 200, so each check
  // looks for text that only the real file has.
  const health = job(ci, "cloudflare-health");
  for (const check of [
    `check robots.txt 'Sitemap: https://go-by-transit.jnyeholt.io/sitemap.xml'`,
    `check sitemap.xml '<loc>https://go-by-transit.jnyeholt.io/</loc>'`,
  ])
    assert.ok(health.includes(check), check);
});

test("nothing deploys to GitHub Pages, and pull requests get no Pages preview", () => {
  assert.ok(!jobs(ci).includes("deploy"), "CI has no Pages deploy");
  assert.doesNotMatch(ci, /inputs\.pages|gh-pages/);
  for (const file of ["deploy-pr-preview.yml", "cleanup-pr-preview.yml"])
    assert.equal(existsSync(join(directory, file)), false, file);
});

test("the site artifact keeps hidden files, so a future .assetsignore reaches the Worker", () => {
  const site = job(ci, "site");
  assert.match(
    site,
    /\n +name: site\n +path: build\/\n +include-hidden-files: true\n/,
  );
  assert.doesNotMatch(site, /previews\//);
});

test("previews publish the site from CI's run on a PR that's still open and at that commit", () => {
  assert.match(ci, /^name: CI\n/);
  assert.match(
    preview,
    /\non:\n {2}workflow_run:\n {4}workflows: \[CI\]\n {4}types: \[completed\]\n/,
  );
  const publish = job(preview, "preview");
  assert.match(publish, /github\.event\.workflow_run\.event == 'pull_request'/);
  assert.match(
    publish,
    /github\.event\.workflow_run\.head_repository\.full_name == github\.repository/,
  );
  assert.match(publish, /if \[ "\$state" != "OPEN" \]/);
  assert.match(publish, /elif \[ "\$head" != "\$HEAD_SHA" \]/);
  assert.match(publish, DOWNLOAD_SITE);
  assert.match(publish, /run-id: \$\{\{ github\.event\.workflow_run\.id \}\}/);
  assertOnlyWrangler(publish);
});

test("a PR's previews and its cleanup run one at a time, in order", () => {
  const group = (number) =>
    "    concurrency:\n" +
    `      group: cloudflare-preview-\${{ ${number} }}\n` +
    "      cancel-in-progress: false\n" +
    "      queue: max\n";
  assert.ok(
    job(preview, "preview").includes(
      group("github.event.workflow_run.pull_requests[0].number"),
    ),
  );
  const remove = job(cleanup, "cleanup");
  assert.ok(remove.includes(group("github.event.pull_request.number")));
  assert.match(
    cleanup,
    /\non:\n {2}pull_request_target:\n {4}types: \[closed\]\n/,
  );
  assert.match(
    remove,
    /"wrangler@\$version" preview delete --name "pr-\$PR_NUMBER"/,
  );
  assertOnlyWrangler(remove);
});

test("only the Cloudflare deploy and preview jobs use the cloudflare environment, never on pull_request", () => {
  const users = [];
  for (const file of readdirSync(directory)) {
    const text = workflow(file);
    for (const name of jobs(text)) {
      const body = job(text, name);
      if (
        !/\n {4}environment:(?: cloudflare\n|\n {6}name: cloudflare\n)/.test(
          body,
        )
      )
        continue;
      users.push(`${file}:${name}`);
      const on = text.slice(text.indexOf("\non:\n"), text.indexOf("\njobs:\n"));
      if (/\n {2}pull_request:/.test(on))
        assert.match(
          body,
          /github\.event_name == 'push'/,
          `${file}:${name} skips pull requests`,
        );
    }
  }
  assert.deepEqual(users.sort(), [
    "ci.yml:cloudflare",
    "cloudflare-preview-cleanup.yml:cleanup",
    "cloudflare-preview.yml:preview",
  ]);
});
