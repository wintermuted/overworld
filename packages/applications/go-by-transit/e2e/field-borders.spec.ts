import { expect, test, type Page } from "@playwright/test";
import { PORTLAND, stubNetwork } from "./network";
import { PAGES } from "./routes";

test.use({ geolocation: PORTLAND, permissions: ["geolocation"] });

/** A field's border colour and its contrast against what's around it. */
interface FieldBorder {
  /** The field's tag, id and accessible label or class, for messages. */
  field: string;
  /** Whether the field is a MultiSelect's control. */
  multiSelect: boolean;
  /** The border's computed style, such as `solid`. */
  style: string;
  /** The border's width in CSS pixels. */
  width: number;
  /** The border's contrast against the surface the field sits on. */
  outside: number;
  /** The border's contrast against the field's own fill. */
  inside: number;
}

/**
 * Returns the border of every visible text field, select and MultiSelect
 * control on the page. Translucent backgrounds are blended over what's
 * behind them, down to the first opaque one or the page's background.
 */
function fieldBorders(page: Page): Promise<FieldBorder[]> {
  return page.evaluate(() => {
    // Any CSS colour, such as the color(srgb …) a color-mix() computes to,
    // drawn to one pixel and read back as sRGB and alpha.
    const context = document
      .createElement("canvas")
      .getContext("2d", { willReadFrequently: true })!;
    const paint = (value: string) => {
      context.clearRect(0, 0, 1, 1);
      context.fillStyle = value;
      context.fillRect(0, 0, 1, 1);
      const [r, g, b, a] = context.getImageData(0, 0, 1, 1).data;
      return [r, g, b, a / 255];
    };
    const surface = (from: Element | null) => {
      const layers: number[][] = [];
      for (let node = from; node; node = node.parentElement) {
        const colour = paint(getComputedStyle(node).backgroundColor);
        if (colour[3] > 0) layers.unshift(colour);
        if (colour[3] >= 1) break;
      }
      const page = getComputedStyle(document.documentElement).getPropertyValue(
        "--wm-color-bg",
      );
      return layers.reduce(
        (below, [r, g, b, a]) =>
          [r, g, b].map((channel, i) => channel * a + below[i] * (1 - a)),
        paint(page).slice(0, 3),
      );
    };
    const luminance = (rgb: number[]) => {
      const [r, g, b] = rgb.map((channel) => {
        const v = channel / 255;
        return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
      });
      return 0.2126 * r + 0.7152 * g + 0.0722 * b;
    };
    const contrast = (a: number[], b: number[]) => {
      const [lighter, darker] = [luminance(a), luminance(b)].sort(
        (x, y) => y - x,
      );
      return (lighter + 0.05) / (darker + 0.05);
    };
    const notFields =
      /^(checkbox|radio|range|color|hidden|button|submit|reset|file|image)$/;
    return [
      ...document.querySelectorAll(
        'input, select, textarea, .wm-search-select [class*="-control"]',
      ),
    ]
      .filter((field) => {
        // A MultiSelect's text input sits inside its control's border.
        if (
          field instanceof HTMLInputElement &&
          (notFields.test(field.type) || field.closest(".wm-search-select"))
        ) {
          return false;
        }
        const { width, height } = field.getBoundingClientRect();
        return (
          width > 0 &&
          height > 0 &&
          getComputedStyle(field).visibility !== "hidden"
        );
      })
      .map((field) => {
        const style = getComputedStyle(field);
        const border = paint(style.borderTopColor).slice(0, 3);
        const label =
          field.getAttribute("aria-label") ??
          field.getAttribute("placeholder") ??
          field.getAttribute("class");
        return {
          field: `${field.tagName.toLowerCase()}#${field.id} (${label})`,
          multiSelect: !field.matches("input, select, textarea"),
          style: style.borderTopStyle,
          width: parseFloat(style.borderTopWidth),
          outside: contrast(border, surface(field.parentElement)),
          inside: contrast(border, surface(field)),
        };
      });
  });
}

// The pages with the fields the accessibility session pass found: the
// header's "Search all places" on every page, the home page's and stop
// catalog's stop searches, the trip planner's From and To (MultiSelect), the
// Nearby radius and vehicle selects, the Places search and category select,
// and the Bookmarks shortcut selects and collection name.
const FIELD_PAGES = [
  "Home",
  "Stop catalog",
  "Trip planner",
  "Nearby",
  "Nearby places",
  "Bookmarks",
];

for (const { name, route } of PAGES.filter((page) =>
  FIELD_PAGES.includes(page.name),
)) {
  test(`${name}'s fields have borders of 3:1 or more`, async ({
    page,
    baseURL,
  }) => {
    await stubNetwork(page, new URL(baseURL!).origin);
    await page.goto(route);
    await page.waitForLoadState("networkidle");
    const fields = await fieldBorders(page);
    expect(fields.length, "fields measured").toBeGreaterThan(0);
    if (name === "Trip planner") {
      expect(
        fields.filter(({ multiSelect }) => multiSelect),
        "From and To",
      ).toHaveLength(2);
    }
    for (const { field, style, width, outside, inside } of fields) {
      expect(style, field).toBe("solid");
      expect(width, field).toBeGreaterThanOrEqual(1);
      expect(outside, `${field} against the page`).toBeGreaterThanOrEqual(3);
      expect(inside, `${field} against its fill`).toBeGreaterThanOrEqual(3);
    }
  });
}
