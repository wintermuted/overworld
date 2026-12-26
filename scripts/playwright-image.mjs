import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(import.meta.dirname, "..");

/** Returns the `@playwright/test` version that `package-lock.json` installs. */
export function lockedPlaywrightVersion() {
  const lockfile = JSON.parse(
    readFileSync(resolve(root, "package-lock.json"), "utf8"),
  );
  return lockfile.packages["node_modules/@playwright/test"].version;
}

/** Returns the Playwright image CI runs browsers in, for the given Playwright version. */
export function playwrightImage(version = lockedPlaywrightVersion()) {
  return `mcr.microsoft.com/playwright:v${version}-noble`;
}

// CI runs this inside each browser job's container, before any browser starts. It fails unless
// the image is the lockfile's Playwright version and has the Chromium build that version launches.
if (
  process.argv[1] &&
  resolve(process.argv[1]) === fileURLToPath(import.meta.url)
) {
  const locked = lockedPlaywrightVersion();
  const info = "/ms-playwright/.docker-info";
  const image = existsSync(info)
    ? JSON.parse(readFileSync(info, "utf8"))
    : null;
  const { chromium } = await import("@playwright/test");
  const executable = chromium.executablePath();
  console.log(
    `The job runs in ${image?.dockerImageName ?? "no Playwright image"}; the lockfile has @playwright/test ${locked}; Chromium is ${executable}.`,
  );
  if (image?.driverVersion !== locked || !existsSync(executable)) {
    console.error(
      `::error::Change the job's container to ${playwrightImage(locked)}, to match the lockfile.`,
    );
    process.exit(1);
  }
}
