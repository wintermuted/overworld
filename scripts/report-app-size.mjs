import { appendFile, mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { gzipSync } from "node:zlib";

export function formatSize(bytes) {
  const units = ["B", "KB", "MB", "GB"];
  let unit = 0;
  while (bytes >= 1000 && unit < units.length - 1) {
    bytes /= 1000;
    unit += 1;
  }
  return `${bytes.toFixed(1)} ${units[unit]}`;
}

export async function reportAppSize(
  directory = "build",
  summaryFile = process.env.GITHUB_STEP_SUMMARY,
) {
  const manifest = JSON.parse(
    await readFile(path.join(directory, ".vite", "manifest.json"), "utf8"),
  );
  if (!manifest["index.html"]?.isEntry) {
    throw new Error("Missing index.html entry in Vite manifest");
  }

  const files = new Set(["index.html"]);
  const visited = new Set();
  function visit(key) {
    if (visited.has(key)) return;
    const chunk = manifest[key];
    if (!chunk || typeof chunk.file !== "string") {
      throw new Error(`Missing or invalid Vite chunk: ${key}`);
    }
    visited.add(key);
    files.add(chunk.file);
    for (const css of chunk.css ?? []) files.add(css);
    for (const imported of chunk.imports ?? []) visit(imported);
  }
  visit("index.html");

  let rawBytes = 0;
  let gzipBytes = 0;
  const measurements = [];
  for (const file of [...files].sort()) {
    const absolute = path.resolve(directory, file);
    const relative = path.relative(path.resolve(directory), absolute);
    if (
      typeof file !== "string" ||
      relative.startsWith("..") ||
      path.isAbsolute(relative) ||
      !/\.(html|js|css)$/.test(file)
    ) {
      throw new Error(`Invalid app download file: ${file}`);
    }
    const content = await readFile(absolute);
    const compressed = gzipSync(content).length;
    rawBytes += content.length;
    gzipBytes += compressed;
    measurements.push({
      file,
      rawBytes: content.length,
      gzipBytes: compressed,
    });
  }

  const size = formatSize(gzipBytes);
  const label = "initial app (gzip)";
  const labelWidth = 111;
  const valueWidth = Math.max(65, size.length * 7 + 12);
  const badge = `<svg xmlns="http://www.w3.org/2000/svg" width="${labelWidth + valueWidth}" height="20" role="img" aria-label="${label}: ${size}">
  <title>${label}: ${size}</title>
  <rect width="${labelWidth}" height="20" fill="#555"/>
  <rect x="${labelWidth}" width="${valueWidth}" height="20" fill="#007ec6"/>
  <g fill="#fff" text-anchor="middle" font-family="Verdana, sans-serif" font-size="11">
    <text x="${labelWidth / 2}" y="14">${label}</text>
    <text x="${labelWidth + valueWidth / 2}" y="14">${size}</text>
  </g>
</svg>
`;
  const output = path.join(directory, "app-size");
  await mkdir(output, { recursive: true });
  const report = { rawBytes, gzipBytes, files: measurements };
  await writeFile(path.join(output, "badge.svg"), badge);
  await writeFile(
    path.join(output, "report.json"),
    `${JSON.stringify(report, null, 2)}\n`,
  );
  if (summaryFile) {
    await appendFile(
      summaryFile,
      `## Initial app download\n\nHTML + JavaScript + CSS: **${size} gzip** (${formatSize(rawBytes)} uncompressed).\n\nIncludes static imports once; excludes lazy chunks, images/fonts, API/map data, and third-party resources. Gzip is an estimate, not a measured browser transfer.\n`,
    );
  }
  return report;
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href
) {
  await reportAppSize();
}
