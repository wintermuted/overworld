// WCAG 1.3.1 Info and Relationships: each page has one level-one heading that
// names it, and its headings go down a level at a time, so a screen reader's
// list of headings shows how the page is laid out. See docs/accessibility.md.
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { PORTLAND, stubNetwork } from "./network";
import { PAGES } from "./routes";
import { STATES } from "./states";

// axe's best-practice rules for headings and landmarks, which the WCAG check in
// accessibility.spec.ts doesn't run.
const OUTLINE_RULES = [
  "page-has-heading-one",
  "heading-order",
  "empty-heading",
  "landmark-unique",
];

test.use({ geolocation: PORTLAND, permissions: ["geolocation"] });

test.beforeEach(async ({ page, baseURL }, testInfo) => {
  test.skip(
    testInfo.project.name === "dark",
    "headings don't change with the colour scheme",
  );
  await stubNetwork(page, new URL(baseURL).origin);
});

/**
 * Loads a route and waits until the app has rendered its main region.
 *
 * @param readyHeading - The page's level-one heading to wait for, for a page
 *   whose content changes once its data loads.
 */
async function load(page: Page, route: string, readyHeading?: string) {
  await page.goto(route);
  await page.waitForLoadState("networkidle");
  await expect(page.locator("main.main-view")).toBeVisible();
  if (readyHeading) {
    await expect(
      page.getByRole("heading", { level: 1, name: readyHeading }),
    ).toBeVisible();
  }
}

/**
 * Fails unless the page has exactly one level-one heading, which names the
 * page as its title does, apart from the isolates around the title's values,
 * the header's app name isn't a heading, and axe finds no skipped heading
 * levels or landmarks with the same name.
 */
async function expectOutline(page: Page) {
  const heading = page.getByRole("heading", { level: 1 });
  await expect(heading).toHaveCount(1);
  await expect(async () => {
    const name = (await heading.textContent()).replace(/\s+/g, " ").trim();
    const title = (await page.title()).replace(/[\u2068\u2069]/g, "");
    expect(title).toBe(`${name} | Go By Transit`);
  }).toPass({ timeout: 5_000 });
  await expect(
    page.getByRole("heading", { name: "Go By Transit", exact: true }),
  ).toHaveCount(0);

  const { violations } = await new AxeBuilder({ page })
    .withRules(OUTLINE_RULES)
    .analyze();
  const found = violations.map(({ id, help, nodes }) =>
    [
      `${id}: ${help}`,
      ...nodes.map((node) => `  ${node.target.join(" ")}\n    ${node.html}`),
    ].join("\n"),
  );
  expect(found, found.join("\n")).toEqual([]);
}

for (const { name, route, readyHeading } of PAGES) {
  test(`${name} (${route}) has one main heading and no skipped levels`, async ({
    page,
  }) => {
    await load(page, route, readyHeading);
    await expectOutline(page);
  });
}

for (const { name, route, setup, open } of STATES) {
  test(`${name} (${route}, opened) has one main heading and no skipped levels`, async ({
    page,
  }) => {
    await setup?.(page);
    await load(page, route);
    await open(page);
    await expectOutline(page);
  });
}

test("an unknown page's main heading is Page not found", async ({ page }) => {
  await load(page, "no-such-page");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "Page not found",
  );
  await expectOutline(page);
});
