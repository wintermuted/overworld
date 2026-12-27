import {
  Button,
  Card,
  CardBody,
  CardHeader,
  CardText,
} from "@wintermuted/ui-react";
import { sortBy, uniq } from "lodash";
import React, { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { getAlertsByLocationId } from "../../../api/trimet/alerts";
import { getArrivals } from "../../../api/trimet/arrivals";
import { Alert, AlertsData } from "../../../api/trimet/interfaces/alertsData";
import { ArrivalData } from "../../../api/trimet/interfaces/arrivals";
import { StopLocation } from "../../../api/trimet/interfaces/types";
import Map from "../../../component/map/Map";
import type { LngLatCoords } from "../../nearby/util/mapbox/mapboxUtils";
import { AlertsCard } from "../../lineDetail/component/AlertsCard";
import Loading from "../../loading/Loading";
import StopLocationArrivals from "./StopLocationArrivals";
import StopLocationArrivalsTableNav from "./StopLocationArrivalsTableNav";
import StopLocationHeader from "./StopLocationHeader";
import LocationInfoPane from "./StopLocationInfoPane";
import { usePageName } from "../../../routes/PageTitle";

/**
 * Called when the user clicks a stop's bookmark button.
 *
 * @param stopLocation - The stop.
 * @param stopIsBookmarked - Whether the stop was bookmarked before the click.
 */
export type OnBookmarkClick = (
  stopLocation: StopLocation,
  stopIsBookmarked: boolean,
) => void;

/** Props for {@link StopLocationView}. */
interface Props {
  /** Whether the stop is bookmarked. */
  stopIsBookmarked: boolean;
  /** Called when the user clicks the add or remove bookmark button. */
  onBookmarkClick: OnBookmarkClick;
  /** The TriMet location ID of the stop. */
  locationId: number;
}

/** Props for {@link MapCard}. */
interface MapCardParams {
  /** The location to show. */
  coordinates: LngLatCoords;
}

/** The arrivals loaded for a stop, and the state of the request. */
interface StopArrivalsState {
  /** The TriMet location ID the arrivals belong to. */
  locationId: number;
  /** The stop's location and arrivals, or `undefined` if none have loaded. */
  data?: ArrivalData;
  /** Whether the last request for the arrivals failed. */
  error: boolean;
}

/** The alerts loaded for a stop, and the state of the request. */
interface StopAlertsState {
  /** The TriMet location ID the alerts belong to. */
  locationId: number;
  /** The stop's alerts, or `undefined` if none have loaded yet. */
  alerts: Alert[] | undefined;
  /** Whether a request for the alerts is in progress. */
  loading: boolean;
  /** Whether the last request for the alerts failed. */
  error: boolean;
}

/** Shows a card with a map centered on a location. */
function MapCard({ coordinates }: MapCardParams) {
  const { t } = useTranslation();
  return (
    <Card>
      <CardHeader as="h3" className="transit-h5-style">
        {t("stops.stop.map")}
      </CardHeader>
      <CardBody>
        <CardText>
          <Map currentLocation={coordinates} />
        </CardText>
      </CardBody>
    </Card>
  );
}

/**
 * Shows a stop's details: its header, info, alerts, arrivals by route and map.
 *
 * Fetches the stop's arrivals for the next 45 minutes and its alerts from the
 * TriMet API when `locationId` changes. If the arrivals can't be loaded, shows
 * an error with a button to try again.
 */
export default function StopLocationView(props: Props) {
  const { onBookmarkClick, stopIsBookmarked, locationId } = props;
  const { t } = useTranslation();
  const [arrivalsState, setArrivalsState] = useState<StopArrivalsState>({
    locationId,
    error: false,
  });
  const [arrivalsRetry, setArrivalsRetry] = useState(0);
  const [alertsState, setAlertsState] = useState<StopAlertsState>({
    locationId,
    alerts: undefined,
    loading: true,
    error: false,
  });
  const [alertRefresh, setAlertRefresh] = useState(0);

  useEffect(() => {
    let active = true;
    setArrivalsState({ locationId, error: false });
    getArrivals(locationId.toString(10), 45)
      .then((results) => {
        if (!results?.location?.length || !Array.isArray(results.arrival)) {
          throw new Error("The stop's arrivals weren't reported.");
        }
        if (active)
          setArrivalsState({ locationId, data: results, error: false });
      })
      .catch(() => {
        if (active) setArrivalsState({ locationId, error: true });
      });
    return () => {
      active = false;
    };
  }, [locationId, arrivalsRetry]);

  useEffect(() => {
    let active = true;
    setAlertsState((previous) => ({
      locationId,
      alerts: previous.locationId === locationId ? previous.alerts : undefined,
      loading: true,
      error: false,
    }));
    getAlertsByLocationId(locationId)
      .then((result: AlertsData) => {
        if (!result || !Array.isArray(result.alert)) {
          throw new Error("Invalid stop alerts response");
        }
        if (active) {
          setAlertsState({
            locationId,
            alerts: result.alert,
            loading: false,
            error: false,
          });
        }
      })
      .catch(() => {
        if (active) {
          setAlertsState((previous) => ({
            locationId,
            alerts:
              previous.locationId === locationId ? previous.alerts : undefined,
            loading: false,
            error: true,
          }));
        }
      });
    return () => {
      active = false;
    };
  }, [locationId, alertRefresh]);
  const currentAlertsState =
    alertsState.locationId === locationId
      ? alertsState
      : { alerts: undefined, loading: true, error: false };
  const arrivalData =
    arrivalsState.locationId === locationId ? arrivalsState.data : undefined;
  usePageName(arrivalData?.location[0]?.desc);

  if (!arrivalData) {
    if (arrivalsState.locationId === locationId && arrivalsState.error) {
      return (
        <div className="transit-container" role="alert">
          <p>{t("stops.stop.loadFailed", { id: locationId })}</p>
          <Button
            type="button"
            variant="secondary"
            onClick={() => setArrivalsRetry((value) => value + 1)}
          >
            {t("stops.stop.retry")}
          </Button>
        </div>
      );
    }
    return <Loading />;
  }

  const location = arrivalData.location[0];
  const routes = sortBy(
    uniq(arrivalData.arrival.map((arrival) => arrival.route)),
  );

  const coordinates: LngLatCoords = [location.lng, location.lat];
  return (
    <div className="transit-container">
      {/*<br />*/}
      <div className="transit-columns">
        <StopLocationHeader
          location={location}
          onBookmarkClick={onBookmarkClick}
          stopIsBookmarked={stopIsBookmarked}
        />
      </div>
      <br />
      <div className="transit-columns">
        <div className="transit-column transit-column-3">
          <LocationInfoPane arrivalData={arrivalData} />
          <br />
          <AlertsCard
            alertsData={currentAlertsState.alerts}
            stopId={locationId}
            loading={currentAlertsState.loading}
            error={currentAlertsState.error}
            onRefresh={() => setAlertRefresh((value) => value + 1)}
          />
        </div>
        <div className="transit-column transit-column-9">
          <StopLocationArrivalsTableNav
            routes={routes}
            locationId={location.id}
          />
          <br />
          <StopLocationArrivals arrivalData={arrivalData} />
          <br />
          <MapCard coordinates={coordinates} />
        </div>
      </div>
    </div>
  );
}
