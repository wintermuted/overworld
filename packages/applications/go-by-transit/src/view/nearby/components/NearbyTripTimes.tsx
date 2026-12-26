import { Button } from "@wintermuted/ui-react";
import {
  faBus,
  faCableCar,
  faRoute,
  faTrain,
  faTrainTram,
} from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import React, { useEffect, useState } from "react";
import { Trans, useTranslation } from "react-i18next";
import { Link } from "react-router";
import { getArrivals } from "../../../api/trimet/arrivals";
import { ArrivalData } from "../../../api/trimet/interfaces/arrivals";
import { RouteDirectionStop } from "../../../api/trimet/interfaces/routes";
import type { StopMode } from "../../../api/trimet/stopCatalog";
import { getTripTimes, TripTime } from "../util/tripTimes";
import { TopNavBar } from "./common/TopNavBar";
import { useTimeDisplay, UserText } from "@overworld/ui";
import { DirectionsStopPair } from "../../tripPlanner/DirectionsStopPair";
import NearbyStopWithId from "./NearbyStopWithId";
import {
  RideDuration,
  TripClock,
  TripStopTime,
  TripTimeStatus,
} from "./NearbyTripTimeParts";

const routeIcons: Record<StopMode, typeof faBus> = {
  Bus: faBus,
  Rail: faTrain,
  Streetcar: faTrainTram,
  "Aerial tram": faCableCar,
};

/** The arrivals request state for one route, direction and stop pair. */
interface TimesState {
  /** The route, direction and stops the state belongs to. */
  key: string;
  /** The last arrivals received, or `null` before any have loaded. */
  data: ArrivalData | null;
  /** Whether a request is in progress. */
  loading: boolean;
  /** Whether the last request failed. */
  error: boolean;
}

/**
 * Shows upcoming trips on a route from one stop to another, with departure
 * and arrival times, or the details of one `selectedTrip`.
 *
 * Fetches arrivals for both stops and refreshes them every 30 seconds. With
 * `inline`, it shows only a heading and the times, for use inside another
 * view; otherwise it adds a top bar that links back to `backTo`.
 */
