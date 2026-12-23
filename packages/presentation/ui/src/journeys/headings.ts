import type { UiTranslate } from "../timeUtils";

/**
 * Returns the catalog's phrase for one of TriMet's direction values, such as
 * "West" for `"west"` or its code `"4"`.
 *
 * TriMet's trip planner gives a walking leg's and a route's direction as a
 * `DirType` (http://maps.trimet.org/maps/model/xml/TypeDefs.xsd): a word from
 * a fixed list, or its code from 1 to 15.
 *
 * @param t - Translates `ui` keys.
 * @param direction - The direction as TriMet writes it.
 * @returns The translated phrase; `null` for `dest` and `name`, which say the
 *   route's destination or name gives its direction and have no phrase of
 *   their own; or `undefined` for a value the catalog doesn't know.
 */
export function headingName(
  t: UiTranslate,
  direction: string,
): string | null | undefined {
  switch (direction.trim().toLowerCase()) {
    case "north":
    case "1":
      return t("journeys.headings.north");
    case "south":
    case "2":
      return t("journeys.headings.south");
    case "east":
    case "3":
      return t("journeys.headings.east");
    case "west":
    case "4":
      return t("journeys.headings.west");
    case "sw":
    case "5":
      return t("journeys.headings.southwest");
    case "se":
    case "6":
      return t("journeys.headings.southeast");
    case "nw":
    case "7":
      return t("journeys.headings.northwest");
    case "ne":
    case "8":
      return t("journeys.headings.northeast");
    case "in":
    case "9":
      return t("journeys.headings.inbound");
    case "out":
    case "10":
      return t("journeys.headings.outbound");
    case "circ":
    case "11":
      return t("journeys.headings.circular");
    case "clockwise":
    case "13":
      return t("journeys.headings.clockwise");
    case "counterclock":
    case "14":
      return t("journeys.headings.counterclockwise");
    case "dest":
    case "12":
    case "name":
    case "15":
      return null;
    default:
      return undefined;
  }
}
