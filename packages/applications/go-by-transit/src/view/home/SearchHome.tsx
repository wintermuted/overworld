import { Button } from "@wintermuted/ui-react";
import React, { useEffect, useRef, useState } from "react";
import { Trans, useTranslation } from "react-i18next";
import type { TFunction } from "i18next";
import { Link } from "react-router";
import {
  SHORTCUTS,
  type ShortcutKey,
} from "../../api/localstorage/bookmarkShortcuts";
import { useBookmarkShortcuts } from "@overworld/bookmarks/react";
import { readRecentJourneys } from "../../api/localstorage/recentJourneys";
import { useBookmarks } from "../../state/bookmarks/BookmarksProvider";
import { initializeMap } from "../nearby/util/mapbox/initializeMap";
import AllAlertsCard from "./AllAlertsCard";
import { useHomeAlerts } from "./Home";
import { SystemAlertsCard } from "./SystemAlertsCard";
import StopSearch from "./StopSearch";
import "./SearchHome.scss";

/**
 * Returns the label of a Home or Work bookmark shortcut.
 *
 * @param t - The app's translation function.
 * @param key - The shortcut.
 */
function shortcutLabel(t: TFunction, key: ShortcutKey) {
  switch (key) {
    case "home_location":
      return t("home.bookmarks.homeStop");
    case "work_location":
      return t("home.bookmarks.workStop");
    case "home_commute":
      return t("home.bookmarks.homeCommute");
    case "work_commute":
      return t("home.bookmarks.workCommute");
  }
}

/**
 * Shows the journeys the user recently found in the trip planner, read from
 * this device's storage.
 */
