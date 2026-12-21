/**
 * Wraps text that isn't translated, such as an organization's name, in HTML
 * that tells translation tools to leave it alone. For HTML strings such as
 * Mapbox source attributions; `text` must already be safe HTML.
 */
export const untranslated = (text: string) =>
  `<span translate="no">${text}</span>`;
