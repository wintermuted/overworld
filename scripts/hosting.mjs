// Where the built site is hosted. The site's address comes only from the deploy settings, so the
// same code builds for wintermuted.github.io/overworld/, a domain root or a PR preview:
//
// - SITE_URL is the address the site is published at, such as https://example.org/ or
//   https://wintermuted.github.io/overworld/. Link previews' absolute URLs come from it. Builds
//   without it, such as local and test builds, have no og:url, og:image or twitter:image.
// - PUBLIC_URL is the path the build is served under, such as /overworld/pr-123. Without it, the
//   build uses SITE_URL's path, and without either, the domain root.
import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";

/** The token in index.html that stands for the site's address, ending in a slash. */
export const SITE_URL_TOKEN = "__SITE_URL__";

/** The link-preview image, a file in public/ that og:image and twitter:image name. */
export const LINK_PREVIEW_IMAGE = "link-preview.png";

/**
 * Returns the site's address from a SITE_URL setting, ending in a slash, or undefined when it's
 * not set. Throws if it isn't an https URL without credentials, a query or a fragment, so a
 * mistyped setting fails the build instead of publishing a wrong address.
 */
export function readSiteUrl(value) {
  if (!value) return undefined;
  let url;
  try {
    url = new URL(value);
  } catch {
    throw new Error(`SITE_URL must be an absolute https URL, not ${value}`);
  }
  if (url.protocol !== "https:")
    throw new Error(`SITE_URL must use https, not ${value}`);
  if (url.username || url.password || /[?#]/.test(value))
    throw new Error(
      `SITE_URL can't have credentials, a query or a fragment: ${value}`,
    );
  return url.href.endsWith("/") ? url.href : `${url.href}/`;
}

/**
 * Returns the path the build is served under, without a trailing slash: "" at a domain root, or
 * a path such as "/overworld". Throws if PUBLIC_URL isn't a path that starts with a slash.
 */
export function readBasePath(env) {
  if (env.PUBLIC_URL) {
    if (!/^\/[^?#\\]*$/.test(env.PUBLIC_URL) || env.PUBLIC_URL.includes("//"))
      throw new Error(
        `PUBLIC_URL must be a path that starts with /, not ${env.PUBLIC_URL}`,
      );
    return env.PUBLIC_URL.replace(/\/+$/, "");
  }
  const site = readSiteUrl(env.SITE_URL);
  return site ? new URL(site).pathname.replace(/\/+$/, "") : "";
}

/**
 * Returns index.html with the site's address in place of the SITE_URL token, or without the tags
 * that hold the token when the address isn't known.
 */
export function renderSiteUrl(html, site) {
  if (site) return html.replaceAll(SITE_URL_TOKEN, site);
  return html.replace(
    new RegExp(`[ \\t]*<meta\\b[^>]*${SITE_URL_TOKEN}[^>]*>\\r?\\n?`, "g"),
    "",
  );
}

/** Returns the number of path segments in a base path: 0 for "", 1 for "/overworld". */
export function countSegments(basePath) {
  return basePath.split("/").filter(Boolean).length;
}

/**
 * Returns 404.html set to keep a base path's segments when it redirects a deep link to the app.
 * Throws if the page has no `var baseSegments = <number>;` to set.
 */
export function render404(html, basePath) {
  const pattern = /var baseSegments = \d+;/;
  if (!pattern.test(html))
    throw new Error("404.html has no `var baseSegments = <number>;` to set");
  return html.replace(
    pattern,
    `var baseSegments = ${countSegments(basePath)};`,
  );
}

/**
 * Returns a Vite plugin that puts the site's address in index.html's link-preview tags, and sets
 * the built 404.html to keep the base path's segments.
 */
export function hosting(env) {
  const site = readSiteUrl(env.SITE_URL);
  const basePath = readBasePath(env);
  return {
    name: "overworld:hosting",
    transformIndexHtml: {
      order: "pre",
      handler: (html) => renderSiteUrl(html, site),
    },
    async writeBundle(options) {
      const file = path.join(options.dir, "404.html");
      await writeFile(file, render404(await readFile(file, "utf8"), basePath));
    },
  };
}
