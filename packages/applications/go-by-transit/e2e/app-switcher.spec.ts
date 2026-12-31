import { expect, test } from "@playwright/test";
import { PORTLAND, stubNetwork } from "./network";

test.use({ geolocation: PORTLAND, permissions: ["geolocation"] });

test("the footer switcher opens the current app list and closes with Escape", async ({
  page,
  baseURL,
}) => {
  await stubNetwork(page, new URL(baseURL).origin);
  let requests = 0;
  await page.route("https://jnyeholt.io/apps.json", async (route) => {
    requests++;
    await route.fulfill({
      json: [
        {
          id: "example",
          name: "Example app",
          url: "https://example.jnyeholt.io/",
        },
      ],
      headers: { "access-control-allow-origin": "*" },
    });
  });
  await page.goto("./?lng=en");
  const switcher = page.locator("footer wm-app-switcher");
  const button = switcher.getByRole("button", { name: "Apps" });
  await expect(button).toBeVisible();
  await expect(switcher).not.toHaveAttribute("built-in-only");
  await button.click();
  await expect(
    switcher.getByRole("link", { name: "Example app" }),
  ).toHaveAttribute("href", "https://example.jnyeholt.io/");
  expect(requests).toBe(1);
  await expect(button).toHaveAttribute("aria-expanded", "true");
  await page.keyboard.press("Escape");
  await expect(button).toHaveAttribute("aria-expanded", "false");
  await expect(button).toBeFocused();
});
