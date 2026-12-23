// Checks the box helpers in vehicleDetails.ts. An element without a box, such
// as a popup the map is re-rendering, is a failed check that `expect.poll`
// retries, not a TypeError that ends the test.
import { expect, test } from "@playwright/test";
import { isInside, overlap } from "./vehicleDetails";

const PAGE = `
  <div id="outer" style="width: 100px; height: 100px">
    <div id="inner" style="width: 20px; height: 20px"></div>
    <div id="hidden" hidden style="width: 20px; height: 20px"></div>
  </div>
`;

test.beforeEach(async ({ page }, testInfo) => {
  test.skip(
    testInfo.project.name !== "light",
    "the helpers don't depend on the colour scheme or the device",
  );
  await page.setContent(PAGE);
});

test("overlap and isInside return undefined for an element without a box", async ({
  page,
}) => {
  const [outer, inner, hidden] = ["#outer", "#inner", "#hidden"].map(
    (selector) => page.locator(selector),
  );
  expect(await overlap(inner, hidden)).toBeUndefined();
  expect(await overlap(hidden, inner)).toBeUndefined();
  expect(await isInside(hidden, outer)).toBeUndefined();
  expect(await isInside(inner, hidden)).toBeUndefined();
  expect(await overlap(inner, outer)).toBe(true);
  expect(await isInside(inner, outer)).toBe(true);
});

test("a poll waits for a box that appears", async ({ page }) => {
  await page.evaluate(() =>
    setTimeout(() => {
      document.getElementById("hidden")!.hidden = false;
    }, 300),
  );
  await expect
    .poll(() => isInside(page.locator("#hidden"), page.locator("#outer")))
    .toBe(true);
});

test("a box that never appears fails the poll as an assertion", async ({
  page,
}) => {
  const error = await expect
    .poll(() => overlap(page.locator("#inner"), page.locator("#hidden")), {
      timeout: 500,
    })
    .toBe(false)
    .then(
      () => undefined,
      (thrown: Error) => thrown,
    );
  expect(error).toBeInstanceOf(Error);
  expect(error).not.toBeInstanceOf(TypeError);
  // Playwright colours the received value, so allow a colour code before it.
  expect(error!.message).toMatch(/Received: \S*undefined/);
});
