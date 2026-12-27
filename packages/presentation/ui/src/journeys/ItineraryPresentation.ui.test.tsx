import { vi } from "vitest";
import { createRef, useState } from "react";
import { fireEvent, render, screen, within } from "@testing-library/react";
import type { TripPlannerItinerary } from "@overworld/trimet-client";
import {
  ItineraryDetails,
  JourneyDirections,
  PlannerDisclosure,
  TripOptionSummary,
  TripOptionPicker,
  transferCount,
} from "../journeys";
import { TimeDisplayProvider } from "../TimeDisplay";
import { storeTimeFormat } from "../timePreferences";

const itinerary: TripPlannerItinerary = {
  partial: true,
  startTime: "10:00 am",
  endTime: "10:30 am",
  duration: 30,
  numberOfTransfers: 0,
  legs: [
    {
      mode: "Walk",
      from: { description: "Home" },
      to: { description: "Station" },
      partial: false,
    },
    {
      mode: "Bus",
      route: { number: "15" },
      direction: "Downtown",
      partial: false,
      from: { stopId: 101, description: "Station" },
      to: { stopId: 202, description: "Central" },
    },
  ],
};

it("forwards trip preview and selection events, ignores touch hover, and keeps the current-option ref", () => {
  const hover = vi.fn(),
    focus = vi.fn(),
    select = vi.fn(),
    collapse = vi.fn();
  const current = createRef<HTMLButtonElement>();
  render(
    <TripOptionPicker
      itineraries={[itinerary, { ...itinerary, id: "other" }]}
      selectedIndex={0}
      editing
      onSelect={select}
      onHover={hover}
      onFocus={focus}
      onCollapse={collapse}
      currentOptionRef={current}
    />,
  );
  const options = within(
    screen.getByRole("list", { name: "Available trips" }),
  ).getAllByRole("button");
  expect(current.current).toBe(options[0]);
  expect(options[0]).toHaveAttribute("aria-current", "true");
  const touch = new Event("pointerover", { bubbles: true });
  Object.defineProperty(touch, "pointerType", { value: "touch" });
  fireEvent(options[1], touch);
  expect(hover).not.toHaveBeenCalled();
  const mouse = new Event("pointerover", { bubbles: true });
  Object.defineProperty(mouse, "pointerType", { value: "mouse" });
  fireEvent(options[1], mouse);
  expect(hover).toHaveBeenCalledWith(1);
  fireEvent.focus(options[1]);
  expect(focus).toHaveBeenCalledWith(1);
  fireEvent.blur(options[1]);
  expect(focus).toHaveBeenLastCalledWith(undefined);
  fireEvent.click(options[1]);
  expect(select).toHaveBeenCalledWith(1);
  fireEvent.click(screen.getByRole("button", { name: "Choose a trip" }));
  expect(collapse).toHaveBeenCalledOnce();
});

it("supports controlled confirmed/edit/cancel states and supplied summary metrics without changing selection", () => {
  const editRef = createRef<HTMLButtonElement>(),
    select = vi.fn();
  function Harness() {
    const [editing, setEditing] = useState(false);
    return (
      <TripOptionPicker
        itineraries={[{ ...itinerary, distance: 1.25, fare: 2.8 }]}
        selectedIndex={0}
        editing={editing}
        onEdit={() => setEditing(true)}
        onCancel={() => setEditing(false)}
        editButtonRef={editRef}
        onSelect={select}
      />
    );
  }
  const { rerender } = render(<Harness />);
  expect(
    screen.getByText(
      (_, element) =>
        element?.tagName === "P" &&
        element.textContent ===
          "30 min · 0 transfers · 1.3 mi · $2.80 regular fare",
    ),
  ).toBeInTheDocument();
  expect(
    screen.queryByRole("list", { name: "Available trips" }),
  ).not.toBeInTheDocument();
  expect(editRef.current).toBe(
    screen.getByRole("button", { name: "Edit trip" }),
  );
  fireEvent.click(editRef.current);
  expect(
    screen.getByRole("list", { name: "Available trips" }),
  ).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
  expect(
    screen.queryByRole("list", { name: "Available trips" }),
  ).not.toBeInTheDocument();
  expect(select).not.toHaveBeenCalled();
  rerender(
    <TripOptionPicker itineraries={[]} selectedIndex={-1} onSelect={select} />,
  );
  expect(screen.getByRole("status")).toHaveTextContent("No trips available.");
});

