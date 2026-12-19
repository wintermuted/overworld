import { useWalkingEstimates as useEstimates } from "@overworld/routing/react";
import type { WalkingEstimateInput } from "@overworld/routing/react";
import { getWalkingEstimates } from "../../../api/mapbox/walking";

/**
 * Returns walking distance and time estimates from a location to each stop,
 * loaded from Mapbox.
 *
 * @param origin - The starting location, as `[lng, lat]`.
 * @param stops - The stops to estimate walks to. Each needs a `locid`.
 * @param enabled - Whether to load estimates.
 * @returns The status, the estimates keyed by stop ID, any error message and
 *   a `refresh` function.
 */
export default function useWalkingEstimates(
  origin: number[],
  stops: WalkingEstimateInput[],
  enabled: boolean
) {
  return useEstimates(origin, stops, enabled, getWalkingEstimates);
}
