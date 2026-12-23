import type { Page } from "@playwright/test";

/**
 * WCAG 1.4.12 Text Spacing's minimums: line height 1.5, paragraph spacing 2,
 * letter spacing 0.12 and word spacing 0.16 times the font size.
 */
const TEXT_SPACING = `
* {
  line-height: 1.5 !important;
  letter-spacing: 0.12em !important;
  word-spacing: 0.16em !important;
}
p {
  margin-block-end: 2em !important;
}`;

/** Applies WCAG's text spacing to every element on the page. */
export async function applyTextSpacing(page: Page) {
  await page.addStyleTag({ content: TEXT_SPACING });
}

/**
 * Returns the text of each element matching `selector` whose content doesn't
 * fit its box, such as text cut off with an ellipsis. Empty when all of it
 * shows.
 */
export function cutOffText(page: Page, selector: string) {
  return page
    .locator(selector)
    .evaluateAll((elements) =>
      elements
        .filter(
          (element) =>
            element.scrollWidth > element.clientWidth + 1 ||
            element.scrollHeight > element.clientHeight + 1,
        )
        .map((element) => element.textContent),
    );
}
