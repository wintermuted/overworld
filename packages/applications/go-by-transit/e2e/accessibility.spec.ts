import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { PORTLAND, stubNetwork } from "./network";
import { PAGES } from "./routes";

// WCAG 2.2 Level AA, the wintermuted accessibility standard's target.
const WCAG_22_AA = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];

test.use({ geolocation: PORTLAND, permissions: ["geolocation"] });

for (const { name, route, readyHeading } of PAGES) {
  test(`${name} (${route}) has no WCAG 2.2 AA axe violations`, async ({
    page,
    baseURL,
  }, testInfo) => {
    await stubNetwork(page, new URL(baseURL).origin);
    await page.goto(route);
    await page.waitForLoadState("networkidle");
    // Guards against checking some other app that answered on the port.
    await expect(page).toHaveTitle(/Go By Transit/);
    await expect(page.locator("main.main-view")).toBeVisible();
    if (readyHeading) {
      await expect(
        page.getByRole("heading", { name: readyHeading }),
      ).toBeVisible();
    }
    // Measure the settled page, not a control part-way through a fade.
    await page.evaluate(() =>
      Promise.all(
        document.getAnimations().map((animation) => animation.finished),
      ),
    );

    const { violations, incomplete } = await new AxeBuilder({ page })
      .withTags(WCAG_22_AA)
      .analyze();

    // axe can't decide some checks, such as contrast over images or gradients.
    // They don't fail the test, but are recorded so they can be reviewed.
    for (const { id, nodes } of incomplete) {
      testInfo.annotations.push({
        type: "axe-incomplete",
        description: `${id}: ${nodes.map((node) => node.target.join(" ")).join(", ")}`,
      });
    }

    const found = violations.map(({ id, impact, help, helpUrl, nodes }) =>
      [
        `${id} (${impact}): ${help} ${helpUrl}`,
        ...nodes.map((node) => `  ${node.target.join(" ")}\n    ${node.html}`),
      ].join("\n"),
    );
    expect(found, found.join("\n")).toEqual([]);
  });
}
