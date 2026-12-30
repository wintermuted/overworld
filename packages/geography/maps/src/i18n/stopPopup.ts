import i18next from "i18next";

/** Stands in for a value while its message is translated. */
const VALUE = "\uE000";

/**
 * Builds a line of text from a translated message about one value, with the
 * value in a `<bdi translate="no">`, so browser translation leaves it alone and
 * it keeps its own direction in right-to-left text.
 *
 * @param message - Returns the translated message, with its argument in place
 *   of the value.
 * @param value - The value, such as a stop's name or a list of route numbers.
 * @returns A detached element for `Popup.setDOMContent` or a popup's line.
 */
export function messageWithValue(
  message: (value: string) => string,
  value: string,
): HTMLElement {
  const [before = "", ...after] = message(VALUE).split(VALUE);
  const content = document.createElement("span");
  content.append(before);
  for (const text of after) {
    const isolated = document.createElement("bdi");
    isolated.setAttribute("translate", "no");
    isolated.textContent = value;
    content.append(isolated, text);
  }
  return content;
}

/**
 * Builds a stop popup's line that lists the routes serving the stop, such as
 * "Routes: 100, 193". The list is joined for the language i18next shows, and
 * isolated, so it reads in order in right-to-left languages.
 *
 * @param routes - The route numbers, in the order to list them.
 * @returns A detached element to pass to {@link stopPopupContent}.
 */
export function stopRoutesLine(routes: (number | string)[]): HTMLElement {
  const language = i18next.resolvedLanguage ?? i18next.language;
  const list = new Intl.ListFormat(language, {
    type: "unit",
    style: "short",
  }).format(routes.map(String));
  const t = i18next.getFixedT(null, "maps");
  return messageWithValue(
    (value) => t("stops.routes", { routes: value }),
    list,
  );
}

/**
 * Builds the content of a stop's map popup: the stop's name, which is agency
 * data and marked `translate="no"`, then one line for each entry in `lines`.
 * Pass `lines` already translated, or leave out `name` for a popup without one.
 *
 * @param name - The stop's name, or `undefined` for none.
 * @param lines - The lines shown under the name: text, such as "Stop ID: 8334",
 *   or an element, such as {@link stopRoutesLine}'s.
 * @returns A detached element for `Popup.setDOMContent`.
 */
export function stopPopupContent(
  name: string | undefined,
  lines: (string | Node)[],
): HTMLElement {
  const content = document.createElement("div");
  if (name) {
    const title = document.createElement("strong");
    title.setAttribute("translate", "no");
    title.textContent = name;
    content.append(title);
  }
  for (const text of lines) {
    const line = document.createElement("div");
    line.append(text);
    content.append(line);
  }
  return content;
}