describe("router-free journey presentation", () => {
  it("adapts the published disclosure without losing edit refs, mounted fields, or cleanup timing", () => {
    const editRef = createRef<HTMLButtonElement>();
    const edit = vi.fn();
    const collapse = vi.fn(() => expect(panel).not.toHaveAttribute("hidden"));
    render(
      <PlannerDisclosure
        title="Plan a trip"
        headingId="planner-heading"
        onCollapse={collapse}
        edit={{ label: "Edit stops", buttonRef: editRef, onClick: edit }}
      >
        <input aria-label="From" defaultValue="Central" />
      </PlannerDisclosure>,
    );
    const trigger = screen.getByRole("button", { name: "Plan a trip" });
    const panel = document.getElementById(
      trigger.getAttribute("aria-controls"),
    );
    expect(trigger).toHaveClass("wm-action-disclosure-trigger");
    expect(screen.getByRole("heading", { level: 2 })).toHaveAttribute(
      "id",
      "planner-heading",
    );
    expect(editRef.current).toBe(
      screen.getByRole("button", { name: "Edit stops" }),
    );
    fireEvent.change(screen.getByRole("textbox", { name: "From" }), {
      target: { value: "Home" },
    });
    fireEvent.click(trigger);
    expect(collapse).toHaveBeenCalledTimes(1);
    expect(panel).toHaveAttribute("hidden");
    fireEvent.click(editRef.current);
    expect(edit).toHaveBeenCalledTimes(1);
    expect(panel).not.toHaveAttribute("hidden");
    expect(screen.getByRole("textbox", { name: "From" })).toHaveValue("Home");
  });

  it("renders planned directions with supplied transit colors, stop semantics, and focusable headings", () => {
    const heading = createRef<HTMLHeadingElement>();
    const { container } = render(
      <JourneyDirections
        itinerary={itinerary}
        headingRef={heading}
        transitColor={() => "#123456"}
      />,
    );
    expect(
      screen.getByText("Planned times from TriMet, not live updates."),
    ).toBeInTheDocument();
    expect(
      within(screen.getByRole("list", { name: "Journey steps" })).getByText(
        "Board at",
      ),
    ).toBeInTheDocument();
    expect(screen.getByText("\u2068Central\u2069 (202)")).toBeInTheDocument();
    expect(container.querySelector('[data-icon="bus"]')).toHaveStyle({
      color: "#123456",
    });
    expect(heading.current).toHaveAttribute("tabindex", "-1");
    expect(screen.queryByRole("link")).not.toBeInTheDocument();
  });

  it("forwards keyboard highlights and clears them when collapsing without forwarding touch hover", () => {
    const hover = vi.fn(),
      focus = vi.fn();
    const { container } = render(
      <ItineraryDetails
        itinerary={itinerary}
        index={0}
        highlight={{ leg: 1, onHover: hover, onFocus: focus }}
      />,
    );
    expect(screen.getByRole("status")).toHaveTextContent(
      "Some details were missing",
    );
    const leg = container.querySelector(".transit-planner-leg--highlighted");
    fireEvent.focus(leg);
    expect(focus).toHaveBeenCalledWith(1);
    const touch = new Event("pointerover", { bubbles: true });
    Object.defineProperty(touch, "pointerType", { value: "touch" });
    fireEvent(leg, touch);
    expect(hover).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Directions" }));
    expect(hover).toHaveBeenCalledWith();
    expect(focus).toHaveBeenLastCalledWith();
    expect(screen.getByRole("button", { name: "Directions" })).toHaveAttribute(
      "aria-expanded",
      "false",
    );
  });

  it("retains leg order and explicit incomplete-data text in option summaries", () => {
    const { container, rerender } = render(
      <TripOptionSummary
        itinerary={itinerary}
        index={1}
        current
        transitColor={() => "#123456"}
      />,
    );
    expect(
      [...container.querySelectorAll(".transit-planner-option-leg > span")].map(
        (node) => node.textContent,
      ),
    ).toEqual(["Walk", "Bus 15"]);
    expect(screen.getByText(/Option 2/)).toHaveTextContent(
      "0 transfers · Current trip",
    );
    rerender(
      <TripOptionSummary
        itinerary={{ partial: true, legs: [] }}
        index={0}
        current={false}
      />,
    );
    expect(screen.getByText("Times unavailable")).toBeInTheDocument();
    expect(screen.getByText("Route details unavailable")).toBeInTheDocument();
    expect(screen.getByText("Option 1")).toBeInTheDocument();
  });

  it("counts transfers the same way in the trip options, the chosen trip and the directions", () => {
    // TriMet gives no count, and one leg has no mode.
    const trip: TripPlannerItinerary = {
      partial: false,
      legs: [
        { mode: "Walk", partial: false },
        { mode: "Bus", route: { number: "15" }, partial: false },
        { route: { number: "20" }, partial: false },
        { mode: "Walk", partial: false },
      ],
    };
    expect(transferCount(trip)).toBe(1);
    const { unmount } = render(
      <TripOptionSummary itinerary={trip} index={0} current={false} />,
    );
    expect(screen.getByText(/Option 1/)).toHaveTextContent(
      "Option 1 · 1 transfer",
    );
    unmount();
    render(
      <TripOptionPicker
        itineraries={[trip]}
        selectedIndex={0}
        onSelect={vi.fn()}
      />,
    );
    expect(screen.getByText(/transfer/)).toHaveTextContent("1 transfer");
    render(<ItineraryDetails itinerary={trip} index={0} />);
    expect(screen.getAllByText("Transfer")).toHaveLength(1);
    expect(transferCount({ partial: true, legs: [] })).toBeUndefined();
  });

  it("formats planned times with the time display settings and translates travel modes", () => {
    storeTimeFormat("24h");
    try {
      const { container } = render(
        <TimeDisplayProvider deviceTimeZone="America/Los_Angeles">
          <ItineraryDetails
            itinerary={{
              date: "12/23/2026",
              startTime: "1:39 PM",
              endTime: "2:20 PM",
              partial: false,
              legs: [
                {
                  mode: "Light Rail",
                  route: { number: "MAX", name: "MAX Blue Line" },
                  startTime: "1:39 PM",
                  endTime: "2:20 PM",
                  partial: false,
                },
              ],
            }}
            index={0}
          />
        </TimeDisplayProvider>,
      );
      const leg = container.querySelector(".transit-planner-leg");
      expect(leg).toHaveTextContent("Light rail · MAX Blue Line");
      expect(leg).toHaveTextContent("13:39–14:20");
      expect(
        [...leg.querySelectorAll('[translate="no"]')].map(
          (element) => element.textContent,
        ),
      ).toEqual(["MAX Blue Line"]);
    } finally {
      localStorage.clear();
    }
  });

  it("translates TriMet's direction values and keeps other directions as TriMet wrote them", () => {
    const legs: TripPlannerItinerary["legs"] = [
      {
        mode: "Walk",
        direction: "north",
        from: { description: "Home" },
        to: { description: "Station" },
        partial: false,
      },
      {
        mode: "Light Rail",
        route: { number: "MAX", name: "MAX Blue Line", direction: "4" },
        from: { description: "Station" },
        to: { description: "Central" },
        partial: false,
      },
      {
        mode: "Bus",
        route: { number: "15" },
        direction: "Downtown",
        from: { description: "Central" },
        to: { description: "Park" },
        partial: false,
      },
      {
        mode: "Bus",
        route: { number: "20" },
        direction: "dest",
        from: { description: "Park" },
        to: { description: "Home" },
        partial: false,
      },
    ];
    const { container, unmount } = render(
      <JourneyDirections
        itinerary={{ partial: false, legs }}
        headingRef={createRef()}
      />,
    );
    const steps = container.querySelectorAll(".transit-planner-leg");
    expect(steps[1]).toHaveTextContent("Direction: West");
    expect(steps[1].querySelector('[translate="no"]')).toHaveTextContent(
      "MAX Blue Line",
    );
    expect(steps[2]).toHaveTextContent("Direction: Downtown");
    expect(
      [...steps[2].querySelectorAll('[translate="no"]')].map(
        (element) => element.textContent,
      ),
    ).toContain("Downtown");
    expect(steps[3]).not.toHaveTextContent("Direction");
    unmount();

    const details = render(
      <ItineraryDetails itinerary={{ partial: false, legs }} index={0} />,
    ).container.querySelectorAll(".transit-planner-leg");
    expect(details[0]).toHaveTextContent("Walk · North");
    expect(
      [...details[0].querySelectorAll('[translate="no"]')].map(
        (element) => element.textContent,
      ),
    ).not.toContain("North");
    expect(details[2]).toHaveTextContent("· Downtown");
    expect(details[3]).not.toHaveTextContent("dest");
  });
});
