import {
  LoadStatus,
  type LoadIssue as GenericLoadIssue,
} from "@wintermuted/ui-react";
import React from "react";
import FontAwesome from "react-fontawesome";
import {
  categoryName,
  PLACE_CATEGORIES,
  PlaceCategory,
  PlaceSourceState,
} from "@overworld/places/catalog";
import PlacesHelp from "./PlacesHelp";

/**
 * A load problem with a places source or map layer, with a retry action.
 * `label` is the name of the source or layer that failed, shown to the user.
 */
export type LoadIssue = GenericLoadIssue & { label: string };

/**
 * Returns a load issue for each place category whose source failed to load.
 *
 * @param sources - The load state of each place category.
 * @param onRetry - Called with the category when the user retries it.
 * @returns The issues, in {@link PLACE_CATEGORIES} order. Empty when every
 *   source loaded.
 */
export function placeSourceIssues(
  sources: Record<PlaceCategory, PlaceSourceState>,
  onRetry: (category: PlaceCategory) => void,
): LoadIssue[] {
  return PLACE_CATEGORIES.filter((category) => sources[category].error).map(
    (category) => ({
      label: categoryName(category),
      message: `${categoryName(category)} could not be loaded.${
        sources[category].snapshot
          ? " The previously loaded snapshot is still shown."
          : " Other available places remain usable."
      }`,
      retry: () => onRetry(category),
    }),
  );
}

/**
 * Shows load errors with retry buttons, warnings and a loading indicator for
 * a places source or map layer named `label`.
 */
export default function PlacesLoadStatus({
  label,
  issues,
  loading = false,
  warnings = [],
}: {
  label: string;
  issues: LoadIssue[];
  loading?: boolean;
  warnings?: string[];
}) {
  return (
    <LoadStatus
      issues={issues}
      warnings={warnings}
      loading={loading}
      className={`transit-places-load-status${issues.length ? "" : " transit-places-load-status--warning"}`}
      labels={{
        retry: `Retry ${label.toLowerCase()}`,
        loading: `Loading ${label.toLowerCase()}...`,
      }}
      renderHelp={({ message, tone }) => (
        <PlacesHelp
          label={label}
          triggerLabel={`${label} ${tone}`}
          icon="exclamation-triangle"
          text={message}
        />
      )}
      retryIcon={
        <FontAwesome name="refresh" spin={loading} aria-hidden="true" />
      }
      loadingIcon={<FontAwesome name="spinner" spin aria-hidden="true" />}
    />
  );
}
