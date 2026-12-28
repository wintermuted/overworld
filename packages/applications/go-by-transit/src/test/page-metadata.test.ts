import { readFileSync } from "fs";
import path from "path";

const repo = path.resolve(__dirname, "..", "..", "..", "..", "..");
const title = "Go By Transit | Explore Portland by bus and MAX";
const description =
  "Find somewhere to go in Portland, compare transit trips and check upcoming departures on one map.";
// The build fills in the site's address from the SITE_URL deploy setting
// (scripts/hosting.mjs, tested by scripts/hosting.test.mjs).
const site = "__SITE_URL__";
const image = `${site}link-preview.png`;
const imageAlt =
  "Go By Transit: Explore Portland by bus and MAX, beside a map with an orange transit route between two stops.";

function readRepoFile(...segments: string[]) {
  return readFileSync(path.join(repo, ...segments), "utf8");
}

function parseHtml(...segments: string[]) {
  return new DOMParser().parseFromString(
    readRepoFile(...segments),
    "text/html",
  );
}

function metaContent(document: Document, attribute: string, key: string) {
  return document
    .querySelector(`meta[${attribute}="${key}"]`)
    ?.getAttribute("content");
}

describe("Go By Transit page metadata", () => {
  it("uses Go By Transit copy for the title, description and link previews", () => {
    const document = parseHtml("index.html");

    expect(document.title).toBe(title);
    expect(metaContent(document, "name", "description")).toBe(description);
    expect(metaContent(document, "name", "apple-mobile-web-app-title")).toBe(
      "Go By Transit",
    );
    expect({
      type: metaContent(document, "property", "og:type"),
      siteName: metaContent(document, "property", "og:site_name"),
      title: metaContent(document, "property", "og:title"),
      description: metaContent(document, "property", "og:description"),
      url: metaContent(document, "property", "og:url"),
      image: metaContent(document, "property", "og:image"),
      imageWidth: metaContent(document, "property", "og:image:width"),
      imageHeight: metaContent(document, "property", "og:image:height"),
      imageAlt: metaContent(document, "property", "og:image:alt"),
      card: metaContent(document, "name", "twitter:card"),
      twitterTitle: metaContent(document, "name", "twitter:title"),
      twitterDescription: metaContent(document, "name", "twitter:description"),
      twitterImage: metaContent(document, "name", "twitter:image"),
      twitterImageAlt: metaContent(document, "name", "twitter:image:alt"),
    }).toEqual({
      type: "website",
      siteName: "Go By Transit",
      title,
      description,
      url: site,
      image,
      imageWidth: "1200",
      imageHeight: "630",
      imageAlt,
      card: "summary_large_image",
      twitterTitle: title,
      twitterDescription: description,
      twitterImage: image,
      twitterImageAlt: imageAlt,
    });
  });

  it("names no host, so the same source builds for any address", () => {
    expect(readRepoFile("index.html")).not.toMatch(/github\.io/);
  });

  it("publishes a 1200×630 PNG at the link-preview image URL, rendered from its SVG source", () => {
    const file = image.slice(site.length);
    const png = readFileSync(path.join(repo, "public", file));
    const svg = readRepoFile(
      "packages",
      "applications",
      "go-by-transit",
      "assets",
      "link-preview.svg",
    );

    expect(png.subarray(0, 8)).toEqual(
      Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    );
    expect(png.toString("latin1", 12, 16)).toBe("IHDR");
    expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([1200, 630]);
    expect(svg).toMatch(/^<svg [^>]*width="1200" height="630"/);
  });

  it("names the installed app and the deep-link redirect page Go By Transit", () => {
    const manifest = JSON.parse(readRepoFile("public", "manifest.json"));

    expect(manifest).toMatchObject({
      name: "Go By Transit",
      short_name: "Go By Transit",
      description,
    });
    expect(parseHtml("public", "404.html").title).toBe(title);
  });
});
