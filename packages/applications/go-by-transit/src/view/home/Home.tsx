import React, { useEffect, useState } from "react";

import { fetchStoredBookmarks } from "../../api/localstorage/bookmarks.localstorage";
import { getSystemAlerts } from "../../api/trimet/alerts";
import { Alert } from "../../api/trimet/interfaces/alertsData";
import AllAlertsCard from "./AllAlertsCard";
import BookmarksCard from "./BookmarksCard";
import { InfoCard } from "./InfoCard";
import { SystemAlertsCard } from "./SystemAlertsCard";

/** The alerts shown on the home page and their loading state. */
interface AlertsState {
  /**
   * The alerts that are not system-wide, newest first. `undefined` until
   * loaded.
   */
  alerts: Alert[] | undefined;
  /** The system-wide alerts. `undefined` until loaded. */
  systemAlerts: Alert[] | undefined;
  /** Whether alerts are being fetched. */
  loading: boolean;
  /** Whether the last fetch failed. */
  error: boolean;
}

/**
 * Splits alerts into system-wide alerts and all other alerts.
 *
 * @param alerts - The alerts to split.
 * @returns `alerts`, the alerts that are not system-wide sorted newest first
 *   by start time, and `systemAlerts`, the system-wide alerts.
 */
export function partitionAlerts(alerts: Alert[]) {
  return {
    alerts: alerts
      .filter((alert) => alert.system_wide_flag !== true)
      .sort((a, b) => b.begin - a.begin),
    systemAlerts: alerts.filter((alert) => alert.system_wide_flag === true),
  };
}

/**
 * Returns TriMet's current alerts for the home page, fetched when the
 * component mounts and again on each refresh.
 *
 * @returns The fields of {@link AlertsState}, plus `onRefresh`, which fetches
 *   the alerts again.
 */
export function useHomeAlerts() {
  const [alertsState, setAlertsState] = useState<AlertsState>({
    alerts: undefined,
    systemAlerts: undefined,
    loading: true,
    error: false,
  });
  const [alertRefresh, setAlertRefresh] = useState(0);

  useEffect(() => {
    let active = true;
    setAlertsState((previous) => ({
      ...previous,
      loading: true,
      error: false,
    }));
    getSystemAlerts()
      .then((result) => {
        if (!result || !Array.isArray(result.alert)) {
          throw new Error("Invalid system alerts response");
        }
        if (active) {
          setAlertsState({
            ...partitionAlerts(result.alert),
            loading: false,
            error: false,
          });
        }
      })
      .catch(() => {
        if (active) {
          setAlertsState((previous) => ({
            ...previous,
            loading: false,
            error: true,
          }));
        }
      });
    return () => {
      active = false;
    };
  }, [alertRefresh]);

  return {
    ...alertsState,
    onRefresh: () => setAlertRefresh((value) => value + 1),
  };
}

/**
 * Shows the dashboard home page: a welcome card, system-wide and other alerts,
 * and the stops bookmarked in this browser.
 */
function Home() {
  const alertsState = useHomeAlerts();
  const [bookmarksData, setBookmarksData] = useState(undefined);

  useEffect(() => {
    const storedBookmarks = fetchStoredBookmarks();
    setBookmarksData(storedBookmarks);
  }, []);

  return (
    <div className="transit-container">
      <br />
      <div className="transit-columns">
        <div className="transit-column transit-column-5">
          <InfoCard />
          <br />
          <SystemAlertsCard
            systemAlertsData={alertsState.systemAlerts}
            loading={alertsState.loading}
            error={alertsState.error}
            onRefresh={alertsState.onRefresh}
          />
        </div>
        <div className="transit-column transit-column-4">
          <AllAlertsCard
            alertsData={alertsState.alerts}
            loading={alertsState.loading}
            error={alertsState.error}
            onRefresh={alertsState.onRefresh}
          />
        </div>
        <div className="transit-column transit-column-3">
          <BookmarksCard bookmarks={bookmarksData} />
        </div>
      </div>
    </div>
  );
}

export default Home;