function RecentJourneys() {
  const { t } = useTranslation();
  const [history] = useState(() => {
    try {
      return { journeys: readRecentJourneys(), error: false };
    } catch {
      return { journeys: [], error: true };
    }
  });
  return (
    <section
      className="transit-search-section"
      aria-labelledby="homepage-recent"
    >
      <h2 id="homepage-recent">{t("home.recent.title")}</h2>
      {history.error ? (
        <p>{t("home.recent.unavailable")}</p>
      ) : history.journeys.length === 0 ? (
        <p>{t("home.recent.empty")}</p>
      ) : (
        <ul className="transit-search-list">
          {history.journeys.map(({ from, to }) => (
            <li key={`${from.locid}-${to.locid}`}>
              <Link to={`/planner?from=${from.locid}&to=${to.locid}`}>
                <Trans
                  t={t}
                  i18nKey="home.recent.journey"
                  values={{
                    fromName: from.desc,
                    fromId: from.locid,
                    toName: to.desc,
                    toId: to.locid,
                  }}
                  components={{
                    from: <span translate="no" />,
                    to: <span translate="no" />,
                  }}
                />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

/**
 * Shows links to the user's Home and Work shortcuts, then up to three other
 * bookmarked stops and three other bookmarked routes.
 */
function BookmarkPreview() {
  const { t } = useTranslation();
  const { stops, routes } = useBookmarks();
  const { shortcuts, errorCode } = useBookmarkShortcuts(stops, routes);
  const quickLinks = SHORTCUTS.flatMap(({ key, kind }) => {
    const id = shortcuts[key];
    const bookmark =
      id === undefined ? undefined : (kind === "stop" ? stops : routes)[id];
    return bookmark
      ? [{ key, kind, id, label: shortcutLabel(t, key), desc: bookmark.desc }]
      : [];
  });
  const pinnedStops = new Set(
    quickLinks.filter((link) => link.kind === "stop").map((link) => link.id),
  );
  const pinnedRoutes = new Set(
    quickLinks.filter((link) => link.kind === "route").map((link) => link.id),
  );
  const stopEntries = Object.entries(stops)
    .filter(([id]) => !pinnedStops.has(Number(id)))
    .slice(0, 3);
  const routeEntries = Object.values(routes)
    .filter((route) => !pinnedRoutes.has(route.route))
    .slice(0, 3);
  return (
    <section
      className="transit-search-section"
      aria-labelledby="homepage-bookmarks"
    >
      <h2 id="homepage-bookmarks">{t("home.bookmarks.title")}</h2>
      {errorCode && <p role="alert">{t("home.bookmarks.shortcutsError")}</p>}
      {quickLinks.length > 0 ||
      stopEntries.length > 0 ||
      routeEntries.length > 0 ? (
        <ul className="transit-search-list">
          {quickLinks.map(({ key, kind, id, label, desc }) => (
            <li key={key}>
              <Link to={kind === "stop" ? `/stop/${id}` : `/lines/${id}`}>
                <Trans
                  t={t}
                  i18nKey={
                    desc
                      ? "home.bookmarks.shortcut"
                      : kind === "stop"
                        ? "home.bookmarks.shortcutStop"
                        : "home.bookmarks.shortcutRoute"
                  }
                  values={{ label, name: desc, id }}
                  components={{
                    strong: <strong />,
                    name: <span translate="no" />,
                  }}
                />
              </Link>
            </li>
          ))}
          {stopEntries.map(([id, stop]) => (
            <li key={`stop-${id}`}>
              <Link to={`/stop/${id}`}>
                {stop.desc ? (
                  <Trans
                    t={t}
                    i18nKey="home.bookmarks.stop"
                    values={{ name: stop.desc, id }}
                    components={{ name: <span translate="no" /> }}
                  />
                ) : (
                  t("home.bookmarks.unnamedStop", { id })
                )}
              </Link>
            </li>
          ))}
          {routeEntries.map((route) => (
            <li key={`route-${route.route}`}>
              <Link to={`/lines/${route.route}`}>
                {route.desc ? (
                  <Trans
                    t={t}
                    i18nKey="home.bookmarks.route"
                    values={{ name: route.desc, id: route.route }}
                    components={{ name: <span translate="no" /> }}
                  />
                ) : (
                  t("home.bookmarks.unnamedRoute", { id: route.route })
                )}
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <p>{t("home.bookmarks.empty")}</p>
      )}
      <Link to="/bookmarks">{t("home.bookmarks.manage")}</Link>
    </section>
  );
}

/**
 * Shows a map of the Portland area, or a message while it loads or if it
 * fails.
 */
function MapPreview() {
  const { t } = useTranslation();
  const container = useRef<HTMLDivElement>(null);
  const [status, setStatus] = useState<"loading" | "ready" | "error">(
    "loading",
  );

  useEffect(() => {
    try {
      const map = initializeMap(-122.6784, 45.5152, container, 10, false);
      map.once("load", () => setStatus("ready"));
      map.on("error", () =>
        setStatus((previous) => (previous === "ready" ? previous : "error")),
      );
      return () => {
        map.remove();
      };
    } catch {
      setStatus("error");
    }
  }, []);

  return (
    <>
      {status === "loading" && <p role="status">{t("home.map.loading")}</p>}
      {status === "error" && <p role="status">{t("home.map.unavailable")}</p>}
      <div
        ref={container}
        className="transit-search-map"
        role="region"
        aria-label={t("home.map.label")}
      />
    </>
  );
}

/**
 * Shows links to the Nearby pages and a button that shows or hides a map
 * preview.
 */
function NearbyPreview() {
  const { t } = useTranslation();
  const [showMap, setShowMap] = useState(false);
  return (
    <section
      className="transit-search-section"
      aria-labelledby="homepage-nearby"
    >
      <h2 id="homepage-nearby">{t("home.nearby.title")}</h2>
      <p>{t("home.nearby.intro")}</p>
      <div className="transit-search-links">
        <Link to="/nearby">{t("home.nearby.routes")}</Link>
        <Link to="/nearby/stops">{t("home.nearby.stops")}</Link>
        <Button
          type="button"
          variant="secondary"
          aria-expanded={showMap}
          onClick={() => setShowMap((open) => !open)}
        >
          {showMap ? t("home.nearby.hideMap") : t("home.nearby.showMap")}
        </Button>
      </div>
      {showMap && <MapPreview />}
    </section>
  );
}

/**
 * Shows the search-first home page: stop search, Nearby links, recent
 * journeys, bookmarks and service alerts.
 */
export default function SearchHome() {
  const { t } = useTranslation();
  const { alerts, systemAlerts, ...alertState } = useHomeAlerts();
  return (
    <div className="transit-search-home">
      <div className="transit-search-columns">
        <StopSearch />
        <div className="transit-search-support">
          <NearbyPreview />
          <RecentJourneys />
          <BookmarkPreview />
        </div>
      </div>
      <section
        id="homepage-alerts"
        className="transit-search-section"
        aria-labelledby="homepage-alerts-title"
        tabIndex={-1}
      >
        <h2 id="homepage-alerts-title">{t("home.alerts.title")}</h2>
        <div className="transit-search-alerts">
          <SystemAlertsCard
            headingLevel={3}
            systemAlertsData={systemAlerts}
            {...alertState}
          />
          <AllAlertsCard alertsData={alerts} {...alertState} />
        </div>
      </section>
    </div>
  );
}
