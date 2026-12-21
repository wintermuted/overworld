// Loads every page in both pseudo-locales and fails on text that didn't come
// from the catalog, a wrong <html lang> or dir, and sideways scrolling. Run with
// `npx nx run @overworld/go-by-transit:pseudo-locale`. See docs/internationalization.md.
import { expect, test, type Page } from "@playwright/test";
import { expectPseudoLocalized } from "../../../../tools/i18n/pseudo-locale-page";
import { PORTLAND, stubNetwork } from "./network";
import { PAGES } from "./routes";

const LOCALES = ["en-XA", "en-Arab"] as const;

// @wintermuted/ui-react 1.2.0's Dialog always labels its close button "Close"
// and "Close dialog" in English, with no prop to change them:
// https://github.com/wintermuted/wintermuted-ui/issues/166. The text isn't
// from the catalog, so the pseudo-locales leave it unchanged. Longest first.
const ALLOW = ["Close dialog", "Close"];

/** Waits for the app to render the page and finish loading its data. */
async function ready(page: Page) {
  await expect(page.locator("main.main-view")).toBeVisible();
  await page.waitForLoadState("networkidle");
}

test.use({ geolocation: PORTLAND, permissions: ["geolocation"] });

test.beforeEach(async ({ page, baseURL }) => {
  await stubNetwork(page, new URL(baseURL).origin);
});

// Icons that point along the reading direction mirror in right-to-left languages
// (packages/presentation/ui/src/styles/directional-icons.css); the page check
// can't see icons, so check one here.
for (const [locale, transform] of [
  ["en-XA", "none"],
  ["en-Arab", "matrix(-1, 0, 0, 1, 0, 0)"],
] as const) {
  test(`the back caret ${locale === "en-Arab" ? "mirrors" : "doesn't mirror"} in ${locale}`, async ({
    page,
  }) => {
    await page.goto(`nearby/stops/8334?lng=${locale}`);
    await ready(page);
    await expect(page.locator(".fa-caret-left").first()).toHaveCSS(
      "transform",
      transform,
    );
  });
}

for (const { name, route } of PAGES) {
  for (const locale of LOCALES) {
    test(`${name} (${route}) works in ${locale}`, async ({ page }) => {
      await expectPseudoLocalized(page, route, { locale, ready, allow: ALLOW });
    });
  }
}
