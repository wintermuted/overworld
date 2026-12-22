// Renders Go By Transit's link-preview image from its SVG source with
// Playwright's Chromium. Run it with `npm run link-preview:render` after
// changing the SVG, and commit both files.
import { readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";
import { chromium } from "@playwright/test";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const source = path.join(
  root,
  "packages/applications/go-by-transit/assets/link-preview.svg",
);
const output = path.join(root, "public/link-preview.png");

const svg = await readFile(source, "utf8");
const tag = svg.match(/<svg\b[^>]*>/)?.[0] ?? "";
const width = Number(tag.match(/\swidth="(\d+)"/)?.[1]);
const height = Number(tag.match(/\sheight="(\d+)"/)?.[1]);
if (!width || !height) {
  throw new Error(
    `${path.relative(root, source)} needs whole-pixel width and height attributes on its <svg> element.`,
  );
}

const browser = await chromium.launch();
try {
  const page = await browser.newPage({
    viewport: { width, height },
    deviceScaleFactor: 1,
  });
  await page.setContent(
    `<!doctype html><html><head><meta charset="utf-8"><style>html,body{margin:0}svg{display:block}</style></head><body>${svg}</body></html>`,
  );
  await page.evaluate(() => document.fonts.ready);

  // The text uses the Wintermuted UI font stack, so the face depends on the
  // fonts installed here. Report it, so a regenerated image can be compared.
  const cdp = await page.context().newCDPSession(page);
  await cdp.send("DOM.enable");
  await cdp.send("CSS.enable");
  const { root: document } = await cdp.send("DOM.getDocument");
  const { nodeIds } = await cdp.send("DOM.querySelectorAll", {
    nodeId: document.nodeId,
    selector: "tspan",
  });
  const fonts = new Set();
  for (const nodeId of nodeIds) {
    const result = await cdp.send("CSS.getPlatformFontsForNode", { nodeId });
    for (const font of result.fonts) fonts.add(font.postScriptName);
  }

  const png = await page.screenshot({
    type: "png",
    clip: { x: 0, y: 0, width, height },
  });
  await writeFile(output, png);
  console.log(
    `Wrote ${path.relative(root, output)}: ${width}×${height}, ${(png.length / 1024).toFixed(1)} KB, fonts ${[...fonts].join(", ")}.`,
  );
} finally {
  await browser.close();
}
