import i18next from "i18next";

/**
 * Shows the close button mapbox-gl adds beside a popup's content to
 * assistive technology, with a name from the `maps` catalog.
 *
 * mapbox-gl 3.8 creates the button with `aria-hidden="true"`, though it can
 * take focus, and names it "Close popup" in English. It creates a new button
 * each time the popup's content is set, so call this right after every
 * `setDOMContent`, before the popup opens and focus can reach the button.
 * Does nothing when the popup has no close button.
 *
 * @param content - The node just passed to the popup's `setDOMContent`.
 */
export function exposePopupCloseButton(content: Node) {
  const button = content.parentElement?.querySelector(
    ":scope > .mapboxgl-popup-close-button",
  );
  if (!button) return;
  button.removeAttribute("aria-hidden");
  button.setAttribute(
    "aria-label",
    i18next.getFixedT(null, "maps")("popup.close"),
  );
}
