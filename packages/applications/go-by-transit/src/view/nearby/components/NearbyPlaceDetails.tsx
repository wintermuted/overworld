import { Button } from "@wintermuted/ui-react";
import React from "react";
import { PlaceDetailsPanel } from "@overworld/ui";
import FontAwesome from "react-fontawesome";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { useTranslation } from "react-i18next";
import { Link } from "react-router";
import { useFormatters } from "@overworld/i18n";
import {
  placePlannerLink,
  type InterestPlace,
  type PlaceCategory,
  type PlaceSourceState,
} from "@overworld/places/catalog";
import { type SavedPlaceControls } from "@overworld/places/savedPlaces";
import { placeIconDefinition } from "../util/mapbox/placeIcons";
import { placeCategoryName, placeCategorySingular } from "../util/placeLabels";
import { placeName } from "../util/placeDataLabels";
import LoadStatus, { type LoadIssue } from "./PlacesLoadStatus";
import PlaceCategoryNotes from "./PlaceCategoryNotes";
import { usePageName } from "../../../routes/PageTitle";

/** Props for {@link NearbyPlaceDetails}. */
interface Props {
  /** The place to show. */
  selected: InterestPlace;
  /** A ref to the place name heading, so it can be focused when it opens. */
  heading: React.Ref<HTMLHeadingElement>;
  /** The loading state of each place category's data source. */
  sources: Record<PlaceCategory, PlaceSourceState>;
  /**
   * Problems loading place data. Only those for this place's category are
   * shown.
   */
  placeIssues: LoadIssue[];
  /** Problems loading or saving saved places. */
  savedIssues: LoadIssue[];
  /** Problems drawing place markers on the map. */
  markerIssues: LoadIssue[];
  /** The user's saved places. When left out, the save button is hidden. */
  savedPlaces?: SavedPlaceControls;
  /**
   * The trip starting point as `[longitude, latitude]`, passed to the trip
   * planner link. When left out, the planner asks for one.
   */
  origin?: number[];
  /**
   * How `origin` was chosen (`device`, `area` or `pin`), passed to the trip
   * planner link. Other values are ignored.
   */
  originMode?: string;
  /** The places view query string, so the planner can link back to it. */
  viewSearch: string;
}

/**
 * Shows the details of a place: its category, address, save and trip planner
 * actions, source information and category-specific access notes.
 */
export default function NearbyPlaceDetails({
  selected,
  heading,
  sources,
  placeIssues,
  savedIssues,
  markerIssues,
  savedPlaces,
  origin,
  originMode,
  viewSearch,
}: Props) {
  const { t } = useTranslation();
  const { formatDate } = useFormatters();
  const name = placeName(t, selected);
  usePageName(name);
  const categoryLabel = placeCategoryName(t, selected.category);
  const sourceUpdatedAt = sources[selected.category].snapshot?.sourceUpdatedAt;
  return (
    <PlaceDetailsPanel
      name={name}
      translatedName={!selected.name}
      headingId="selected-place-heading"
      headingRef={heading}
      status={
        <>
          <LoadStatus
            label={categoryLabel}
            issues={placeIssues.filter(
              (issue) => issue.label === categoryLabel,
            )}
            loading={sources[selected.category].loading}
          />
          <LoadStatus
            label={t("nearbyPlaces.list.savedPlaces")}
            issues={savedIssues}
          />
          <LoadStatus
            label={t("nearbyPlaces.list.placeMarkers")}
            issues={markerIssues}
          />
        </>
      }
      category={
        <>
          <FontAwesomeIcon
            icon={placeIconDefinition(selected.category)}
            aria-hidden="true"
          />{" "}
          {placeCategorySingular(t, selected.category)}
        </>
      }
      bookmarkAction={
        savedPlaces && (
          <Button
            size="sm"
            variant="secondary"
            aria-pressed={Boolean(savedPlaces.saved[selected.id])}
            onClick={() => savedPlaces.toggle(selected)}
          >
            <FontAwesome
              name={savedPlaces.saved[selected.id] ? "bookmark" : "bookmark-o"}
              aria-hidden="true"
            />{" "}
            {savedPlaces.saved[selected.id]
              ? t("nearbyPlaces.details.remove")
              : t("nearbyPlaces.details.save")}
          </Button>
        )
      }
      address={selected.address}
      arrivalNotice={t("nearbyPlaces.details.arrivalNotice")}
      tripAction={
        <Link
          className="wm-btn wm-btn-primary"
          to={placePlannerLink(selected, origin, originMode, viewSearch)}
        >
          {t("nearbyPlaces.details.planTrip")}
        </Link>
      }
      sourceUrl={selected.sourceUrl}
      website={selected.website}
      sourceDate={
        sourceUpdatedAt
          ? formatDate(new Date(sourceUpdatedAt), {
              year: "numeric",
              month: "numeric",
              day: "numeric",
            })
          : undefined
      }
    >
      <PlaceCategoryNotes place={selected} />
    </PlaceDetailsPanel>
  );
}
