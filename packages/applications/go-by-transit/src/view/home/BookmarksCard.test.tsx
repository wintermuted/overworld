import { vi } from "vitest";
import React, { act } from "react";
import { createRoot, Root } from "react-dom/client";
import { MemoryRouter } from "react-router-dom";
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
});