export default function NearbyTripTimes({
  routeId,
  direction,
  origin,
  destination,
  routeName,
  routeMode,
  directionName,
  backTo,
  inline = false,
  selectedTrip,
}: {
  routeId: number;
  direction: number;
  origin: RouteDirectionStop;
  destination: RouteDirectionStop;
  routeName: string;
  routeMode?: StopMode;
  directionName: string;
  backTo: string;
  inline?: boolean;
  selectedTrip?: { departureId: string; tripId?: string };
}) {
  const { t } = useTranslation();
  const { formatTime, formatDay } = useTimeDisplay();
  const from = origin.locid;
  const to = destination.locid;
  const key = `${routeId}-${direction}-${from}-${to}`;
  const [retry, setRetry] = useState(0);
  const [state, setState] = useState<TimesState>({
    key,
    data: null,
    loading: true,
    error: false,
  });

  useEffect(() => {
    let active = true;
    let pending = false;
    async function load() {
      if (pending) {
        return;
      }
      pending = true;
      setState((previous) => ({
        key,
        data: previous.key === key ? previous.data : null,
        loading: true,
        error: false,
      }));
      try {
        const data = await getArrivals(`${from},${to}`, 60);
        if (
          !data ||
          "errorMessage" in data ||
          !Array.isArray(data.arrival) ||
          !Number.isFinite(Number(data.queryTime)) ||
          Number(data.queryTime) <= 0
        ) {
          throw new Error("Invalid trip times response");
        }
        if (active) {
          setState({ key, data, loading: false, error: false });
        }
      } catch {
        if (active) {
          setState((previous) => ({
            ...previous,
            loading: false,
            error: true,
          }));
        }
      } finally {
        pending = false;
      }
    }
    load();
    const timer = window.setInterval(load, 30000);
    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, [key, from, to, retry]);

  const current = state.key === key ? state : null;
  const data = current?.data;
  const trips = data
    ? getTripTimes(
        data.arrival,
        routeId,
        direction,
        from,
        to,
        selectedTrip ? 0 : Date.now(),
      )
    : [];
  const selected =
    selectedTrip &&
    trips.find(
      (trip) =>
        trip.id === selectedTrip.departureId &&
        (!selectedTrip.tripId || trip.tripId === selectedTrip.tripId),
    );
  const today = formatDay(Date.now(), "America/Los_Angeles");
  const loading = !current || current.loading;

  function tripUrl(trip: TripTime) {
    const query = new URLSearchParams({
      route: String(routeId),
      direction: String(direction),
      from: String(from),
      to: String(to),
      departure: trip.id,
    });
    if (trip.tripId) {
      query.set("trip", trip.tripId);
    }
    if (!inline) {
      query.set("source", "arrivals");
    }
    return `/nearby/directions/trip?${query}`;
  }

  return (
    <div
      className={
        inline ? "transit-directions" : "scrollarea transit-directions"
      }
    >
      {inline ? (
        <h3 className="transit-h4-style">
          {t("nearbyDirections.tripTimes.heading")}
        </h3>
      ) : (
        <>
          <TopNavBar
            id={
              selectedTrip ? routeName : t("nearbyDirections.shared.tripTimes")
            }
            idIsData={Boolean(selectedTrip)}
            subtitle={
              selectedTrip ? (
                <Trans
                  i18nKey="nearbyDirections.shared.toStop"
                  values={{ stop: destination.desc }}
                  components={{ data: <span translate="no" /> }}
                />
              ) : undefined
            }
            backTo={backTo}
          />
          {selectedTrip ? (
            <div>
              <h3 className="transit-h4-style">
                {t("nearbyDirections.shared.tripDetails")}
              </h3>
              <p className="transit-trip-note">
                {selectedTrip.tripId ? (
                  <Trans
                    t={t}
                    i18nKey="nearbyDirections.tripTimes.tripId"
                    values={{ id: selectedTrip.tripId }}
                    components={{ id: <span translate="no" /> }}
                  />
                ) : (
                  t("nearbyDirections.tripTimes.tripIdMissing")
                )}
              </p>
            </div>
          ) : (
            <div>
              <h3 className="transit-h4-style">
                <UserText>{routeName}</UserText>
              </h3>
              <p>
                <UserText>{directionName}</UserText>
              </p>
            </div>
          )}
          {!selectedTrip && (
            <dl className="transit-trip-stops">
              <div>
                <dt>{t("nearbyDirections.shared.boardAt")}</dt>
                <dd>
                  <NearbyStopWithId name={origin.desc} id={from} />
                </dd>
              </div>
              <div>
                <dt>{t("nearbyDirections.shared.getOffAt")}</dt>
                <dd>
                  <NearbyStopWithId name={destination.desc} id={to} />
                </dd>
              </div>
            </dl>
          )}
        </>
      )}
      {selectedTrip && (
        <div className="transit-planner-leg transit-selected-trip">
          <DirectionsStopPair
            from={
              <>
                <span className="transit-selected-trip-label">
                  {t("nearbyDirections.shared.boardAt")}
                </span>
                <strong>
                  <NearbyStopWithId name={origin.desc} id={from} />
                </strong>
                {selected && (
                  <div className="transit-selected-trip-time">
                    <TripStopTime time={selected.departure} today={today} />
                  </div>
                )}
              </>
            }
            to={
              <>
                <span className="transit-selected-trip-label">
                  {t("nearbyDirections.shared.getOffAt")}
                </span>
                <strong>
                  <NearbyStopWithId name={destination.desc} id={to} />
                </strong>
                {selected && (
                  <div className="transit-selected-trip-time">
                    {selected.arrival ? (
                      <TripStopTime time={selected.arrival} today={today} />
                    ) : (
                      <span>
                        {t("nearbyDirections.tripTimes.arrivalNotReported")}
                      </span>
                    )}
                  </div>
                )}
              </>
            }
          />
          {selected && (
            <p className="transit-planner-leg-duration transit-planner-leg-distance">
              {selected.durationMs === undefined ? (
                t("nearbyDirections.tripTimes.travelTimeUnavailable")
              ) : (
                <RideDuration trip={selected} />
              )}
            </p>
          )}
        </div>
      )}
      <div className="transit-trip-refresh">
        <p className="transit-trip-note">
          {data &&
            t("nearbyDirections.tripTimes.updated", {
              time: formatTime(Number(data.queryTime), "America/Los_Angeles"),
            })}
        </p>
        <Button
          variant="secondary"
          disabled={loading}
          onClick={() => setRetry((value) => value + 1)}
        >
          {loading
            ? t("nearbyDirections.tripTimes.refreshing")
            : current?.error
              ? t("nearbyDirections.shared.tryAgain")
              : t("nearbyDirections.tripTimes.refresh")}
        </Button>
      </div>
      {loading && !data && (
        <p role="status">{t("nearbyDirections.tripTimes.loading")}</p>
      )}
      {current?.error && (
        <p role="alert">
          {data
            ? t("nearbyDirections.tripTimes.refreshError")
            : t("nearbyDirections.tripTimes.loadError")}
        </p>
      )}
      {data && (
        <>
          {!selectedTrip && trips.length > 0 && (
            <ol
              className="transit-planner-options transit-upcoming-trips"
              role="list"
              aria-label={t("nearbyDirections.tripTimes.upcomingTrips", {
                from: origin.desc,
                to: destination.desc,
              })}
            >
              {trips.map((trip) => (
                <li key={trip.id}>
                  <Link
                    className="transit-planner-option transit-trip-link"
                    to={tripUrl(trip)}
                  >
                    <span className="transit-planner-option-timing">
                      <strong>
                        {trip.arrival ? (
                          <Trans
                            t={t}
                            i18nKey="nearbyDirections.tripTimes.tripLinkWithArrival"
                            components={{
                              hidden: <span className="wm-sr-only" />,
                              departure: <TripClock time={trip.departure} />,
                              arrival: <TripClock time={trip.arrival} />,
                            }}
                          />
                        ) : (
                          <Trans
                            t={t}
                            i18nKey="nearbyDirections.tripTimes.tripLink"
                            components={{
                              hidden: <span className="wm-sr-only" />,
                              departure: <TripClock time={trip.departure} />,
                            }}
                          />
                        )}
                      </strong>
                      {trip.durationMs !== undefined && (
                        <span className="transit-planner-option-duration">
                          <RideDuration trip={trip} hideRide />
                        </span>
                      )}
                    </span>
                    <span className="transit-planner-option-route">
                      <span className="transit-planner-option-leg">
                        <FontAwesomeIcon
                          className="transit-upcoming-trip-icon"
                          icon={routeMode ? routeIcons[routeMode] : faRoute}
                          aria-hidden="true"
                        />
                        <UserText>{routeName}</UserText>
                      </span>
                    </span>
                    <span className="transit-planner-option-meta">
                      <Trans
                        t={t}
                        i18nKey="nearbyDirections.tripTimes.departureStatus"
                        components={{
                          status: (
                            <TripTimeStatus
                              time={trip.departure}
                              today={today}
                            />
                          ),
                        }}
                      />
                      {t("nearbyDirections.tripTimes.separator")}
                      {trip.arrival ? (
                        <Trans
                          t={t}
                          i18nKey="nearbyDirections.tripTimes.arrivalStatus"
                          components={{
                            status: (
                              <TripTimeStatus
                                time={trip.arrival}
                                today={today}
                              />
                            ),
                          }}
                        />
                      ) : (
                        t("nearbyDirections.tripTimes.arrivalNotReported")
                      )}
                      {trip.durationMs === undefined && (
                        <>
                          {t("nearbyDirections.tripTimes.separator")}
                          {t(
                            "nearbyDirections.tripTimes.travelTimeUnavailable",
                          )}
                        </>
                      )}
                    </span>
                  </Link>
                </li>
              ))}
            </ol>
          )}
          {(selectedTrip ? !selected : trips.length === 0) &&
            (selectedTrip ? (
              <div role="status">
                <p>{t("nearbyDirections.tripTimes.tripGone")}</p>
                <Link to={backTo}>
                  {t("nearbyDirections.tripTimes.chooseAnotherTrip")}
                </Link>
              </div>
            ) : (
              <p role="status">{t("nearbyDirections.tripTimes.noTrips")}</p>
            ))}
          {!selectedTrip && trips.some((trip) => !trip.arrival) && (
            <p className="transit-trip-note">
              {t("nearbyDirections.tripTimes.someArrivalsMissing")}
            </p>
          )}
          <p className="transit-trip-note">
            {t("nearbyDirections.tripTimes.updatesNote")}
          </p>
        </>
      )}
    </div>
  );
}
