import { Button } from "@wintermuted/ui-react";
import { isolate } from "@overworld/i18n";
import { UserText } from "@overworld/ui";
import React, { useEffect, useMemo, useRef, useState } from "react";
import { Trans, useTranslation } from "react-i18next";
import { getAllRoutes } from "../../../api/trimet/routeConfig";
import {
  RouteDirectionStop,
  TrimetRoute,
} from "../../../api/trimet/interfaces/routes";
import useStopHighlight from "../util/useStopHighlight";
import { TopNavBar } from "./common/TopNavBar";
import NearbyStopWithId from "./NearbyStopWithId";

/**
 * Lets the user pick a destination stop on a route from a searchable list,
 * showing the other routes that serve each stop.
 *
 * Opening the list fetches all routes from the TriMet API once; if that fails,
 * stops can still be picked and the user can retry. Hovering or focusing a stop
 * reports it through `onStopHighlightChanged` so the map can highlight it.
 */
export default function NearbyDestinationPicker({
  stops,
  destination,
  routeId,
  open,
  onSelect,
  onOpenChange,
  onStopHighlightChanged,
}: {
  stops: RouteDirectionStop[];
  destination?: RouteDirectionStop;
  routeId: number;
  open: boolean;
  onSelect: (stop: RouteDirectionStop) => void;
  onOpenChange: (open: boolean) => void;
  onStopHighlightChanged?: (stopId?: number) => void;
}) {
  const { t } = useTranslation();
  const [search, setSearch] = useState("");
  const [routes, setRoutes] = useState<TrimetRoute[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);
  const [retry, setRetry] = useState(0);
  const picker = useRef<HTMLDivElement>(null);
  const searchInput = useRef<HTMLInputElement>(null);
  const wasOpen = useRef(false);
  const { clearHighlight, focusStop, hoverStop } = useStopHighlight(
    onStopHighlightChanged,
  );

  useEffect(() => {
    if (open) {
      const sidebar = picker.current?.closest(".scrollarea");
      if (sidebar) {
        sidebar.scrollTop = 0;
      }
      searchInput.current?.focus({ preventScroll: true });
    } else if (wasOpen.current) {
      picker.current
        ?.querySelector<HTMLButtonElement>("#trip-destination")
        ?.focus();
    }
    wasOpen.current = open;
  }, [open]);

  useEffect(() => {
    if (!open || routes) {
      return;
    }
    let active = true;
    setLoading(true);
    setError(false);
    getAllRoutes()
      .then((data) => {
        if (
          !data ||
          "errorMessage" in data ||
          !Array.isArray(data.route) ||
          !data.route.some((route) => route.route === routeId) ||
          !data.route.every(
            (route) =>
              Array.isArray(route.dir) &&
              route.dir.every(
                (direction) =>
                  direction.stop === undefined || Array.isArray(direction.stop),
              ),
          )
        ) {
          throw new Error("Invalid stop route information");
        }
        if (active) {
          setRoutes(data.route);
          setLoading(false);
        }
      })
      .catch(() => {
        if (active) {
          setLoading(false);
          setError(true);
        }
      });
    return () => {
      active = false;
    };
  }, [open, routes, retry, routeId]);

  const otherRoutes = useMemo(() => {
    const byStop = new Map<number, TrimetRoute[]>();
    const stopIds = new Set(stops.map((stop) => stop.locid));
    routes
      ?.filter((route) => route.route !== routeId)
      .sort((a, b) => a.routeSortOrder - b.routeSortOrder || a.route - b.route)
      .forEach((route) => {
        const servedStops = new Set(
          route.dir.flatMap((direction) =>
            (direction.stop ?? []).map((stop) => stop.locid),
          ),
        );
        servedStops.forEach((id) => {
          if (stopIds.has(id)) {
            byStop.set(id, [...(byStop.get(id) || []), route]);
          }
        });
      });
    return byStop;
  }, [routes, stops, routeId]);

  const query = search.trim().toLowerCase();
  const visibleStops = stops.filter(
    (stop) =>
      `${stop.desc} ${stop.locid}`.toLowerCase().includes(query) ||
      otherRoutes
        .get(stop.locid)
        ?.some((route) =>
          `${route.desc} ${route.route}`.toLowerCase().includes(query),
        ),
  );

  function choose(stop: RouteDirectionStop) {
    onSelect(stop);
    close();
  }

  function close() {
    onOpenChange(false);
    clearHighlight();
  }

  return (
    <div ref={picker} className="transit-destination-picker">
      <Button
        id="trip-destination"
        variant="secondary"
        className="transit-destination-trigger"
        aria-controls="trip-destination-options"
        aria-expanded={open}
        disabled={!stops.length}
        onClick={() => {
          if (open) {
            close();
          } else {
            setSearch("");
            onOpenChange(true);
          }
        }}
      >
        {destination ? (
          <NearbyStopWithId name={destination.desc} id={destination.locid} />
        ) : (
          t("nearbyDirections.shared.chooseDestination")
        )}
      </Button>
      {open && (
        <section
          id="trip-destination-options"
          aria-label={t("nearbyDirections.shared.chooseDestination")}
          className="transit-destination-panel"
          onKeyDown={(event) => {
            if (event.key === "Escape") {
              event.preventDefault();
              event.stopPropagation();
              close();
            }
          }}
        >
          <div className="transit-destination-toolbar">
            <TopNavBar
              id={t("nearbyDirections.shared.chooseDestination")}
              onBack={close}
            />
            <input
              type="search"
              className="wm-input"
              aria-label={t("nearbyDirections.destinationPicker.search")}
              placeholder={t("nearbyDirections.destinationPicker.search")}
              ref={searchInput}
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                clearHighlight();
              }}
            />
          </div>
          {loading && (
            <p role="status">
              {t("nearbyDirections.destinationPicker.loadingRoutes")}
            </p>
          )}
          {error && (
            <div role="alert">
              <p>{t("nearbyDirections.destinationPicker.routesError")}</p>
              <Button
                variant="secondary"
                onClick={() => setRetry((value) => value + 1)}
              >
                {t("nearbyDirections.destinationPicker.retryRoutes")}
              </Button>
            </div>
          )}
          <ul className="transit-destination-options">
            {visibleStops.map((stop) => (
              <li key={`${stop.locid}-${stop.seq}`}>
                <button
                  type="button"
                  className="transit-destination-option"
                  data-stop-id={stop.locid}
                  aria-pressed={destination?.locid === stop.locid}
                  onClick={() => choose(stop)}
                  onMouseEnter={() => hoverStop(stop.locid)}
                  onMouseLeave={() => hoverStop()}
                  onFocus={() => focusStop(stop.locid)}
                  onBlur={() => focusStop()}
                >
                  <span className="transit-destination-name">
                    <strong>
                      <UserText title={stop.desc}>{stop.desc}</UserText>
                    </strong>
                    <small>
                      {destination?.locid === stop.locid ? (
                        <Trans
                          t={t}
                          i18nKey="nearbyDirections.destinationPicker.selectedStop"
                          values={{ id: stop.locid }}
                          components={{ id: <span translate="no" /> }}
                        />
                      ) : (
                        <Trans
                          t={t}
                          i18nKey="nearbyDirections.destinationPicker.stop"
                          values={{ id: stop.locid }}
                          components={{ id: <span translate="no" /> }}
                        />
                      )}
                    </small>
                  </span>
                  {routes && (
                    <span className="transit-destination-connections">
                      <small>
                        {t("nearbyDirections.destinationPicker.otherRoutes")}
                      </small>
                      {otherRoutes.get(stop.locid)?.length ? (
                        otherRoutes.get(stop.locid).map((route) => (
                          <span
                            className="wm-badge"
                            key={route.route}
                            title={isolate(route.desc)}
                            aria-label={route.desc}
                            translate="no"
                          >
                            {route.route}
                          </span>
                        ))
                      ) : (
                        <small>
                          {t(
                            "nearbyDirections.destinationPicker.noOtherRoutes",
                          )}
                        </small>
                      )}
                    </span>
                  )}
                </button>
              </li>
            ))}
          </ul>
          {!visibleStops.length && (
            <p role="status">
              {t("nearbyDirections.destinationPicker.noMatches")}
            </p>
          )}
        </section>
      )}
    </div>
  );
}
