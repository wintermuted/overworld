import type { StopData, TrimetRoute } from "./index";
import { processRoutes } from "./index";

const route = (id: number, dir: number): TrimetRoute => ({
  desc: `Route ${id}`,
  route: id,
  type: "B",
  dir: [{ desc: `Direction ${dir}`, dir }],
});

it("groups the routes of the other stops when a stop has no route list", () => {
  const stops: StopData = {
    queryTime: "",
    location: [
      {
        desc: "Served",
        dir: "Eastbound",
        lat: 45,
        lng: -122,
        locid: 1,
        route: [route(15, 0)],
      },
      { desc: "Unserved", dir: "Westbound", lat: 45, lng: -122, locid: 2 },
      {
        desc: "Served too",
        dir: "Westbound",
        lat: 45,
        lng: -122,
        locid: 3,
        route: [route(15, 1), route(20, 0)],
      },
    ],
  };

  expect(processRoutes(stops)).toEqual({
    15: [route(15, 0), route(15, 1)],
    20: [route(20, 0)],
  });
});
