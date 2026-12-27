import { vi } from "vitest";
import React, { act } from "react";
import { createRoot, Root } from "react-dom/client";
import { MemoryRouter } from "react-router";
import { getNearbyStops } from "../../api/trimet/stops";
import BookmarksCard from "./BookmarksCard";

vi.mock("../../api/trimet/stops");

describe("BookmarksCard", () => {
  let container: HTMLDivElement;
  let root: Root;

  beforeEach(() => {
    container = document.createElement("div");
    document.body.appendChild(container);
    root = createRoot(container);
  });
  afterEach(() => {
    act(() => root.unmount());
    container.remove();
  });

  it("shows a bookmark when a stop near it has no route list", async () => {
    vi.mocked(getNearbyStops).mockResolvedValue({
      queryTime: "",
      location: [
        { desc: "Unserved", dir: "Eastbound", lat: 45, lng: -122, id: 1 },
        {
          desc: "Served",
          dir: "Westbound",
          lat: 45,
          lng: -122,
          id: 2,
          route: [
            {
              desc: "15-Belmont/NW 23rd",
              dir: [{ desc: "To Gateway", dir: 0 }],
              route: 15,
              type: "B",
            },
          ],
        },
      ],
    });

    await act(async () =>
      root.render(
        <MemoryRouter>
          <BookmarksCard
            bookmarks={{
              2: { desc: "Served", dir: "Westbound", lat: 45, lng: -122 },
            }}
          />
        </MemoryRouter>,
      ),
    );

    expect(container.querySelector('a[href="/stop/2"]')?.textContent).toBe(
      "Served",
    );
    expect(container.querySelector('a[href="/lines/15"]')).not.toBeNull();
  });

  const bookmarks = {
    1: { desc: "First", dir: "Eastbound", lat: 45.1, lng: -122 },
    2: { desc: "Second", dir: "Westbound", lat: 45.2, lng: -122 },
  };
  const show = (shown: Partial<typeof bookmarks>) =>
    act(async () =>
      root.render(
        <MemoryRouter>
          <BookmarksCard bookmarks={shown} />
        </MemoryRouter>,
      ),
    );

  it("keeps each stop's own routes when the bookmarks change", async () => {
    vi.mocked(getNearbyStops).mockImplementation(async ({ coords }) => {
      const route = Math.round((coords.latitude - 45) * 100);
      return {
        queryTime: "",
        location: [
          {
            desc: "Stop",
            dir: "",
            lat: coords.latitude,
            lng: coords.longitude,
            id: route,
            route: [{ desc: `Route ${route}`, dir: [], route, type: "B" }],
          },
        ],
      };
    });
    await show(bookmarks);
    expect(container.querySelector('a[href="/lines/10"]')).not.toBeNull();

    await show({ 2: bookmarks[2] });
    expect(container.querySelector('a[href="/lines/10"]')).toBeNull();
    expect(container.querySelector('a[href="/lines/20"]')).not.toBeNull();

    await show({ 2: { ...bookmarks[2], lat: 45.3 } });
    expect(container.querySelector('a[href="/lines/20"]')).toBeNull();
    expect(container.querySelector('a[href="/lines/30"]')).not.toBeNull();
  });

  it("still lists a stop when its routes can't be loaded", async () => {
    const unhandled = vi.fn();
    process.on("unhandledRejection", unhandled);
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    try {
      vi.mocked(getNearbyStops).mockRejectedValue(new Error("network"));
      await show({ 1: bookmarks[1] });
      await new Promise((resolve) => setTimeout(resolve));
      expect(container.querySelector('a[href="/stop/1"]')).not.toBeNull();
      expect(unhandled).not.toHaveBeenCalled();
    } finally {
      process.off("unhandledRejection", unhandled);
      warn.mockRestore();
    }
  });
});
