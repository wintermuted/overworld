import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { describe, it } from "node:test";
import {
  PAGES,
  ROUTES_FILE,
  pageUrl,
  renderRobots,
  renderSitemap,
  searchFiles,
} from "./search.mjs";

const repo = path.resolve(import.meta.dirname, "..");
const read = async (...segments) =>
  (await readFile(path.join(repo, ...segments), "utf8")).replaceAll(
    "\r\n",
    "\n",
  );
const SITE = "https://go-by-transit.jnyeholt.io/";

/** Runs a plugin's generateBundle hook and returns the files it emits, by name. */
function emitted(plugin) {
  const files = {};
  plugin.generateBundle.call({
    emitFile: ({ fileName, source }) => {
      files[fileName] = source;
    },
  });
  return files;
}

/** Runs Vite's config with SITE_URL, restoring the environment afterwards. */
async function viteConfig(site) {
  const saved = process.env.SITE_URL;
  if (site === undefined) delete process.env.SITE_URL;
  else process.env.SITE_URL = site;
  try {
    const { default: config } = await import("../vite.config.mts");
    return config({ mode: "production", command: "build" });
  } finally {
    if (saved === undefined) delete process.env.SITE_URL;
    else process.env.SITE_URL = saved;
  }
}

/** Returns the rules in a _headers file, as { pattern, headers } with the header lines. */
function headerRules(text) {
  const rules = [];
  for (const line of text.split("\n")) {
    if (!line.trim() || line.startsWith("#")) continue;
    if (/^\s/.test(line)) rules.at(-1).headers.push(line.trim());
    else rules.push({ pattern: line, headers: [] });
  }
  return rules;
}

describe("robots.txt", () => {
  it("lets every crawler read every page, with ADR 0010's signals, and names the sitemap", () => {
    assert.equal(
      renderRobots(SITE),
      "User-agent: *\n" +
        "Content-Signal: search=yes, ai-input=yes\n" +
        "Allow: /\n" +
        "\n" +
        "Sitemap: https://go-by-transit.jnyeholt.io/sitemap.xml\n",
    );
  });

  it("names the sitemap at a site under a path", () => {
    assert.match(
      renderRobots("https://example.org/apps/transit/"),
      /\nSitemap: https:\/\/example\.org\/apps\/transit\/sitemap\.xml\n$/,
    );
  });
});

describe("sitemap.xml", () => {
  it("lists each indexable page at the production address", () => {
    assert.equal(
      renderSitemap(SITE),
      '<?xml version="1.0" encoding="UTF-8"?>\n' +
        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
        [
          "",
          "nearby",
          "planner",
          "stops",
          "lines/all",
          "lines/max",
          "lines/streetcar",
          "lines/bus",
          "lines/wes",
        ]
          .map(
            (route) =>
              `  <url>\n    <loc>https://go-by-transit.jnyeholt.io/${route}</loc>\n  </url>\n`,
          )
          .join("") +
        "</urlset>\n",
    );
  });

  it("lists pages under a site's path", () => {
    const sitemap = renderSitemap("https://example.org/apps/transit/");
    assert.match(
      sitemap,
      /<loc>https:\/\/example\.org\/apps\/transit\/<\/loc>/,
    );
    assert.match(
      sitemap,
      /<loc>https:\/\/example\.org\/apps\/transit\/stops<\/loc>/,
    );
  });

  it("escapes XML's special characters", () => {
    assert.match(
      renderSitemap(SITE, [{ route: "a&b", indexable: true }]),
      /<loc>https:\/\/go-by-transit\.jnyeholt\.io\/a&amp;b<\/loc>/,
    );
  });

  it("refuses a route with parameters, which isn't one page", () => {
    assert.throws(() => pageUrl("stop/:id/*", SITE), /parameters/);
  });
});

describe("the page list", () => {
  it("decides every route in the router, and only those", async () => {
    const source = await read(ROUTES_FILE);
    const start = source.indexOf("\nfunction PageTitles()");
    assert.ok(start >= 0, `${ROUTES_FILE} has PageTitles`);
    const titles = source.slice(start, source.indexOf("\n}\n", start));
    assert.doesNotMatch(titles, /path=\{/, "every path is a plain string");
    const routes = [...titles.matchAll(/\bpath="([^"]+)"/g)].map(
      (match) => match[1],
    );
    assert.ok(routes.includes("/") && routes.includes("*"));
    assert.deepEqual(
      [...routes].sort(),
      PAGES.map((page) => page.route).sort(),
    );
  });

  it("gives every route one decision, and a reason for each one left out", () => {
    assert.equal(new Set(PAGES.map((page) => page.route)).size, PAGES.length);
    for (const page of PAGES) {
      assert.equal(typeof page.indexable, "boolean", page.route);
      if (page.indexable) assert.doesNotThrow(() => pageUrl(page.route, SITE));
      else assert.ok(page.reason, `${page.route} says why it's left out`);
    }
  });

  it("leaves out the rider's own data and results", () => {
    const left = PAGES.filter((page) => !page.indexable).map(
      (page) => page.route,
    );
    for (const route of ["bookmarks/*", "nearby/stops", "*"])
      assert.ok(left.includes(route), route);
  });
});

describe("the build", () => {
  it("adds robots.txt and sitemap.xml from Vite's config when SITE_URL is set", async () => {
    const config = await viteConfig(SITE);
    const plugin = config.plugins.find(
      (plugin) => plugin?.name === "overworld:search",
    );
    assert.ok(plugin, "Vite's config has the search plugin");
    assert.deepEqual(emitted(plugin), {
      "robots.txt": renderRobots(SITE),
      "sitemap.xml": renderSitemap(SITE),
    });
  });

  it("adds neither without SITE_URL", () => {
    assert.deepEqual(emitted(searchFiles({})), {});
  });

  it("fails on a mistyped SITE_URL", () => {
    assert.throws(() => searchFiles({ SITE_URL: "example.org" }), /SITE_URL/);
  });

  it("has no hand-written copy in public/", () => {
    for (const file of ["robots.txt", "sitemap.xml"])
      assert.equal(existsSync(path.join(repo, "public", file)), false, file);
  });
});

describe("_headers", () => {
  it("keeps previews and Storybook out of search results, and not the site", async () => {
    const rules = headerRules(await read("public", "_headers"));
    const rule = (pattern) => rules.filter((rule) => rule.pattern === pattern);
    assert.deepEqual(rule("https://:version.:subdomain.workers.dev/*"), [
      {
        pattern: "https://:version.:subdomain.workers.dev/*",
        headers: ["X-Robots-Tag: noindex"],
      },
    ]);
    assert.ok(
      rule("/storybook/*").some((rule) =>
        rule.headers.includes("X-Robots-Tag: noindex"),
      ),
      "Storybook is noindex",
    );
    for (const { pattern, headers } of rules)
      if (!pattern.includes("workers.dev") && pattern !== "/storybook/*")
        assert.ok(
          headers.every((header) => !/^X-Robots-Tag:/i.test(header)),
          `${pattern} doesn't set X-Robots-Tag`,
        );
  });
});
