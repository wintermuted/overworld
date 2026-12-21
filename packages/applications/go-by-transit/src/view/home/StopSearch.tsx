import React from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import { StopSearch as SharedStopSearch } from "@overworld/ui/search";
import { useStopCatalog } from "@overworld/trimet-client/react";
import { getStopCatalog } from "../../api/trimet/stopCatalog";
import { stopDetailUrl } from "../nearby/util/stopNavigation";

/**
 * Shows a stop search with links to plan a trip to, or see arrivals at, each
 * result. Loads the TriMet stop catalog.
 */
export default function StopSearch() {
  const { t } = useTranslation();
  const { catalog, loading, error, refresh } = useStopCatalog(getStopCatalog);
  return (
    <SharedStopSearch
      catalog={catalog}
      loading={loading}
      error={error}
      onRetry={refresh}
      inputId="homepage-stop"
      renderStopLinks={(stop) => (
        <>
          <Link
            to={`/planner?to=${stop.locid}`}
            aria-label={t("home.stopSearch.planTripTo", {
              name: stop.desc,
              id: stop.locid,
            })}
          >
            {t("home.stopSearch.planTrip")}
          </Link>
          <Link
            to={stopDetailUrl(stop.locid, "/")}
            aria-label={t("home.stopSearch.arrivalsAt", {
              name: stop.desc,
              id: stop.locid,
            })}
          >
            {t("home.stopSearch.arrivals")}
          </Link>
        </>
      )}
      footer={
        <>
          <Link to="/planner">{t("home.stopSearch.planTrip")}</Link>
          <Link to="/stops">{t("home.stopSearch.browseStops")}</Link>
          <a href="#homepage-alerts">{t("home.stopSearch.serviceAlerts")}</a>
        </>
      }
    />
  );
}
