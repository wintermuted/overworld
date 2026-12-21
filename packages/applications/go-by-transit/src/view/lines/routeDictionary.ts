import { mapKeys } from "lodash";
import { TrimetRoute } from "../../api/trimet/interfaces/routes";

/** TriMet routes keyed by route ID. */
export interface RouteDataDictionary {
  /** The route with this route ID. */
  [id: number]: TrimetRoute;
}

/** Returns a dictionary of routes keyed by route ID. */
export function createRoutesDictionary(
  routes: TrimetRoute[],
): RouteDataDictionary {
  return mapKeys(routes, (route: TrimetRoute) => route.id);
}
