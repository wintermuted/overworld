import {
  LoadStatus,
  type LoadIssue as GenericLoadIssue,
} from "@wintermuted/ui-react";
import i18next, { type TFunction } from "i18next";
import React from "react";
import FontAwesome from "react-fontawesome";
import { useTranslation } from "react-i18next";
import {
  PLACE_CATEGORIES,
  PlaceCategory,
  PlaceSourceState,
} from "@overworld/places/catalog";
import { placeCategoryName } from "../util/placeLabels";
import PlacesHelp from "./PlacesHelp";

/**
 * A load problem with a places source or map layer, with a retry action.
 * `label` is the translated name of the source or layer that failed, shown to
 * the user.
 */
export type LoadIssue = GenericLoadIssue & { label: string };

/**
 * Returns a load issue for each place category whose source failed to load.
 *
 * @param sources - The load state of each place category.
 * @param onRetry - Called with the category when the user retries it.
 * @param t - The app's translate function. Pass the one from
 *   `useTranslation()` so the messages follow language changes; defaults to
 *   the app's i18next instance.
 * @returns The issues, in {@link PLACE_CATEGORIES} order. Empty when every
 *   source loaded.
 */
export function placeSourceIssues(
  sources: Record<PlaceCategory, PlaceSourceState>,
  onRetry: (category: PlaceCategory) => void,
  t: TFunction = i18next.t.bind(i18next),
): LoadIssue[] {
  return PLACE_CATEGORIES.filter((category) => sources[category].error).map(
    (category) => {
      const name = placeCategoryName(t, category);
      return {
        label: name,
        message: sources[category].snapshot
          ? t("nearbyPlaces.loadStatus.sourceError", { name })
          : t("nearbyPlaces.loadStatus.sourceErrorNoSnapshot", { name }),
        retry: () => onRetry(category),
      };
    },
  );
}

/**
 * Shows load errors with retry buttons, warnings and a loading indicator for
 * a places source or map layer named `label`. Pass `label`, issue messages and
 * warnings already translated. `label` goes into the retry and loading names
 * as it is, so give it the case it has in the catalog.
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
  const { t } = useTranslation();
  return (
    <LoadStatus
      issues={issues}
      warnings={warnings}
      loading={loading}
      className={`transit-places-load-status${issues.length ? "" : " transit-places-load-status--warning"}`}
      labels={{
        retry: t("nearbyPlaces.loadStatus.retry", { name: label }),
        loading: t("nearbyPlaces.loadStatus.loading", { name: label }),
      }}
      renderHelp={({ message, tone }) => (
        <PlacesHelp
          label={label}
          triggerLabel={
            tone === "error"
              ? t("nearbyPlaces.loadStatus.error", { label })
              : t("nearbyPlaces.loadStatus.warning", { label })
          }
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
