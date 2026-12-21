import { arrivalsFixtureData } from "./fixture";
import { ArrivalData } from "./interfaces/arrivals";
import { TrimetClientOptions } from "./options";
import { getTrimetData } from "./util";

/**
 * Fetches the upcoming arrivals at one or more stops, with the vehicles' positions.
 *
 * `stopLocationIds` is a comma-separated list of stop location IDs, such as `123,456,789`, and
 * `minutes` is how far ahead to look, in minutes. TriMet returns at most four arrivals for each
 * route at each stop. Returns fixture data instead of making a request when `useFixtures` is set.
 *
 * @returns The arrivals result set.
 */
export async function getArrivals(
  stopLocationIds: string, // should be an ',' joined string of stop location ids like 123,456,789
  minutes: number,
  { baseUrl, appId, useFixtures }: TrimetClientOptions,
): Promise<ArrivalData> {
  if (useFixtures) {
    return arrivalsFixtureData();
  }

  const request = `${baseUrl}V2/arrivals/json/true/locIDs/${stopLocationIds}/arrivals/4/showPosition/true/minutes/${minutes}/appID/${appId}`;

  return getTrimetData<ArrivalData>(request);
}
