import { Button } from "@wintermuted/ui-react";
import React from "react";
import type { ArrivalLocation } from "../../../api/trimet/interfaces/arrivals";
import { OnBookmarkClick } from "./StopLocationView";

/** Props for {@link StopLocationHeader}. */
interface StopLocationHeaderProps {
  /** The stop to show. */
  location: ArrivalLocation;
  /** Whether the stop is bookmarked. */
  stopIsBookmarked: boolean;
  /** Called when the user clicks the add or remove bookmark button. */
  onBookmarkClick: OnBookmarkClick;
}

/** Returns a button that adds or removes a bookmark for a stop. */
function getButton(
  location: ArrivalLocation,
  stopIsBookmarked: boolean,
  onBookmarkClick: OnBookmarkClick
) {
  function onClick() {
    onBookmarkClick(location, stopIsBookmarked);
  }

  return (
    <Button
      type="button"
      variant="secondary"
      aria-pressed={stopIsBookmarked}
      onClick={onClick}
      className="transit-responsive-margin"
      style={{ marginBottom: ".5rem" }}
    >
      {stopIsBookmarked ? "Remove Bookmark" : "Add Bookmark"}
    </Button>
  );
}

/** Shows a stop's name and a button to bookmark it. */
function StopLocationHeader({
  location,
  onBookmarkClick,
  stopIsBookmarked
}: StopLocationHeaderProps) {
  return (
    <>
      <header
        className="transit-responsive-nowrap"
        style={{
          display: "flex",
          justifyContent: "space-between",
          flexWrap: "wrap",
          paddingTop: "1rem",
          paddingBottom: ".5rem",
          marginBottom: "1rem"
        }}
      >
        <h2 style={{ fontSize: "clamp(1.75rem, 4vw, 2.5rem)" }}>
          {location.desc}
        </h2>
        {getButton(location, stopIsBookmarked, onBookmarkClick)}
      </header>
      <hr />
    </>
  );
}

export default StopLocationHeader;
