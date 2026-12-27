import React from "react";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router";
import { fetchStoredRouteBookmarks } from "@overworld/bookmarks";
import { BookmarksProvider } from "../../../../state/bookmarks/BookmarksProvider";
import RouteStopInfo from "./RouteStopInfo";

const route = { route: 54, desc: "Beaverton-Hillsdale Hwy", type: "B" };

function renderRouteStopInfo() {
  render(
    <MemoryRouter>
      <BookmarksProvider>
        <RouteStopInfo
          stopLocation={{
            id: 368,
            locid: 368,
            desc: "SW Broadway & Main",
            dir: "Eastbound",
            lat: 45.52,
            lng: -122.68,
          }}
          route={route}
          direction={1}
          showFromLabel={false}
        />
      </BookmarksProvider>
    </MemoryRouter>,
  );
}

beforeEach(() => localStorage.clear());

it("bookmarks the route and removes the bookmark", async () => {
  const user = userEvent.setup();
  renderRouteStopInfo();

  const button = screen.getByRole("button", { name: "Bookmark this route" });
  expect(button).toHaveAttribute("aria-pressed", "false");
  await user.click(button);

  expect(fetchStoredRouteBookmarks()).toEqual({ 54: route });
  expect(
    screen.getByRole("button", { name: "Remove this route's bookmark" }),
  ).toHaveAttribute("aria-pressed", "true");

  await user.click(
    screen.getByRole("button", { name: "Remove this route's bookmark" }),
  );
  expect(fetchStoredRouteBookmarks()).toEqual({});
  expect(
    screen.getByRole("button", { name: "Bookmark this route" }),
  ).toHaveAttribute("aria-pressed", "false");
});

it("shows a route that is already bookmarked as saved", () => {
  localStorage.setItem(
    "ROUTE_BOOKMARKS_V1",
    JSON.stringify({ version: 1, routes: { 54: route } }),
  );
  renderRouteStopInfo();

  expect(
    screen.getByRole("button", { name: "Remove this route's bookmark" }),
  ).toHaveAttribute("aria-pressed", "true");
});
