import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page, type TestInfo } from "@playwright/test";
import { PORTLAND, stubNetwork } from "./network";
import { PAGES } from "./routes";
import { STATES, type KnownViolation } from "./states";

// WCAG 2.2 Level AA, the wintermuted accessibility standard's target.
const WCAG_22_AA = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];

test.use({ geolocation: PORTLAND, permissions: ["geolocation"] });

/**
 * Loads a route with the network stubbed and waits until the app has rendered.
 *
 * @param readyHeading - The page's level-one heading to wait for, for a page
 *   whose content changes once its data loads.
 */
async function load(page: Page, route: string, readyHeading?: string) {
  await page.goto(route);
  await page.waitForLoadState("networkidle");
  // Guards against checking some other app that answered on the port.
  await expect(page).toHaveTitle(/Go By Transit/);
  await expect(page.locator("main.main-view")).toBeVisible();
  if (readyHeading) {
    await expect(
      page.getByRole("heading", { level: 1, name: readyHeading }),
    ).toBeVisible();
  }
}

/**
 * Waits for animations to finish, runs axe, and fails the test on any
 * violation that isn't in `known`.
 *
 * @param known - Filed violations to allow, which are recorded as annotations.
 */
async function expectNoViolations(
  page: Page,
  testInfo: TestInfo,
  known: KnownViolation[] = [],
) {
  // Measure the settled page, not a control part-way through a fade.
  await page.evaluate(() =>
    Promise.all(
      document
        .getAnimations()
        // A cancelled animation rejects, and leaves nothing to wait for.
        .map((animation) => animation.finished.catch(() => undefined)),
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

  const unknown = violations
    .map((violation) => ({
      ...violation,
      nodes: violation.nodes.filter((node) => {
        const target = node.target.join(" ");
        const filed = known.find(
          ({ rule, target: match }) =>
            rule === violation.id && match.test(target),
        );
        if (filed) {
          testInfo.annotations.push({
            type: "axe-known",
            description: `${violation.id}: ${target} (${filed.issue})`,
          });
        }
        return !filed;
      }),
    }))
    .filter(({ nodes }) => nodes.length > 0);

  const found = unknown.map(({ id, impact, help, helpUrl, nodes }) =>
    [
      `${id} (${impact}): ${help} ${helpUrl}`,
      ...nodes.map((node) => `  ${node.target.join(" ")}\n    ${node.html}`),
    ].join("\n"),
  );
  expect(found, found.join("\n")).toEqual([]);
}

for (const { name, route, readyHeading } of PAGES) {
  test(`${name} (${route}) has no WCAG 2.2 AA axe violations`, async ({
    page,
    baseURL,
  }, testInfo) => {
    await stubNetwork(page, new URL(baseURL).origin);
    await load(page, route, readyHeading);
    // Probe for #1125: an image without alt text on Home, so one scan fails. Dropped before merge.
    if (name === "Home") {
      await page.evaluate(() =>
        document
          .querySelector("main")
          ?.insertAdjacentHTML(
            "beforeend",
            '<img src="data:," width="1" height="1">',
          ),
      );
    }
    await expectNoViolations(page, testInfo);
  });
}

for (const { name, route, setup, open, known } of STATES) {
  test(`${name} (${route}, opened) has no WCAG 2.2 AA axe violations`, async ({
    page,
    baseURL,
  }, testInfo) => {
    await stubNetwork(page, new URL(baseURL).origin);
    await setup?.(page);
    await load(page, route);
    await open(page);
    await expectNoViolations(page, testInfo, known);
  });
}
