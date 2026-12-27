import { map } from "lodash";
import { StopLocation } from "../../../../../api/trimet/interfaces/types";

/**
 * Converts bookmarked stops into select options labeled with the stop's
 * location ID and description.
 *
 * @param bookmarks - The stops to convert.
 * @returns One option per stop, with the location ID as its value: the stop's
 *   `locid`, or its `id` when it has no `locid`, as for stops bookmarked from
 *   their own page.
 */
export function formatStopLocations(bookmarks: StopLocation[]) {
  return map(bookmarks, (stop) => {
    const locationId = stop.locid ? stop.locid : stop.id;
    return {
      color: "#FF5630",
      label: `${locationId}: ${stop.desc}`,
      value: locationId,
    };
  });
}

/** An option of the stop picker, made by {@link formatStopLocations}. */
export type StopOption = ReturnType<typeof formatStopLocations>[number];
