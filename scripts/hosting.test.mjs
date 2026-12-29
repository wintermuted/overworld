import assert from "node:assert/strict";
import { readFile, readdir } from "node:fs/promises";
import path from "node:path";
import { describe, it } from "node:test";
import {
  LINK_PREVIEW_IMAGE,
  readBasePath,
  readMovedNotice,
  readSiteUrl,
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

  it("build only for go-by-transit.jnyeholt.io, and publish nothing to GitHub Pages", async () => {
    const workflow = (await read(".github", "workflows", "ci.yml")).replaceAll(
      "\r\n",
      "\n",
    );
    const top = workflow.slice(0, workflow.indexOf("\njobs:"));
    assert.match(
      top,
      /\nenv:\n {2}SITE_URL: https:\/\/go-by-transit\.jnyeholt\.io\/\n/,
    );
    assert.equal(
      workflow.match(/\n +SITE_URL: .*/g).length,
      1,
      "no step builds for another address",
    );
    assert.match(
      top,
      /\n {2}workflow_dispatch:\n\n/,
      "a manual run has no inputs",
    );
    for (const pages of [
      /inputs\.pages/,
      /pages: (?:read|write)/,
      /gh-pages/,
      /MOVED_(?:TO|UNTIL)/,
      /\n {2}deploy:\n/,
    ])
      assert.doesNotMatch(workflow, pages);
    const dir = path.join(repo, ".github", "workflows");
    for (const file of await readdir(dir))
      assert.doesNotMatch(
        await read(".github", "workflows", file),
        /gh-pages|publish-gh-pages/,
        file,
      );
  });
});
