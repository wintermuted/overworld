import i18next from "i18next";
import en from "../i18n/en";

/** A sidewalk feature's property that holds one of the source's codes. */
type SidewalkField = "sidewalkType" | "material" | "rampStyle";

/** The sidewalk fields in the order their popup shows them. */
const FIELDS: SidewalkField[] = ["sidewalkType", "material", "rampStyle"];

/** Stands in for a code's label while its line's message is translated. */
const VALUE = "\uE000";

/** Returns whether `code` is one of the codes a catalog group labels. */
function isCode<T extends object>(
  codes: T,
  code: string,
): code is Extract<keyof T, string> {
  return Object.hasOwn(codes, code);
}

/**
 * Returns a sidewalk field's line in the current language, with `value` in
 * place of its code's label.
 */
function fieldMessage(field: SidewalkField, value: string): string {
  const t = i18next.getFixedT(null, "maps");
  if (field === "sidewalkType") return t("places.sidewalk.type", { value });
  if (field === "material") return t("places.sidewalk.material", { value });
  return t("places.sidewalk.rampStyle", { value });
}

/**
 * Returns the label in the current language of a sidewalk field's code, or
 * `undefined` if the source's code list doesn't include it.
 */
function codeLabel(field: SidewalkField, code: string): string | undefined {
  const t = i18next.getFixedT(null, "maps");
  const { types, materials, rampStyles } = en.places.sidewalk;
  if (field === "sidewalkType")
    return isCode(types, code) ? t(`places.sidewalk.types.${code}`) : undefined;
  if (field === "material")
    return isCode(materials, code)
      ? t(`places.sidewalk.materials.${code}`)
      : undefined;
  return isCode(rampStyles, code)
    ? t(`places.sidewalk.rampStyles.${code}`)
    : undefined;
}

/**
 * Returns the lines of a sidewalk's popup that give its type, material and
 * ramp style, in that order, skipping any it doesn't have.
 *
 * A code from the source's code list shows as its label from the catalog. Any
 * other code shows as it is, in a `<span translate="no">`, so browser
 * translation leaves it alone.
 *
 * @param properties - The feature's properties, which may hold the codes.
 * @returns Detached `<p>` elements for the popup.
 */
export function sidewalkDetails(
  properties: Record<string, unknown>,
): HTMLElement[] {
  return FIELDS.flatMap((field) => {
    const code = properties[field];
    if (typeof code !== "string" || !code) return [];
    const label = codeLabel(field, code);
    const [before = "", ...after] = fieldMessage(field, VALUE).split(VALUE);
    const line = document.createElement("p");
    line.append(before);
    for (const text of after) {
      if (label) line.append(label, text);
      else {
        const value = document.createElement("span");
        value.setAttribute("translate", "no");
        value.textContent = code;
        line.append(value, text);
      }
    }
    return [line];
  });
}
