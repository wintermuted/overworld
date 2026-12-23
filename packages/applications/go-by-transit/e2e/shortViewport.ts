import { expect, type Page } from "@playwright/test";
import type { AppPage } from "./routes";

/** A short window: a 1280×1024 screen at 400% zoom, in CSS pixels. */
export const SHORT_VIEWPORT = { width: 320, height: 256 };

/**
 * Nearby with a route chosen, so the map panel also shows the vehicle picker,
 * its tallest content.
 */
export const NEARBY_WITH_ROUTE: AppPage = {
  name: "Nearby directions with a route",
  route: "nearby/directions?route=100&direction=0&from=8334",
};

/**
 * Checks that the page's content gets the window rather than a strip between
 * the header and footer, which WCAG 1.4.10 Reflow needs at 400% zoom.
 *
 * Fails if the main region scrolls on its own or its content spills out of it,
 * if the header or footer stays over the content once it's scrolled into view,
 * if the page scrolls sideways, or if the Nearby map is shorter than half the
 * window.
 */
export async function expectContentGetsWindow(page: Page) {
  const layout = await page.evaluate(() => {
    const main = document.querySelector<HTMLElement>("main.main-view")!;
    main.scrollIntoView({ block: "start" });
    const shown = (selector: string) => {
      const box = document.querySelector(selector)?.getBoundingClientRect();
      return box
        ? Math.max(0, Math.min(box.bottom, innerHeight) - Math.max(box.top, 0))
        : 0;
    };
    const map = document.querySelector(".transit-nearby-map-canvas");
    return {
      mainScrolls: main.scrollHeight - main.clientHeight,
      shellShown:
        shown(".transit-app-shell > header") +
        shown(".transit-app-shell > footer"),
      spare: innerHeight - main.getBoundingClientRect().height,
      sideways: document.documentElement.scrollWidth - innerWidth,
      mapShare: map
        ? map.getBoundingClientRect().height / innerHeight
        : undefined,
    };
  });

  expect(
    layout.mainScrolls,
    "the content scrolls in a strip between the header and footer, or spills out over them",
  ).toBeLessThanOrEqual(1);
  expect(
    layout.shellShown,
    "the header or footer stays over the content",
  ).toBeLessThanOrEqual(Math.max(0, layout.spare) + 1);
  expect(layout.sideways, "the page scrolls sideways").toBeLessThanOrEqual(0);
  if (layout.mapShare !== undefined) {
    expect(
      layout.mapShare,
      "the map is shorter than half the window",
    ).toBeGreaterThanOrEqual(0.5);
  }
}
