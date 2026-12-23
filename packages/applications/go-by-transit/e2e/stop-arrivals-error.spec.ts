import { expect, test } from "@playwright/test";
import { PORTLAND, stubNetwork } from "./network";
import { failArrivals } from "./states";

test.use({ geolocation: PORTLAND, permissions: ["geolocation"] });

test("the stop page reports failed arrivals and loads them on Try again", async ({
  page,
  baseURL,
}) => {
  await stubNetwork(page, new URL(baseURL).origin);
  await failArrivals(page);
  await page.goto("stop/8334");

  const alert = page
    .getByRole("alert")
    .filter({ hasText: "Could not load the arrivals for stop 8334." });
  await expect(alert).toBeVisible();
  await expect(page.locator('.wm-spinner[role="status"]')).toHaveCount(0);

  await page.unroute(/\/arrivals\/json\//i);
  await alert.getByRole("button", { name: "Try again" }).click();
  await expect(
    page.getByRole("table", { name: "Arrivals at this stop" }),
  ).toBeVisible();
  await expect(alert).toHaveCount(0);
});
