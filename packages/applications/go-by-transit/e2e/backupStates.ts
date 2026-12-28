import { expect, type Page } from "@playwright/test";
import type { AppState } from "./states";

/**
 * Chooses a backup file in the Bookmarks page's Restore from backup picker.
 *
 * @param backup - The file's contents, which are written as JSON.
 */
async function chooseBackup(page: Page, backup: object) {
  await page.locator(".transit-backup input[type=file]").setInputFiles({
    name: "overworld-backup.json",
    mimeType: "application/json",
    buffer: Buffer.from(JSON.stringify(backup)),
  });
}

/** A backup with a stop, a saved place and two settings, as Go By Transit writes one. */
const BACKUP = {
  app: "overworld",
  schemaVersion: 1,
  exportedAt: "2026-12-28T18:30:00.000Z",
  data: {
    BOOKMARKS: {
      8334: { id: 8334, locid: 8334, desc: "Pioneer Square South" },
    },
    SAVED_PLACES_V1: [{ id: "portland:park:1", name: "Alpha Park" }],
    TIME_FORMAT: { format: "24h" },
    "wintermuted:theme": "dark",
  },
};

/** The Bookmarks page's Back up and restore states, which `STATES` includes. */
export const BACKUP_STATES: AppState[] = [
  {
    name: "Backup downloading",
    route: "bookmarks",
    async open(page) {
      await page.locator(".transit-backup-actions button").first().click();
      await expect(page.locator(".transit-backup [role=status]")).toHaveText(
        /\S/,
      );
    },
  },
  {
    name: "Backup restore review",
    route: "bookmarks",
    async open(page) {
      await chooseBackup(page, BACKUP);
      await expect(page.locator(".transit-backup-review h3")).toBeFocused();
    },
  },
  {
    name: "Backup from another app refused",
    route: "bookmarks",
    async open(page) {
      // A name that starts with a symbol, which a right-to-left message
      // moves unless it's isolated.
      await chooseBackup(page, { ...BACKUP, app: "#2 sub-killer" });
      await expect(page.locator(".transit-backup [role=alert]")).toBeVisible();
    },
  },
];
