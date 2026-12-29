import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtemp, readFile, readdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { describe, it } from "node:test";
import vm from "node:vm";
import {
  LINK_PREVIEW_IMAGE,
  countSegments,
  hosting,
  readBasePath,
  readMovedNotice,
  readSiteUrl,
  render404,
  renderSiteUrl,
} from "./hosting.mjs";

const repo = path.resolve(import.meta.dirname, "..");
const read = (...segments) => readFile(path.join(repo, ...segments), "utf8");

/** Runs Vite's config with deploy settings, restoring the environment afterwards. */
async function viteConfig(settings) {
  const saved = {
    PUBLIC_URL: process.env.PUBLIC_URL,
    SITE_URL: process.env.SITE_URL,
    MOVED_TO: process.env.MOVED_TO,
    MOVED_UNTIL: process.env.MOVED_UNTIL,
  };
  for (const key of Object.keys(saved)) delete process.env[key];
  Object.assign(process.env, settings);
  try {
    const { default: config } = await import("../vite.config.mts");
    return config({ mode: "production", command: "build" });
  } finally {
    for (const [key, value] of Object.entries(saved)) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  }
}

/** Returns the content of each link-preview tag the build fills in, by property or name. */
function siteTags(html) {
  return Object.fromEntries(
    ["og:url", "og:image", "twitter:image"].map((key) => [
      key,
      html.match(
        new RegExp(`<meta (?:property|name)="${key}" content="([^"]*)"`),
      )?.[1],
    ]),
  );
}

/** Returns where 404.html sends a browser that asked for a URL. */
function redirect(html, url) {
  const open = html.toLowerCase().indexOf("<script");
  const start = html.indexOf(">", open) + 1;
  const end = html.toLowerCase().indexOf("</script", start);
  assert(open >= 0 && start > 0 && end > start, "404.html has no script");
  const script = html.slice(start, end);
  const { protocol, hostname, port, pathname, search, hash } = new URL(url);
  let target;
  const location = {
    protocol,
    hostname,
    port,
    pathname,
    search,
    hash,
    replace: (to) => (target = to),
  };
  vm.runInNewContext(script, { window: { location } });
  return target;
}

describe("SITE_URL", () => {
  it("is optional", () => {
    assert.equal(readSiteUrl(undefined), undefined);
    assert.equal(readSiteUrl(""), undefined);
  });

  it("is an https address at a domain root or under a path, ending in a slash", () => {
    assert.equal(readSiteUrl("https://example.org"), "https://example.org/");
    assert.equal(
      readSiteUrl("https://example.org/apps/transit"),
      "https://example.org/apps/transit/",
    );
    assert.equal(
      readSiteUrl("https://example.org/apps/transit/"),
      "https://example.org/apps/transit/",
    );
  });

  for (const value of [
    "example.org",
    "/overworld/",
    "http://example.org/",
    "https://user:secret@example.org/",
    "https://example.org/?preview=1",
    "https://example.org/#top",
  ]) {
    it(`refuses ${value}`, () =>
      assert.throws(() => readSiteUrl(value), /SITE_URL/));
  }
});

describe("the base path", () => {
  it("is the domain root without deploy settings", () => {
    assert.equal(readBasePath({}), "");
  });

  it("is SITE_URL's path", () => {
    assert.equal(readBasePath({ SITE_URL: "https://example.org/" }), "");
    assert.equal(
      readBasePath({ SITE_URL: "https://example.org/apps/transit/" }),
      "/apps/transit",
    );
  });

  it("is PUBLIC_URL when it's set, as for a PR preview", () => {
    assert.equal(
      readBasePath({
        PUBLIC_URL: "/apps/transit/pr-12/",
        SITE_URL: "https://example.org/apps/transit/",
      }),
      "/apps/transit/pr-12",
    );
    assert.equal(readBasePath({ PUBLIC_URL: "/" }), "");
  });

  for (const value of [
    "apps",
    "https://example.org/apps",
    "//example.org/apps",
    "/apps?x=1",
  ]) {
    it(`refuses PUBLIC_URL ${value}`, () =>
      assert.throws(() => readBasePath({ PUBLIC_URL: value }), /PUBLIC_URL/));
  }
});

