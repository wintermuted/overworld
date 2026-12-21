import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { gzipSync } from "node:zlib";
import { formatSize, reportAppSize } from "./report-app-size.mjs";

async function fixture(t, manifest, files = {}) {
  const directory = await mkdtemp(path.join(os.tmpdir(), "app-size-"));
  t.after(() => rm(directory, { recursive: true, force: true }));
  await mkdir(path.join(directory, ".vite"));
  await mkdir(path.join(directory, "assets"));
  await writeFile(
    path.join(directory, ".vite", "manifest.json"),
    JSON.stringify(manifest),
  );
  for (const [file, content] of Object.entries(files)) {
    await writeFile(path.join(directory, file), content);
  }
  return directory;
}

test("measures initial HTML and static JS/CSS once, excluding lazy chunks and unrelated output", async (t) => {
  const included = {
    "index.html":
      "<html><script src='/overworld/assets/app.js'></script></html>",
    "assets/app.js": "import './shared.js';",
    "assets/shared.js": "export const message = 'hello';",
    "assets/main.css": "body { color: red; }",
  };
  const directory = await fixture(
    t,
    {
      "index.html": {
        isEntry: true,
        file: "assets/app.js",
        imports: ["shared"],
        css: ["assets/main.css"],
        dynamicImports: ["lazy"],
        assets: ["assets/font.woff2"],
      },
      shared: {
        file: "assets/shared.js",
        css: ["assets/main.css"],
        imports: ["index.html"],
      },
      lazy: { file: "assets/lazy.js", css: ["assets/lazy.css"] },
    },
    { ...included, "assets/unrelated.js": "not loaded" },
  );
  const summaryFile = path.join(directory, "summary.md");
  await writeFile(summaryFile, "Existing summary\n");
  const report = await reportAppSize(directory, summaryFile);
  assert.equal(
    report.rawBytes,
    Object.values(included).reduce(
      (sum, content) => sum + Buffer.byteLength(content),
      0,
    ),
  );
  assert.equal(
    report.gzipBytes,
    Object.values(included).reduce(
      (sum, content) => sum + gzipSync(content).length,
      0,
    ),
  );
  assert.deepEqual(
    report.files.map(({ file }) => file),
    Object.keys(included).sort(),
  );
  assert.deepEqual(
    JSON.parse(
      await readFile(path.join(directory, "app-size", "report.json"), "utf8"),
    ),
    report,
  );
  assert.match(
    await readFile(path.join(directory, "app-size", "badge.svg"), "utf8"),
    new RegExp(
      `aria-label="initial app \\(gzip\\): ${formatSize(report.gzipBytes).replace(".", "\\.")}"`,
    ),
  );
  const summary = await readFile(summaryFile, "utf8");
  assert.ok(summary.startsWith("Existing summary\n"));
  assert.ok(summary.includes(`**${formatSize(report.gzipBytes)} gzip**`));
  assert.match(summary, /excludes lazy chunks/);
});

test("formats download sizes in decimal KB, MB and GB", () => {
  assert.equal(formatSize(1250), "1.3 KB");
  assert.equal(formatSize(2_500_000), "2.5 MB");
  assert.equal(formatSize(3_000_000_000), "3.0 GB");
});

test("fails rather than emitting a badge for missing entries, imports, or files", async (t) => {
  for (const manifest of [
    {},
    {
      "index.html": {
        isEntry: true,
        file: "assets/app.js",
        imports: ["missing"],
      },
    },
    { "index.html": { isEntry: true, file: "assets/missing.js" } },
    { "index.html": { isEntry: true, file: "../outside.js" } },
  ]) {
    const directory = await fixture(t, manifest, {
      "index.html": "<html></html>",
    });
    await assert.rejects(reportAppSize(directory, ""));
    await assert.rejects(
      readFile(path.join(directory, "app-size", "badge.svg")),
      { code: "ENOENT" },
    );
  }
});
