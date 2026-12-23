import { expect, test, type Locator, type Page } from "@playwright/test";
import { PORTLAND, stubNetwork } from "./network";

test.use({ geolocation: PORTLAND, permissions: ["geolocation"] });

/** A Nearby route list control whose popover panel is checked. */
interface RouteControl {
  /** The control's name in test titles. */
  name: string;
  /** The route that shows the control, relative to the app's base URL. */
  route: string;
  /** The control's position among the route list's control buttons. */
  index: number;
}

const CONTROLS: RouteControl[] = [
  { name: "Filter", route: "nearby/simple-routes", index: 0 },
  { name: "Sort", route: "nearby/simple-routes", index: 1 },
  { name: "Filter", route: "nearby/routes", index: 0 },
];

/** Loads a route with the network stubbed and returns the control's button. */
async function loadControl(page: Page, baseURL: string, control: RouteControl) {
  await stubNetwork(page, new URL(baseURL).origin);
  await page.goto(control.route);
  await page.waitForLoadState("networkidle");
  const button = page
    .locator(".transit-route-control-button")
    .nth(control.index);
  await expect(button).toBeEnabled();
  return button;
}

/** Opens the button's panel from the keyboard and returns the panel. */
async function openWithKeyboard(page: Page, button: Locator) {
  await button.focus();
  await page.keyboard.press("Enter");
  await expect(button).toHaveAttribute("aria-expanded", "true");
  const panel = page.locator(
    `[id="${await button.getAttribute("aria-controls")}"]`,
  );
  await expect(panel).toBeVisible();
  await expect.poll(() => containsFocus(panel)).toBe(true);
  return panel;
}

/** Whether focus is on `scope` or inside it. */
function containsFocus(scope: Locator) {
  return scope.evaluate((element) => element.contains(document.activeElement));
}

/**
 * Whether the focused element is in `main` and after `button` in the
 * document, rather than back at the top of the page.
 */
function focusFollows(button: Locator) {
  return button.evaluate((element) => {
    const focused = document.activeElement;
    return (
      !!focused &&
      !!focused.closest("main") &&
      !!(
        element.compareDocumentPosition(focused) &
        Node.DOCUMENT_POSITION_FOLLOWING
      )
    );
  });
}

for (const control of CONTROLS) {
  test.describe(`${control.name} panel (${control.route})`, () => {
    test("Tab past its last control moves on to the next control and closes it", async ({
      page,
      baseURL,
    }) => {
      const button = await loadControl(page, baseURL, control);
      const panel = await openWithKeyboard(page, button);

      for (let presses = 0; presses < 10; presses++) {
        await page.keyboard.press("Tab");
        if (!(await containsFocus(panel))) break;
      }

      expect(await focusFollows(button)).toBe(true);
      await expect(panel).toBeHidden();
      await expect(button).toHaveAttribute("aria-expanded", "false");
    });

    test("Shift+Tab from its first control goes back to its button", async ({
      page,
      baseURL,
    }) => {
      const button = await loadControl(page, baseURL, control);
      const panel = await openWithKeyboard(page, button);

      await page.keyboard.press("Shift+Tab");

      await expect(button).toBeFocused();
      await expect(panel).toBeVisible();
    });
  });
}
