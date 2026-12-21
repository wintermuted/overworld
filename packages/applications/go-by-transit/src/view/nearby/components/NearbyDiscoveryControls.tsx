import React, { useEffect, useState } from "react";
import { Button } from "@wintermuted/ui-react";
import { Trans, useTranslation } from "react-i18next";
import { Link, useHref } from "react-router-dom";
import { useFormatters } from "@overworld/i18n";
import {
  currentPlacePreset,
  PLACE_PRESETS,
  PlacePreset,
  PlacesView,
  TripCorridor,
} from "@overworld/places/discovery";
import { SavedPlaceControls } from "@overworld/places/savedPlaces";
import { placePresetName } from "../util/placeLabels";

/**
 * Shows the places discovery tools: a filter preset picker, a copyable link to
 * the current view, a saved-places-only filter and, when a trip is set, a
 * filter for places near the trip. When `viewError` is set, a fixed message
 * explains that the shared view's settings could not be used.
 */
export default function NearbyDiscoveryControls({
  view,
  onPreset,
  shareHref,
  viewError,
  savedPlaces,
  savedOnly,
  onSavedOnly,
  unavailable,
  trip,
  alongTrip,
  onAlongTrip,
  distance,
  onDistance,
}: {
  view: PlacesView;
  onPreset: (preset: PlacePreset) => void;
  shareHref: string;
  viewError?: string;
  savedPlaces: SavedPlaceControls;
  savedOnly: boolean;
  onSavedOnly: (value: boolean) => void;
  unavailable: [string, string][];
  trip?: TripCorridor;
  alongTrip: boolean;
  onAlongTrip: (value: boolean) => void;
  distance: number;
  onDistance: (value: number) => void;
}) {
  const { t } = useTranslation();
  const { formatNumber } = useFormatters();
  const [share, setShare] = useState<{ href: string; copied: boolean }>();
  const resolvedHref = useHref(shareHref);
  useEffect(() => setShare(undefined), [resolvedHref]);
  async function copy() {
    const href = new URL(resolvedHref, window.location.href).href;
    try {
      await navigator.clipboard.writeText(href);
      setShare({ href, copied: true });
    } catch {
      setShare({ href, copied: false });
    }
  }
  return (
    <section
      className="transit-places-discovery"
      aria-label={t("nearbyPlaces.discovery.label")}
    >
      {viewError && <p role="alert">{t("nearbyPlaces.discovery.viewError")}</p>}
      <label className="transit-places-preset">
        {t("nearbyPlaces.discovery.preset")}
        <select
          className="wm-input"
          value={currentPlacePreset(view)}
          onChange={(event) => onPreset(event.target.value as PlacePreset)}
        >
          <option value="custom" disabled>
            {t("nearbyPlaces.discovery.customFilters")}
          </option>
          <option value="default">{placePresetName(t, "default")}</option>
          {PLACE_PRESETS.map((preset) => (
            <option key={preset.id} value={preset.id}>
              {placePresetName(t, preset.id)}
            </option>
          ))}
        </select>
      </label>
      <div className="transit-places-discovery-actions">
        <Button size="sm" variant="secondary" onClick={() => void copy()}>
          {t("nearbyPlaces.discovery.copyLink")}
        </Button>
        <Button size="sm" variant="ghost" onClick={() => onPreset("default")}>
          {t("nearbyPlaces.discovery.reset")}
        </Button>
      </div>
      {share && (
        <div>
          <p role="status">
            {share.copied
              ? t("nearbyPlaces.discovery.copied")
              : t("nearbyPlaces.discovery.copyFailed")}
          </p>
          {!share.copied && (
            <label>
              {t("nearbyPlaces.discovery.viewLink")}
              <input
                className="wm-input"
                readOnly
                value={share.href}
                onFocus={(event) => event.target.select()}
              />
            </label>
          )}
          <p>{t("nearbyPlaces.discovery.linkScope")}</p>
        </div>
      )}
      <label className="transit-places-category">
        <input
          type="checkbox"
          checked={savedOnly}
          onChange={(event) => onSavedOnly(event.target.checked)}
        />
        {t("nearbyPlaces.discovery.savedOnly", {
          total: formatNumber(Object.keys(savedPlaces.saved).length),
        })}
      </label>
      {savedOnly && <p>{t("nearbyPlaces.discovery.savedOnlyHint")}</p>}
      {savedOnly && unavailable.length > 0 && (
        <section aria-label={t("nearbyPlaces.discovery.unavailableLabel")}>
          <p>{t("nearbyPlaces.discovery.unavailableIntro")}</p>
          <ul>
            {unavailable.map(([id, name]) => (
              <li key={id}>
                <span translate="no">{name}</span>{" "}
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => savedPlaces.remove(id)}
                >
                  <Trans
                    t={t}
                    i18nKey="nearbyPlaces.discovery.remove"
                    values={{ name }}
                    components={{ name: <span translate="no" /> }}
                  />
                </Button>
              </li>
            ))}
          </ul>
        </section>
      )}
      {trip ? (
        <div className="transit-places-trip-filter">
          <label className="transit-places-category">
            <input
              type="checkbox"
              checked={alongTrip}
              onChange={(event) => onAlongTrip(event.target.checked)}
            />
            {t("nearbyPlaces.discovery.alongTrip")}
          </label>
          {alongTrip && (
            <label>
              {t("nearbyPlaces.discovery.tripDistance")}
              <select
                className="wm-input"
                value={distance}
                onChange={(event) => onDistance(Number(event.target.value))}
              >
                <option value={250} translate="no">
                  {formatNumber(250, {
                    style: "unit",
                    unit: "meter",
                    unitDisplay: "short",
                  })}
                </option>
                <option value={500} translate="no">
                  {formatNumber(500, {
                    style: "unit",
                    unit: "meter",
                    unitDisplay: "short",
                  })}
                </option>
                <option value={1000} translate="no">
                  {formatNumber(1, {
                    style: "unit",
                    unit: "kilometer",
                    unitDisplay: "short",
                  })}
                </option>
              </select>
            </label>
          )}
          <p>
            {trip.incomplete
              ? t("nearbyPlaces.discovery.tripHintIncomplete")
              : t("nearbyPlaces.discovery.tripHint")}
          </p>
          <Link to={trip.returnTo}>
            {t("nearbyPlaces.discovery.returnToPlanner")}
          </Link>
        </div>
      ) : (
        <p>
          <Link to="/nearby/planner">
            {t("nearbyPlaces.discovery.findAlongTrip")}
          </Link>
        </p>
      )}
    </section>
  );
}
