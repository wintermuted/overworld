import { expect, test } from "@playwright/test";
import { PORTLAND, stubNetwork } from "./network";

test.use({ geolocation: PORTLAND, permissions: ["geolocation"] });

/** The keys a backup covers that this test saves, with values as the app writes them. */
const SAVED: Record<string, string> = {
  BOOKMARKS: JSON.stringify({
    8334: { id: 8334, locid: 8334, desc: "Pioneer Square South" },
  }),
  SAVED_PLACES_V1: JSON.stringify([
    { id: "portland:park:1", name: "Alpha Park" },
  ]),
  TIME_FORMAT: JSON.stringify({ format: "24h" }),
  "wintermuted:theme": "dark",
};

test("a backup brings back the data it was made from", async ({
  page,
  baseURL,
}) => {
  await stubNetwork(page, new URL(baseURL).origin);
  await page.goto("bookmarks");
  await page.evaluate((saved) => {
    for (const [key, value] of Object.entries(saved))
      localStorage.setItem(key, value);
  }, SAVED);
  await page.reload();
  await expect(page.getByText("Pioneer Square South").first()).toBeVisible();

  const downloading = page.waitForEvent("download");
  await page.getByRole("button", { name: "Back up all data" }).click();
  const download = await downloading;
  expect(download.suggestedFilename()).toMatch(
    /^overworld-backup-\d{4}-\d{2}-\d{2}\.json$/,
  );
  const file = await download.path();

  // Change everything the backup has.
  await page.evaluate(() => {
    localStorage.clear();
    localStorage.setItem(
      "BOOKMARKS",
      JSON.stringify({
        7787: { id: 7787, locid: 7787, desc: "SW 6th & Madison" },
      }),
    );
  });
  await page.reload();
  await expect(page.getByText("SW 6th & Madison").first()).toBeVisible();

  await page.locator(".transit-backup input[type=file]").setInputFiles(file);
  await page.getByRole("button", { name: "Replace my data" }).click();

  // The page reloads with the backup's data, and says so.
  await expect(page.locator(".transit-backup [role=status]")).toHaveText(
    /^Restored the backup made on /,
  );
  await expect(page.getByText("Pioneer Square South").first()).toBeVisible();
  await expect(page.getByText("SW 6th & Madison")).toHaveCount(0);
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  const restored = await page.evaluate(
    (keys) => keys.map((key) => [key, localStorage.getItem(key)]),
    Object.keys(SAVED),
  );
  expect(Object.fromEntries(restored)).toEqual(SAVED);
});

test("a file from another app is refused and nothing changes", async ({
  page,
  baseURL,
}) => {
  await stubNetwork(page, new URL(baseURL).origin);
  await page.goto("bookmarks");
  await page.evaluate((saved) => {
    for (const [key, value] of Object.entries(saved))
      localStorage.setItem(key, value);
  }, SAVED);
  const before = await page.evaluate(() => ({ ...localStorage }));

  await page.locator(".transit-backup input[type=file]").setInputFiles({
    name: "sub-killer-backup-2026-12-28.json",
    mimeType: "application/json",
    buffer: Buffer.from(
      JSON.stringify({
        app: "sub-killer",
        schemaVersion: 1,
        exportedAt: "2026-12-28T18:30:00.000Z",
        data: {},
      }),
    ),
  });

  await expect(page.getByRole("alert")).toHaveText(
    "This backup was made by sub-killer, not Go By Transit, so it can't be restored here. Your data is unchanged.",
  );
  await expect(
    page.getByRole("button", { name: "Replace my data" }),
  ).toHaveCount(0);
  expect(await page.evaluate(() => ({ ...localStorage }))).toEqual(before);
});