describe("Vite's config", () => {
  it("builds for a domain root without deploy settings", async () => {
    const config = await viteConfig({});
    assert.equal(config.base, "/");
    assert.equal(config.define["process.env.PUBLIC_URL"], '""');
  });

  it("builds at a domain root from SITE_URL", async () => {
    const config = await viteConfig({ SITE_URL: "https://example.org/" });
    assert.equal(config.base, "/");
  });

  it("builds under SITE_URL's path", async () => {
    const config = await viteConfig({
      SITE_URL: "https://example.org/apps/transit/",
    });
    assert.equal(config.base, "/apps/transit/");
    assert.equal(config.define["process.env.PUBLIC_URL"], '"/apps/transit"');
  });

  it("builds a PR preview under PUBLIC_URL", async () => {
    const config = await viteConfig({
      SITE_URL: "https://example.org/apps/transit/",
      PUBLIC_URL: "/apps/transit/pr-12",
    });
    assert.equal(config.base, "/apps/transit/pr-12/");
  });

  it("fails on a mistyped setting", async () => {
    await assert.rejects(viteConfig({ SITE_URL: "example.org" }), /SITE_URL/);
  });

  it("gives the app no moved notice without the moved settings", async () => {
    const config = await viteConfig({});
    assert.equal(config.define["process.env.MOVED_TO"], '""');
    assert.equal(config.define["process.env.MOVED_UNTIL"], '""');
  });

  it("gives the app the moved notice for the old address's last release", async () => {
    const config = await viteConfig({
      SITE_URL: "https://example.github.io/overworld/",
      MOVED_TO: "https://go-by-transit.example.org",
      MOVED_UNTIL: "2027-03-29",
    });
    assert.equal(config.base, "/overworld/");
    assert.equal(
      config.define["process.env.MOVED_TO"],
      '"https://go-by-transit.example.org/"',
    );
    assert.equal(config.define["process.env.MOVED_UNTIL"], '"2027-03-29"');
  });

  it("fails on a mistyped moved setting", async () => {
    await assert.rejects(
      viteConfig({ MOVED_TO: "https://example.org/", MOVED_UNTIL: "soon" }),
      /MOVED_UNTIL/,
    );
  });
});

describe("the moved notice", () => {
  it("is off when neither setting is set", () => {
    assert.equal(readMovedNotice({}), undefined);
    assert.equal(readMovedNotice({ MOVED_TO: "", MOVED_UNTIL: "" }), undefined);
  });

  it("is the new address, ending in a slash, and the last day", () => {
    assert.deepEqual(
      readMovedNotice({
        MOVED_TO: "https://go-by-transit.example.org",
        MOVED_UNTIL: "2027-03-29",
      }),
      { to: "https://go-by-transit.example.org/", until: "2027-03-29" },
    );
  });

  for (const [name, settings, error] of [
    ["only MOVED_TO", { MOVED_TO: "https://example.org/" }, /together/],
    ["only MOVED_UNTIL", { MOVED_UNTIL: "2027-03-29" }, /together/],
    [
      "an http address",
      { MOVED_TO: "http://example.org/", MOVED_UNTIL: "2027-03-29" },
      /MOVED_TO must use https/,
    ],
    [
      "a date that isn't YYYY-MM-DD",
      { MOVED_TO: "https://example.org/", MOVED_UNTIL: "29/03/2027" },
      /MOVED_UNTIL/,
    ],
    [
      "a day that doesn't exist",
      { MOVED_TO: "https://example.org/", MOVED_UNTIL: "2027-02-30" },
      /MOVED_UNTIL/,
    ],
  ]) {
    it(`refuses ${name}`, () =>
      assert.throws(() => readMovedNotice(settings), error));
  }
});

