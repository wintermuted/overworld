import { render, screen } from "@testing-library/react";
import React from "react";
import { MemoryRouter } from "react-router-dom";
import StopInfo from "./StopInfo";

it("renders nothing without a stop", () => {
  const { container } = render(<StopInfo stopLocation={undefined} />);
  expect(container).toBeEmptyDOMElement();
});

it("shows the stop name, direction, and distance in one heading", () => {
  render(
    <MemoryRouter>
      <StopInfo
        stopLocation={{
          locid: 123,
          desc: "Main Street",
          dir: "N",
          distance: 456,
          route: [],
        }}
      />
    </MemoryRouter>,
  );
  const heading = screen.getByRole("heading");
  expect(heading).toHaveTextContent("Main Street – N · 0.3 mi away");
  expect(
    Array.from(
      heading.querySelectorAll('bdi[translate="no"]'),
      (name) => name.textContent,
    ),
  ).toEqual(["Main Street", "N"]);
});

it("leaves out the direction when the stop has none", () => {
  render(
    <MemoryRouter>
      <StopInfo
        stopLocation={{
          locid: 123,
          desc: "Main Street",
          dir: "",
          distance: 456,
          route: [],
        }}
      />
    </MemoryRouter>,
  );
  expect(screen.getByRole("heading")).toHaveTextContent(
    "Main Street · 0.3 mi away",
  );
});
