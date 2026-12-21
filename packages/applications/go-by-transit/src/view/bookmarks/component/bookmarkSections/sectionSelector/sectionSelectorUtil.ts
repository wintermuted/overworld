import { map } from "lodash";
import { StopLocation } from "../../../../../api/trimet/interfaces/types";

/**
 * Converts bookmarked stops into select options labeled with the stop's
 * location ID and description.
 *
 * @param bookmarks - The stops to convert.
 * @returns One option per stop, with the location ID as its value.
 */
export function formatStopLocations(bookmarks: StopLocation[]) {
  return map(bookmarks, (stop) => {
    return {
      color: "#FF5630",
      label: `${stop.locid}: ${stop.desc}`,
      value: stop.locid,
    };
  });
}