describe("index.html's link-preview URLs", () => {
  it("name no host in the source", async () => {
    const html = await read("index.html");
    assert.doesNotMatch(
      html,
      /github\.io|https?:\/\/(?!api\.mapbox\.com)[^"]*overworld/,
    );
  });

  for (const site of [
    "https://example.org/",
    "https://example.org/apps/transit/",
  ]) {
    it(`come from SITE_URL ${site}`, async () => {
      const html = renderSiteUrl(await read("index.html"), readSiteUrl(site));
      assert.deepEqual(siteTags(html), {
        "og:url": site,
        "og:image": `${site}${LINK_PREVIEW_IMAGE}`,
        "twitter:image": `${site}${LINK_PREVIEW_IMAGE}`,
      });
      assert.doesNotMatch(html, /__SITE_URL__/);
    });
  }

  it("are left out without SITE_URL", async () => {
    const source = await read("index.html");
    const html = renderSiteUrl(source, undefined);
    assert.deepEqual(siteTags(html), {
      "og:url": undefined,
      "og:image": undefined,
      "twitter:image": undefined,
    });
    assert.doesNotMatch(html, /__SITE_URL__/);
    assert.match(html, /property="og:title"/);
    assert.equal(source.split("\n").length - html.split("\n").length, 3);
  });

  it("name an image that's in public/", async () => {
    await readFile(path.join(repo, "public", LINK_PREVIEW_IMAGE));
  });
});

describe("404.html", () => {
  it("counts a base path's segments", () => {
    assert.equal(countSegments(""), 0);
    assert.equal(countSegments("/overworld"), 1);
    assert.equal(countSegments("/overworld/pr-12"), 2);
  });

  it("keeps no segments at a domain root, or one for a preview", async () => {
    const html = render404(await read("public", "404.html"), "");
    assert.equal(
      redirect(html, "https://example.org/stop/8334?from=1&to=2#map"),
      "https://example.org/?/stop/8334&from=1~and~to=2#map",
    );
    assert.equal(
      redirect(html, "https://example.org/pr-12/stop/8334"),
      "https://example.org/pr-12/?/stop/8334",
    );
  });

  it("keeps one segment under /overworld/", async () => {
    const html = render404(await read("public", "404.html"), "/overworld");
    assert.equal(
      redirect(
        html,
        "https://wintermuted.github.io/overworld/nearby/routes?stop=8334",
      ),
      "https://wintermuted.github.io/overworld/?/nearby/routes&stop=8334",
    );
  });

  it("keeps two segments for a preview under /overworld/", async () => {
    const html = render404(await read("public", "404.html"), "/overworld");
    assert.equal(
      redirect(html, "https://wintermuted.github.io/overworld/pr-12/stop/8334"),
      "https://wintermuted.github.io/overworld/pr-12/?/stop/8334",
    );
    const preview = render404(
      await read("public", "404.html"),
      "/overworld/pr-12",
    );
    assert.equal(
      redirect(
        preview,
        "https://wintermuted.github.io/overworld/pr-12/stop/8334",
      ),
      "https://wintermuted.github.io/overworld/pr-12/?/stop/8334",
    );
  });

  it("is set by the build to keep the base path's segments", async () => {
    const dir = await mkdtemp(path.join(tmpdir(), "overworld-hosting-"));
    try {
      await writeFile(
        path.join(dir, "404.html"),
        await read("public", "404.html"),
      );
      await hosting({
        SITE_URL: "https://example.org/apps/transit/",
      }).writeBundle({ dir });
      const html = await readFile(path.join(dir, "404.html"), "utf8");
      assert.match(html, /var baseSegments = 2;/);
      assert.equal(
        redirect(html, "https://example.org/apps/transit/stop/8334"),
        "https://example.org/apps/transit/?/stop/8334",
      );
    } finally {
      await rm(dir, { recursive: true, force: true });
    }
  });

  it("refuses a page with no segment count to set", () => {
    assert.throws(
      () => render404("<script>var l = 1;</script>", ""),
      /baseSegments/,
    );
  });
});

describe("the workflows", () => {
  it("don't build the site's address or base path from the repository's name", async () => {
    const dir = path.join(repo, ".github", "workflows");
    for (const file of await readdir(dir)) {
      const workflow = await readFile(path.join(dir, file), "utf8");
      assert.doesNotMatch(workflow, /github\.io/, file);
      assert.doesNotMatch(
        workflow,
        /PUBLIC_URL: \/\$\{\{ github\.event\.repository\.name/,
        file,
      );
    }
  });

  it("build for go-by-transit.jnyeholt.io, and for the Pages address only in a manual Pages build", async () => {
    const workflow = (await read(".github", "workflows", "ci.yml")).replaceAll(
      "\r\n",
      "\n",
    );
    const top = workflow.slice(0, workflow.indexOf("\njobs:"));
    assert.match(
      top,
      /\nenv:\n {2}SITE_URL: https:\/\/go-by-transit\.jnyeholt\.io\/\n/,
    );
    const pages = workflow.indexOf(
      "- name: Read the old address from the Pages settings\n",
    );
    assert.ok(pages >= 0, "the build reads the Pages settings");
    const step = workflow.slice(
      pages,
      workflow.indexOf("\n      - name:", pages),
    );
    assert.ok(
      step.includes("if: ${{ inputs.pages }}\n"),
      "the Pages settings are read only with pages",
    );
    assert.ok(
      step.includes('url="$(gh api "repos/$REPO/pages" --jq .html_url)"'),
    );
    assert.match(workflow, /pages: read/);
    const builds = workflow.match(/\n +SITE_URL: .*/g);
    assert.equal(builds.length, 3, "the workflow, the build and its check");
    for (const setting of builds.slice(1))
      assert.equal(
        setting.trim(),
        "SITE_URL: ${{ steps.pages.outputs.url || env.SITE_URL }}",
      );
  });

  it("give only a manual Pages build the moved notice, in the build and its page checks", async (t) => {
    const workflow = (await read(".github", "workflows", "ci.yml")).replaceAll(
      "\r\n",
      "\n",
    );
    /** Returns a job's YAML, from its key to the next job's. */
    const job = (name) => {
      const start = workflow.indexOf(`\n  ${name}:\n`);
      assert.ok(start >= 0, `ci.yml has a ${name} job`);
      const next = workflow.slice(start + 1).search(/\n {2}[\w-]+:\n/);
      return workflow.slice(start, start + 1 + next);
    };
    const step = [
      "      - name: Set the moved notice\n",
      "        if: ${{ inputs.pages }}\n",
      "        run: |\n",
      '          echo "MOVED_TO=$SITE_URL" >> "$GITHUB_ENV"\n',
      `          echo "MOVED_UNTIL=$(date -u -d '+90 days' +%F)" >> "$GITHUB_ENV"\n`,
    ].join("");
    for (const [name, before, after] of [
      ["pages-build", "Test gh-pages publishing", "Build"],
      ["accessibility", "Check the image", "Check every page against WCAG"],
      ["internationalization", "Check the image", "Check every page in the"],
    ]) {
      const text = job(name);
      const at = text.indexOf(step);
      assert.ok(at >= 0, `${name} sets the moved notice only with pages`);
      assert.ok(
        text.lastIndexOf(`- name: ${before}`) < at &&
          text.indexOf(`- name: ${after}`) > at,
        `${name} sets it after "${before}" and before "${after}"`,
      );
    }
    assert.ok(
      job("pages-build").includes(
        "for (const value of [process.env.MOVED_TO, process.env.MOVED_UNTIL])",
      ),
      "the build's check finds the notice in the scripts",
    );
    const deploy = job("deploy");
    assert.match(deploy, /\n {6}pages: read\n/);
    const check = deploy.slice(
      deploy.indexOf(
        "- name: Check the old address serves this release, with no previews left",
      ),
    );
    assert.ok(check.includes("if: steps.current.outputs.current == 'true'"));
    assert.ok(check.includes('test("^(pr-[0-9]+|previews|pr-preview)$")'));
    assert.ok(
      check.includes('url="$(gh api "repos/$REPO/pages" --jq .html_url)"'),
    );
    assert.ok(
      check.includes(
        'curl -fsS "${url}?release=$GITHUB_SHA-$attempt" | sha256sum || true',
      ),
    );

    const bash = spawnSync("bash", ["-c", "date -u -d '+90 days' +%F"], {
      encoding: "utf8",
    });
    if (bash.status !== 0) {
      t.skip("needs bash with GNU date, as on GitHub's runners");
      return;
    }
    const dir = await mkdtemp(path.join(tmpdir(), "moved-notice-"));
    try {
      const env = path.join(dir, "env");
      await writeFile(env, "");
      const script = step
        .slice(step.indexOf("run: |\n") + "run: |\n".length)
        .replace(/^ {10}/gm, "");
      const run = spawnSync("bash", ["-eo", "pipefail", "-c", script], {
        encoding: "utf8",
        env: {
          ...process.env,
          GITHUB_ENV: env,
          SITE_URL: "https://go-by-transit.jnyeholt.io/",
        },
      });
      assert.equal(run.status, 0, run.stderr);
      const day = (offset) =>
        new Date(Date.now() + offset * 86_400_000).toISOString().slice(0, 10);
      const [to, until] = (await readFile(env, "utf8")).trim().split("\n");
      assert.equal(to, "MOVED_TO=https://go-by-transit.jnyeholt.io/");
      assert.ok(
        [day(90), day(91)].includes(until.replace("MOVED_UNTIL=", "")),
        `${until} is 90 days away`,
      );
      assert.deepEqual(
        readMovedNotice({
          MOVED_TO: to.replace("MOVED_TO=", ""),
          MOVED_UNTIL: until.replace("MOVED_UNTIL=", ""),
        })?.to,
        "https://go-by-transit.jnyeholt.io/",
      );
    } finally {
      await rm(dir, { recursive: true, force: true });
    }
  });
});
