import { expect, test, type Locator, type Page } from "@playwright/test";
import { PORTLAND, stubNetwork } from "./network";
import { STATES } from "./states";

test.use({ geolocation: PORTLAND, permissions: ["geolocation"] });

/**
 * Returns what a button shows apart from colour and its label: its icons,
 * border, shadow shapes, text decoration and weight. Also returns the
 * contrast of its shadow's colour against its background, or 0 without a
 * shadow. Waits for the button's transitions to finish first.
 */
function appearance(button: Locator) {
  return button.evaluate(async (element) => {
    await Promise.all(
      element
        .getAnimations()
        .map((animation) => animation.finished.catch(() => undefined)),
    );
    const colour = /(rgba?|oklab|oklch|lab|lch|hsla?|color)\([^)]*\)/g;
    // Any CSS colour, such as the color(srgb …) a color-mix() computes to,
    // drawn to one pixel and read back as sRGB.
    const context = document
      .createElement("canvas")
      .getContext("2d", { willReadFrequently: true })!;
    const luminance = (value: string) => {
      context.clearRect(0, 0, 1, 1);
      context.fillStyle = value;
      context.fillRect(0, 0, 1, 1);
      const [r, g, b] = [...context.getImageData(0, 0, 1, 1).data]
        .slice(0, 3)
        .map((channel) => {
          const v = channel / 255;
          return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
        });
      return 0.2126 * r + 0.7152 * g + 0.0722 * b;
    };
    const style = getComputedStyle(element);
    const shadow = style.boxShadow.match(colour)?.[0];
    const [lighter, darker] = shadow
      ? [luminance(shadow), luminance(style.backgroundColor)].sort(
          (a, b) => b - a,
        )
      : [0, 0];
    return {
      shape: JSON.stringify({
        icons: [...element.querySelectorAll("i, svg, img")].map((icon) =>
          icon.getAttribute("class"),
        ),
        border: [style.borderStyle, style.borderWidth],
        shadow: style.boxShadow.replace(colour, "").trim(),
        decoration: style.textDecorationLine,
        weight: style.fontWeight,
      }),
      shadowContrast: shadow ? (lighter + 0.05) / (darker + 0.05) : 0,
    };
  });
}
/**
 * Returns the contrast of a pressed button's bar against its fill while the
 * pointer is over it, then moves the pointer away.
 */
async function hoveredContrast(page: Page, pressed: Locator) {
  await pressed.hover();
  const { shadowContrast } = await appearance(pressed);
  await page.mouse.move(0, 0);
  return shadowContrast;
}

/**
 * Checks that `pressed` and `unpressed` look different apart from colour,
 * and that the pressed bar is at least 3:1 against the button, at rest and
 * while hovered.
 */
async function expectDistinct(
  page: Page,
  pressed: Locator,
  unpressed: Locator,
) {
  await expect(pressed).toHaveAttribute("aria-pressed", "true");
  await expect(unpressed).toHaveAttribute("aria-pressed", "false");
  // Keep the pointer off the buttons, so they aren't measured while hovered.
  await page.mouse.move(0, 0);
  const [on, off] = [await appearance(pressed), await appearance(unpressed)];
  expect(on.shape, "differs from the unpressed state").not.toBe(off.shape);
  expect(on.shadowContrast).toBeGreaterThanOrEqual(3);
  expect(
    await hoveredContrast(page, pressed),
    "while hovered",
  ).toBeGreaterThanOrEqual(3);
}

test("the Vehicles toggle shows its pressed state without colour", async ({
  page,
  baseURL,
}) => {
  await stubNetwork(page, new URL(baseURL).origin);
  await page.goto("nearby/simple-routes");
  await page.waitForLoadState("networkidle");
  const toggle = page.locator(".transit-map-vehicles-toggle");
  await expect(toggle).toHaveAttribute("aria-pressed", "true");
  await page.mouse.move(0, 0);
  const on = await appearance(toggle);
  expect(on.shadowContrast).toBeGreaterThanOrEqual(3);
  expect(
    await hoveredContrast(page, toggle),
    "while hovered",
  ).toBeGreaterThanOrEqual(3);

  await toggle.click();
  await expect(toggle).toHaveAttribute("aria-pressed", "false");
  await page.mouse.move(0, 0);
  const off = await appearance(toggle);
  expect(on.shape, "differs from the unpressed state").not.toBe(off.shape);
});

test("the North-up and Chase view buttons show which is pressed without colour", async ({
  page,
  baseURL,
}) => {
  await stubNetwork(page, new URL(baseURL).origin);
  const state = STATES.find(({ name }) => name === "Followed vehicle trip")!;
  await state.setup!(page);
  await page.goto(state.route);
  await page.waitForLoadState("networkidle");
  await state.open(page);

  const controls = page.locator(".transit-follow-view-controls");
  const northUp = controls.getByRole("button", { name: "North-up" });
  const chase = controls.getByRole("button", { name: "Chase view" });
  await expectDistinct(page, northUp, chase);

  await chase.click();
  await expectDistinct(page, chase, northUp);
});
