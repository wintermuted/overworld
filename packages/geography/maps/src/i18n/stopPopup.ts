/**
 * Builds the content of a stop's map popup: the stop's name, which is agency
 * data and marked `translate="no"`, then one line for each entry in `lines`.
 * Pass `lines` already translated, or leave out `name` for a popup without one.
 *
 * @param name - The stop's name, or `undefined` for none.
 * @param lines - The lines shown under the name, such as "Stop ID: 8334".
 * @returns A detached element for `Popup.setDOMContent`.
 */
export function stopPopupContent(
  name: string | undefined,
  lines: string[],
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
    line.textContent = text;
    content.append(line);
  }
  return content;
}
