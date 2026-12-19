import React from "react";
import { DeparturePicker } from "@overworld/ui";
import { Arrival } from "../../../../api/trimet/interfaces/arrivals";

/** Props for {@link DeparturesCard}. */
interface DeparturesCardParams {
  /** The departures to list. */
  filteredArrivals: Arrival[];
  /** The departure shown as selected, if any. */
  selectedArrival: Arrival;
  /** Called when the user picks a departure, with that departure. */
  onSelect: (arrival: Arrival) => void;
}

/** Lets the user pick one of a list of departures. Shows nothing when empty. */
export function DeparturesCard({
  filteredArrivals,
  selectedArrival,
  onSelect,
}: DeparturesCardParams) {
  return (
    <DeparturePicker
      departures={filteredArrivals}
      selectedId={selectedArrival?.id}
      onSelect={onSelect}
      emptyContent={null}
    />
  );
}
