import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import type { Page, Route } from "@playwright/test";

/** Where the page checks put the device, at Pioneer Courthouse Square. */
export const PORTLAND = { latitude: 45.5189, longitude: -122.6793 };

/** Sample stops, with the routes that serve them and their directions. */
const STOPS = [
  {
    locid: 8334,
    desc: "Pioneer Square South MAX Station",
    dir: "Eastbound",
    lat: 45.5185,
    lng: -122.6789,
  },
  {
    locid: 8343,
    desc: "Pioneer Square North MAX Station",
    dir: "Westbound",
    lat: 45.5192,
    lng: -122.6789,
  },
  {
    locid: 7787,
    desc: "SW 6th & Madison",
    dir: "Southbound",
    lat: 45.5165,
    lng: -122.6797,
  },
];

/** Sample routes in TriMet's route config shape, one for each mode the app groups by. */
const ROUTES = [
  {
    route: 100,
    desc: "MAX Blue Line",
    type: "R",
    routeColor: "084C8D",
    routeSortOrder: 100,
  },
  {
    route: 193,
    desc: "Portland Streetcar - NS Line",
    type: "R",
    routeColor: "84BD00",
    routeSortOrder: 193,
  },
  {
    route: 203,
    desc: "WES Commuter Rail",
    type: "R",
    routeColor: "000000",
    routeSortOrder: 203,
  },
  {
    route: 15,
    desc: "15-Belmont/NW 23rd",
    type: "B",
    routeColor: "",
    routeSortOrder: 1500,
  },
].map((route) => ({
  ...route,
  id: route.route,
  dir: [
    {
      dir: 0,
      desc: `${route.desc} to City Center`,
      stop: [STOPS[0], STOPS[2]],
    },
    { dir: 1, desc: `${route.desc} from City Center`, stop: [STOPS[1]] },
  ].map((direction) => ({
    ...direction,
    stop: direction.stop.map((stop, index) => ({
      ...stop,
      seq: (index + 1) * 100,
      tp: index === 0,
    })),
  })),
}));

/** Returns the stops TriMet's nearby-stops endpoint would list around {@link PORTLAND}. */
function nearbyStops() {
  return STOPS.map((stop) => ({
    ...stop,
    route: ROUTES.slice(0, 2).map(({ route, desc, type, routeColor }) => ({
      route,
      desc,
      type,
      routeColor,
      dir: [{ dir: 0, desc: `${desc} to City Center` }],
    })),
  }));
}

/**
 * Returns upcoming arrivals at the requested stops, a few minutes from now.
 *
 * @param stopIds - Stop location IDs from the request URL.
 */
function arrivals(stopIds: number[]) {
  const now = Date.now();
  const stops = STOPS.filter((stop) => stopIds.includes(stop.locid));
  const arrival = stops.flatMap((stop, stopIndex) =>
    ROUTES.slice(0, 2).map((route, index) => {
      const scheduled = now + (stopIndex * 2 + index + 2) * 60_000;
      return {
        id: `${stop.locid}-${route.route}`,
        locid: stop.locid,
        dir: 0,
        feet: 1200 * (index + 1),
        route: route.route,
        scheduled,
        estimated: scheduled + 60_000,
        status: "estimated",
        tripID: `trip-${route.route}`,
        vehicleID: `${route.route}01`,
        blockID: route.route * 10,
        departed: false,
        detoured: false,
        fullSign: `${route.desc} to City Center`,
        shortSign: `${route.desc.replace(/ Line$/, "")} to City Center`,
        newTrip: false,
        piece: "1",
        dropOffOnly: false,
        inCongestion: false,
      };
    }),
  );
  const location = stops.map(({ locid, desc, dir, lat, lng }) => ({
    id: locid,
    desc,
    dir,
    lat,
    lng,
    passengerCode: "E",
  }));
  return { arrival, location, detour: [], queryTime: String(now) };
}

/**
 * A TriMet trip planner response from stop 8334 to stop 7787, with two itineraries: a walk, MAX
 * and a bus, then one bus. TriMet writes the times as English 12-hour text on its own clock and
 * gives the travel modes in English, so the page checks can see them localized.
 */
