import i18next from "i18next";
import type { TripPlannerItinerary } from "@overworld/trimet-client";

/** Something a rider does at a trip plan stop: board or get off a route. */
export interface StopAction {
  /** Whether the rider gets off here, rather than boards. */
  exit: boolean;
  /** The route name, number or mode. Leave it out when the leg names none. */
  route?: string;
}

/**
 * Returns the stops where an itinerary boards or leaves a vehicle, once each,
 * with what the rider does at each. Stops with no id or invalid coordinates
 * are left out.
 */
export function itineraryStops(itinerary: TripPlannerItinerary) {
  const stops = new Map<
    number,
    {
      id: number;
      name?: string;
      point: [number, number];
      actions: Map<string, StopAction>;
      board: boolean;
      exit: boolean;
    }
  >();
  for (const leg of itinerary.legs) {
    if (leg.mode?.toLowerCase() === "walk") continue;
    for (const [action, stop] of [
      ["board", leg.from],
      ["exit", leg.to],
    ] as const) {
      if (
        !stop?.stopId ||
        !Number.isFinite(stop.lon) ||
        !Number.isFinite(stop.lat) ||
        Math.abs(stop.lon) > 180 ||
        Math.abs(stop.lat) > 90
      )
        continue;
      if (!stops.has(stop.stopId)) {
        stops.set(stop.stopId, {
          id: stop.stopId,
          name: stop.description || undefined,
          point: [stop.lon, stop.lat],
          actions: new Map(),
          board: false,
          exit: false,
        });
      }
      const marker = stops.get(stop.stopId);
      marker[action] = true;
      const route =
        String(leg.route?.name || leg.route?.number || leg.mode || "") ||
        undefined;
      marker.actions.set(`${action}:${route ?? ""}`, {
        exit: action === "exit",
        route,
      });
    }
  }
  return Array.from(stops.values());
}

/** Returns what a rider does at a stop, such as "Board: 12", in the app's language. */
export function actionText({ exit, route }: StopAction) {
  const t = i18next.getFixedT(null, "maps");
  if (route === undefined)
    return exit ? t("planner.getOff") : t("planner.board");
  return exit
    ? t("planner.getOffRoute", { route })
    : t("planner.boardRoute", { route });
}
