import { readFileSync } from "fs";
import path from "path";

const repo = path.resolve(__dirname, "..", "..", "..", "..", "..");
const title = "Go By Transit | Explore Portland by bus and MAX";
const description =
  "Find somewhere to go in Portland, compare transit trips and check upcoming departures on one map.";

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
      card: metaContent(document, "name", "twitter:card"),
      twitterTitle: metaContent(document, "name", "twitter:title"),
      twitterDescription: metaContent(document, "name", "twitter:description"),
    }).toEqual({
      type: "website",
      siteName: "Go By Transit",
      title,
      description,
      url: "https://wintermuted.github.io/overworld/",
      card: "summary",
      twitterTitle: title,
      twitterDescription: description,
    });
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
