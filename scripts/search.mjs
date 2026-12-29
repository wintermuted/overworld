// What the site gives search engines: robots.txt and sitemap.xml, following corpo's search
// standard (search/STANDARD.md in wintermuted/corpo) and its ADR 0010 (#1252).
//
// The build writes both from SITE_URL, so every URL in them is on the production address, even
// in a pull request's preview. Builds without SITE_URL, such as local and test builds, write
// neither, as they leave out og:url.
import { readSiteUrl } from "./hosting.mjs";

/** The app's router, whose flat list of page titles names every route. */
export const ROUTES_FILE =
  "packages/applications/go-by-transit/src/routes/RootAppRoutes.tsx";

const NEARBY_RESULTS =
  "Nearby's results for the rider's location or chosen area: the rider's own search results.";

const LIVE_ENTITY =
  "One page per stop or line, from TriMet's live data. The build has no list of them, and the " +
  "server sends each the home page's HTML.";

/**
 * Every route in the app's router, as its path in `PageTitles` in {@link ROUTES_FILE}, and
 * whether search engines may index it. The sitemap lists the indexable routes, in this order.
 * Each route that's left out says why. scripts/search.test.mjs fails when the router has a route
 * this list doesn't decide, or this list has one the router doesn't.
 */
export const PAGES = [
  { route: "/", indexable: true },
  { route: "nearby", indexable: true },
  { route: "planner", indexable: true },
  { route: "stops", indexable: true },
  { route: "lines/all", indexable: true },
  { route: "lines/max", indexable: true },
  { route: "lines/streetcar", indexable: true },
  { route: "lines/bus", indexable: true },
  { route: "lines/wes", indexable: true },
  {
    route: "lines",
    indexable: false,
    reason:
      "It shows only the service tabs. Lines in the menu opens lines/all, which lists them.",
  },
  { route: "lines/:id", indexable: false, reason: LIVE_ENTITY },
  { route: "stop/:id/*", indexable: false, reason: LIVE_ENTITY },
  ...[
    "nearby/planner",
    "nearby/places",
    "nearby/places/:placeId",
    "nearby/simple-routes",
    "nearby/simple-routes/:id",
    "nearby/directions",
    "nearby/directions/arrivals",
    "nearby/directions/trip",
    "nearby/stops",
    "nearby/stops/:id",
    "nearby/routes",
    "nearby/routes/:id",
  ].map((route) => ({ route, indexable: false, reason: NEARBY_RESULTS })),
  {
    route: "bookmarks/*",
    indexable: false,
    reason: "The rider's own bookmarks, saved places and settings.",
  },
  {
    route: "homepage-backup",
    indexable: false,
    reason:
      "An earlier home page that nothing links to. The home page has the same search.",
  },
  { route: "*", indexable: false, reason: "The not-found view." },
];

/** Returns a route's address on the site, such as https://example.org/stops for "stops". */
export function pageUrl(route, site) {
  if (/[:*]/.test(route))
    throw new Error(`${route} has parameters, so it isn't one page`);
  return new URL(route === "/" ? "" : route, site).href;
}

/**
 * Returns robots.txt for the site at `site`: every crawler may read every page, with ADR 0010's
 * content signals, and the sitemap at the same address.
 */
export function renderRobots(site) {
  return [
    "User-agent: *",
    "Content-Signal: search=yes, ai-input=yes",
    "Allow: /",
    "",
    `Sitemap: ${new URL("sitemap.xml", site).href}`,
    "",
  ].join("\n");
}

/** Returns text with XML's five special characters escaped. */
function escapeXml(text) {
  return text.replace(
    /[&<>"']/g,
    (character) =>
      ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&apos;",
      })[character],
  );
}

/**
 * Returns sitemap.xml for the site at `site`, listing each indexable page in `pages`. It has no
 * lastmod: a page shows TriMet's live data through code and text that every page shares, so no
 * set of files says when one page really changed. The standard leaves lastmod out then.
 */
export function renderSitemap(site, pages = PAGES) {
  const urls = pages
    .filter((page) => page.indexable)
    .map(
      (page) =>
        `  <url>\n    <loc>${escapeXml(pageUrl(page.route, site))}</loc>\n  </url>\n`,
    );
  return (
    '<?xml version="1.0" encoding="UTF-8"?>\n' +
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
    urls.join("") +
    "</urlset>\n"
  );
}

/**
 * Returns a Vite plugin that adds robots.txt and sitemap.xml to the build when SITE_URL is set.
 * Throws if SITE_URL is mistyped, as the hosting plugin does.
 */
export function searchFiles(env) {
  const site = readSiteUrl(env.SITE_URL);
  return {
    name: "overworld:search",
    apply: "build",
    generateBundle() {
      if (!site) return;
      this.emitFile({
        type: "asset",
        fileName: "robots.txt",
        source: renderRobots(site),
      });
      this.emitFile({
        type: "asset",
        fileName: "sitemap.xml",
        source: renderSitemap(site),
      });
    },
  };
}
