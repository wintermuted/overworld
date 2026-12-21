import { TripPlannerLeg } from "./tripplanner";

export { normalizeRouteColor } from "@overworld/trimet-client";

/** Route colors for trip planner legs, keyed by {@link plannerRouteId}. */
export type PlannerRouteColors = ReadonlyMap<number, string>;
/** The color used for transit legs whose route has no known color. */
export const PLANNER_BUS_COLOR = "#1559d1";

/**
 * Returns the route ID of a trip planner leg: its internal route number, or
 * its public route number when there is no internal one. Returns `NaN` when the
 * leg has no route.
 */
export function plannerRouteId(leg: TripPlannerLeg): number {
  return leg.route?.internalNumber ?? Number(leg.route?.number);
}

/**
 * Returns the color to draw a trip planner leg with.
 *
 * @param leg - The leg to color.
 * @param colors - Known route colors. When left out, or when the leg's route
 *   isn't in it, {@link PLANNER_BUS_COLOR} is used.
 */
export function plannerTransitColor(
  leg: TripPlannerLeg,
  colors?: PlannerRouteColors,
): string {
  return colors?.get(plannerRouteId(leg)) ?? PLANNER_BUS_COLOR;
}
