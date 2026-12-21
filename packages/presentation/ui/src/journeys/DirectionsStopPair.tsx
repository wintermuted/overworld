import React from "react";
import FontAwesome from "react-fontawesome";
import "./ItineraryPresentation.scss";

/**
 * Shows the marker for the start of a trip leg, or a map pin for its end when
 * `field` is `"to"`. Hidden from screen readers.
 */
export function EndpointMarker({ field }: { field: "from" | "to" }) {
  return (
    <span
      className={`transit-planner-endpoint-marker transit-planner-endpoint-marker--${field}`}
      aria-hidden="true"
    >
      {field === "to" && <FontAwesome name="map-marker" />}
    </span>
  );
}

/**
 * Shows the start (`from`) and end (`to`) of a trip leg one above the other,
 * each with an {@link EndpointMarker}.
 */
export function DirectionsStopPair({
  from,
  to,
}: {
  from: React.ReactNode;
  to: React.ReactNode;
}) {
  return (
    <div className="transit-planner-leg-stops transit-planner-endpoint-pair transit-planner-endpoint-pair--rail">
      <div className="transit-planner-endpoint">
        <EndpointMarker field="from" />
        {from}
      </div>
      <div className="transit-planner-endpoint">
        <EndpointMarker field="to" />
        {to}
      </div>
    </div>
  );
}