const TRIP_PLAN = `<?xml version="1.0" encoding="UTF-8"?>
<response success="true" xmlns="http://maps.trimet.org/maps/model/xml">
  <from><description>Pioneer Square South MAX Station</description><stopId>8334</stopId></from>
  <to><description>SW 6th &amp; Madison</description><stopId>7787</stopId></to>
  <itineraries count="2">
    <itinerary id="1" viaRoute="MAX">
      <time-distance><startTime>1:39 PM</startTime><endTime>2:28 PM</endTime><duration>49</duration><distance>13.94</distance><numberOfTransfers>1</numberOfTransfers><walkingTime>2</walkingTime></time-distance>
      <fare><regular>2.80</regular></fare>
      <leg id="1.1" mode="Walk" order="start"><time-distance><duration>2</duration><distance>0.06</distance></time-distance><direction>north</direction><from><description>Pioneer Square South MAX Station</description><stopId>8334</stopId></from><to><description>Pioneer Square North MAX Station</description><stopId>8343</stopId></to></leg>
      <leg id="1.2" mode="Light Rail" order="start"><time-distance><startTime>1:39 PM</startTime><endTime>2:20 PM</endTime></time-distance><from><description>Pioneer Square North MAX Station</description><stopId>8343</stopId></from><to><description>Union Station</description><stopId>8230</stopId></to><route><number>MAX</number><internalNumber>100</internalNumber><name>MAX Blue Line</name><direction>west</direction></route></leg>
      <leg id="1.3" mode="Bus" order="end"><time-distance><startTime>2:22 PM</startTime><endTime>2:28 PM</endTime></time-distance><from><description>Union Station</description><stopId>8230</stopId></from><to><description>SW 6th &amp; Madison</description><stopId>7787</stopId></to><route><number>15</number><internalNumber>15</internalNumber><name>15-Belmont/NW 23rd</name></route></leg>
    </itinerary>
    <itinerary id="2" viaRoute="15">
      <time-distance><startTime>1:50 PM</startTime><endTime>2:45 PM</endTime><duration>55</duration><distance>1.2</distance><numberOfTransfers>0</numberOfTransfers></time-distance>
      <fare><regular>2.80</regular></fare>
      <leg id="2.1" mode="Bus" order="start"><time-distance><startTime>1:50 PM</startTime><endTime>2:45 PM</endTime></time-distance><from><description>Pioneer Square South MAX Station</description><stopId>8334</stopId></from><to><description>SW 6th &amp; Madison</description><stopId>7787</stopId></to><route><number>15</number><internalNumber>15</internalNumber><name>15-Belmont/NW 23rd</name></route></leg>
    </itinerary>
  </itineraries>
</response>`;

/**
 * Returns the response body for a TriMet API request.
 *
 * @param url - The request URL.
 * @returns The JSON body, or `undefined` for an endpoint the page checks don't expect.
 */
function trimetResponse(url: URL): unknown {
  const path = url.pathname;
  const routeMatch = path.match(/\/routeConfig\/json\/true\/route\/(\d+)\//i);
  if (routeMatch) {
    return {
      resultSet: {
        route: ROUTES.filter((route) => route.route === Number(routeMatch[1])),
      },
    };
  }
  if (/\/routeConfig\//i.test(path)) return { resultSet: { route: ROUTES } };
  const arrivalsMatch = path.match(
    /\/arrivals\/json\/true\/locIDs\/([\d,]+)\//i,
  );
  if (arrivalsMatch) {
    return { resultSet: arrivals(arrivalsMatch[1].split(",").map(Number)) };
  }
  if (/\/stops\//i.test(path)) {
    return {
      resultSet: { location: nearbyStops(), queryTime: String(Date.now()) },
    };
  }
  if (/\/alerts\//i.test(path))
    return { resultSet: { alert: [], queryTime: String(Date.now()) } };
  if (/\/vehicles$/i.test(path))
    return { resultSet: { vehicle: [], queryTime: Date.now() } };
}

/** A Mapbox style with only a plain background, so maps load without tiles or network access. */
const MAP_STYLE = {
  version: 8,
  name: "Page check background",
  glyphs: "mapbox://fonts/mapbox/{fontstack}/{range}.pbf",
  sources: {},
  layers: [
    {
      id: "background",
      type: "background",
      paint: { "background-color": "#e8e4d8" },
    },
  ],
};

/**
 * The app's installed Mapbox GL stylesheet, served in place of the CDN copy that `index.html`
 * links. Resolved from the app package, so Playwright must run from the repository root.
 */
const MAPBOX_CSS = readFileSync(
  createRequire(
    path.resolve("packages/applications/go-by-transit/package.json"),
  ).resolve("mapbox-gl/dist/mapbox-gl.css"),
);

/**
 * Answers a Mapbox request: the style gets {@link MAP_STYLE}, the stylesheet gets the installed
 * copy, and tiles, fonts, sprites and telemetry are refused.
 */
async function mapboxResponse(route: Route) {
  const url = new URL(route.request().url());
  if (url.pathname.endsWith("/mapbox-gl.css")) {
    return route.fulfill({ contentType: "text/css", body: MAPBOX_CSS });
  }
  if (/^\/styles\/v1\/[^/]+\/[^/]+$/.test(url.pathname))
    return route.fulfill({ json: MAP_STYLE });
  return route.abort("blockedbyclient");
}

/**
 * Makes a page's network requests deterministic: TriMet and Mapbox get sample responses, and any
 * other request that leaves the app's own origin is refused.
 *
 * @param page - The page to set up, before it navigates.
 * @param origin - The app's origin, whose requests go through unchanged.
 * @returns The URLs that were refused, filled in as the page runs, for diagnosing a page that
 *   renders differently than expected.
 */
export async function stubNetwork(page: Page, origin: string) {
  const refused: string[] = [];
  await page.route("**/*", async (route) => {
    const url = new URL(route.request().url());
    if (
      url.origin === origin ||
      url.protocol === "data:" ||
      url.protocol === "blob:"
    ) {
      return route.fallback();
    }
    if (url.hostname === "developer.trimet.org") {
      if (/\/trips\/tripplanner$/i.test(url.pathname)) {
        return route.fulfill({
          contentType: "application/xml",
          body: TRIP_PLAN,
        });
      }
      const body = trimetResponse(url);
      if (body) return route.fulfill({ json: body });
    }
    if (url.hostname === "mapbox.com" || url.hostname.endsWith(".mapbox.com"))
      return mapboxResponse(route);
    refused.push(url.href);
    return route.abort("blockedbyclient");
  });
  return refused;
}
