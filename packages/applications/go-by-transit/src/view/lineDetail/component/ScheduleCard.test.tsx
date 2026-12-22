import { render, screen } from "@testing-library/react";
import React from "react";
import { maxLightRail } from "../../../data/trimet/schedules/maxLightRail";
import { ScheduleCard } from "./ScheduleCard";

it("shows nothing for a line without frequent service information", () => {
  const { container } = render(<ScheduleCard routeSchedule={undefined} />);

  expect(container).toBeEmptyDOMElement();
});

it("shows a MAX line's frequent service without made-up hours", () => {
  const { container } = render(
    <ScheduleCard routeSchedule={maxLightRail[100]} />,
  );

  expect(screen.getByRole("heading", { name: "Schedule" })).toBeVisible();
  expect(
    container.querySelector(".frequent-service-indicator").textContent,
  ).toMatch(/Frequent\s*Service/);
  expect(screen.queryByText(/Hours of Operation/)).toBeNull();
  expect(screen.queryByText(/Connections/)).toBeNull();
  expect(screen.queryByText(/Areas served/)).toBeNull();
});
