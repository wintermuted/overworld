import {
  resolveStopReference,
  endpointParams,
  sameEndpoint,
} from "@overworld/journeys";
import type { EndpointField } from "@overworld/journeys";
import { useStopCatalog } from "@overworld/trimet-client/react";
import {
  type FormEvent,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { useSearchParams } from "react-router-dom";
import geoLocateCurrentPosition from "../../api/geolocation/geoLocateCurrentPosition";
import {
  recordRecentJourney,
  type RecentJourney,
} from "../../api/localstorage/recentJourneys";
import { plannerTransitColor } from "../../api/trimet/plannerRouteColors";
import {
  getStopCatalog,
  type StopCatalogStop,
} from "../../api/trimet/stopCatalog";
import {
  planTrip,
  type TripPlannerItinerary,
  type TripPlannerLeg,
} from "../../api/trimet/tripplanner";
import { usePlaceCatalog, type InterestPlace } from "@overworld/places/catalog";
import {
  sameEndpointMessage,
  type PlannedSearch,
  type PlannerMessage,
  type TripState,
  type TripPlannerProps,
} from "./TripPlannerModel";
import {
  findNearestStop,
  linkedEndpoints,
  linkedPlaces,
  loadRecentTrips,
  tripErrorMessage,
  tripRequestLocations,
  validateSearch,
} from "./tripPlannerSearch";
import { usePlannerFocus, usePlannerFocusRefs } from "./plannerFocus";

/**
 * Returns the state and actions for the trip planner, driven by the `from`,
 * `to`, `fromCoord`, `toCoord`, `fromPlace`, `toPlace`, `fromPlaceId`,
 * `toPlaceId` and `confirmPlace` URL search parameters.
 *
 * Whenever the linked endpoints change, it requests trips from TriMet and
 * cancels any earlier request. Successful stop-to-stop searches are saved to
 * recent journeys in local storage. It also moves focus and scroll position
 * as the user switches between editing, choosing a trip and following
 * directions.
 */
export default function useTripPlannerState({
  inSidebar = false,
  directionsFooter,
}: Pick<TripPlannerProps, "inSidebar" | "directionsFooter">) {
  const [searchParams, setSearchParams] = useSearchParams();
  const fromParam = searchParams.get("from") || "";
  const toParam = searchParams.get("to") || "";
  const fromCoord = searchParams.get("fromCoord");
  const toCoord = searchParams.get("toCoord");
  const fromPlace = searchParams.get("fromPlace");
  const toPlace = searchParams.get("toPlace");
  const fromPlaceId = searchParams.get("fromPlaceId");
  const toPlaceId = searchParams.get("toPlaceId");
  const confirmPlace = searchParams.get("confirmPlace") === "1";
  const placeCatalog = usePlaceCatalog(Boolean(fromPlaceId || toPlaceId));
  const { fromNamedPlace, toNamedPlace, placesPending, placesFailed } =
    linkedPlaces(placeCatalog, { fromPlaceId, toPlaceId, fromCoord, toCoord });
  const [fromInterestPlace, setFromInterestPlace] = useState<InterestPlace>();
  const [toInterestPlace, setToInterestPlace] = useState<InterestPlace>();
  const fromLinkedLocation = fromCoord ?? fromPlace;
  const toLinkedLocation = toCoord ?? toPlace;
  const catalogState = useStopCatalog(getStopCatalog);
  const [fromStop, setFromStop] = useState<StopCatalogStop>();
  const [toStop, setToStop] = useState<StopCatalogStop>();
  const [fromLocation, setFromLocation] = useState<string>();
  const [toLocation, setToLocation] = useState<string>();
  const [locating, setLocating] = useState<EndpointField>();
  const locationRequest = useRef(0);
  const pendingEndpointFocus = useRef<EndpointField>(undefined);
  const [selectedItinerary, setSelectedItinerary] = useState(-1);
  const [editingTrip, setEditingTrip] = useState(false);
  const [hoveredTrip, setHoveredTrip] = useState<number>();
  const [focusedTrip, setFocusedTrip] = useState<number>();
  const [journeyItinerary, setJourneyItinerary] =
    useState<TripPlannerItinerary>();
  const refs = usePlannerFocusRefs();
  const { searchFields, focusStopSummary, planningScrollTop, planningContent } =
    refs;
  const [hoveredLeg, setHoveredLeg] = useState<number>();
  const [focusedLeg, setFocusedLeg] = useState<number>();
  const [mapLeg, setMapLeg] = useState<number>();
  const [tripRetry, setTripRetry] = useState(0);
  const [tripState, setTripState] = useState<TripState>({ status: "idle" });
  const [plannedSearch, setPlannedSearch] = useState<PlannedSearch>();
  const [editingStops, setEditingStops] = useState(false);
  const [validationError, setValidationError] = useState<PlannerMessage>();
  const [historyUnavailable, setHistoryUnavailable] = useState(false);
  const [recentTrips, setRecentTrips] = useState(() =>
    inSidebar ? loadRecentTrips() : undefined,
  );

  const catalog = catalogState.catalog;
  const transitColor = (leg: TripPlannerLeg) =>
    plannerTransitColor(leg, catalog?.plannerRouteColors);
  const lookupCatalog =
    fromLinkedLocation === null || toLinkedLocation === null
      ? catalog
      : undefined;

  useEffect(() => {
    setFromLocation(fromLinkedLocation ?? undefined);
    setToLocation(toLinkedLocation ?? undefined);
    setFromInterestPlace(fromNamedPlace);
    setToInterestPlace(toNamedPlace);
    setValidationError(undefined);
    setLocating(undefined);
    return () => {
      locationRequest.current += 1;
    };
  }, [
    fromParam,
    toParam,
    fromLinkedLocation,
    toLinkedLocation,
    fromNamedPlace,
    toNamedPlace,
  ]);

  useEffect(() => {
    if (!catalog) {
      return;
    }

    const from = resolveStopReference(catalog.stops, fromParam);
    const to = resolveStopReference(catalog.stops, toParam);
    setFromStop(from.stop);
    setToStop(to.stop);
  }, [catalog, fromParam, toParam]);

  useEffect(() => {
    setHistoryUnavailable(false);
    setEditingStops(true);
    if ((fromPlaceId && !fromNamedPlace) || (toPlaceId && !toNamedPlace)) {
      if (placesPending) {
        setTripState({ status: "loading" });
      } else {
        setTripState({ status: "error", message: { kind: "placeUnverified" } });
      }
      return;
    }
    if (!(fromLinkedLocation ?? fromParam) || !(toLinkedLocation ?? toParam)) {
      setTripState({ status: "idle" });
      return;
    }

    const { origin, destination, invalid } = linkedEndpoints(
      lookupCatalog?.stops,
      {
        fromLocation: fromLinkedLocation,
        toLocation: toLinkedLocation,
        fromParam,
        toParam,
        fromCoord: fromCoord !== null,
        toCoord: toCoord !== null,
      },
    );
    if (invalid) {
      setTripState({
        status: "error",
        message: { kind: "linkedLocationInvalid" },
      });
      return;
    }
    if (!origin || !destination) {
      setTripState({ status: "idle" });
      return;
    }
    if (origin.kind !== "stop") origin.interestPlace = fromNamedPlace;
    if (destination.kind !== "stop") destination.interestPlace = toNamedPlace;
    if (confirmPlace && (fromNamedPlace || toNamedPlace)) {
      setTripState({ status: "idle" });
      return;
    }
    if (sameEndpoint(origin, destination)) {
      setTripState({
        status: "error",
        message: sameEndpointMessage(origin, destination),
      });
      return;
    }

    const controller = new AbortController();
    setTripState({ status: "loading" });
    planTrip({
      ...tripRequestLocations(origin, destination),
      signal: controller.signal,
    })
      .then((response) => {
        if (controller.signal.aborted) {
          return;
        }
        if (!response.success) {
          setTripState({
            status: "error",
            message: tripErrorMessage(response.errorMessage),
          });
          return;
        }
        if (response.itineraries.length === 0) {
          setTripState({ status: "empty" });
          return;
        }
        setPlannedSearch({ from: origin, to: destination, response });
        setTripState({ status: "ready" });
        setSelectedItinerary(-1);
        setEditingTrip(false);
        clearTripPreview();
        setJourneyItinerary(undefined);
        setEditingStops(false);
        if (origin.kind === "stop" && destination.kind === "stop") {
          try {
            recordRecentJourney(origin.stop, destination.stop);
            if (inSidebar) setRecentTrips(loadRecentTrips());
          } catch {
            setHistoryUnavailable(true);
          }
        }
      })
      .catch(() => {
        if (!controller.signal.aborted) {
          setTripState({
            status: "error",
            message: { kind: "loadFailed" },
          });
        }
      });

    return () => controller.abort();
  }, [
    lookupCatalog,
    fromParam,
    toParam,
    fromLinkedLocation,
    toLinkedLocation,
    fromCoord,
    toCoord,
    tripRetry,
    inSidebar,
    fromPlaceId,
    toPlaceId,
    fromNamedPlace,
    toNamedPlace,
    confirmPlace,
    placesPending,
    placesFailed,
  ]);

  useLayoutEffect(() => {
    const field = pendingEndpointFocus.current;
    if (!field) return;
    pendingEndpointFocus.current = undefined;
    searchFields.current
      ?.querySelector<HTMLInputElement>(`#planner-${field}`)
      ?.focus();
  }, [fromLocation, toLocation, locating]);

  function cancelLocationLookup() {
    locationRequest.current += 1;
    setLocating(undefined);
  }

  function swapEndpoints() {
    cancelLocationLookup();
    setFromStop(toStop);
    setToStop(fromStop);
    setFromLocation(toLocation);
    setToLocation(fromLocation);
    setFromInterestPlace(toInterestPlace);
    setToInterestPlace(fromInterestPlace);
    setValidationError(undefined);
  }

  async function useNearestStop(field: EndpointField) {
    if (!catalog) return;
    const request = ++locationRequest.current;
    setLocating(field);
    setValidationError(undefined);
    try {
      const { coords } = await geoLocateCurrentPosition();
      if (request !== locationRequest.current) return;
      const nearest = findNearestStop(
        catalog.stops,
        coords.longitude,
        coords.latitude,
      );
      if (nearest) {
        pendingEndpointFocus.current = field;
        chooseStop(nearest, field);
      } else {
        setValidationError({ kind: "noNearbyStop" });
      }
    } catch {
      if (request === locationRequest.current) {
        setValidationError({ kind: "locationFailed" });
      }
    } finally {
      if (request === locationRequest.current) setLocating(undefined);
    }
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setValidationError(undefined);
    const checked = validateSearch(
      { location: fromLocation, stop: fromStop, place: fromInterestPlace },
      { location: toLocation, stop: toStop, place: toInterestPlace },
    );
    if (!("from" in checked)) {
      setValidationError(checked.error);
      return;
    }
    const { from, to } = checked;

    focusStopSummary.current = true;
    const params = {
      ...endpointParams(from, "from"),
      ...endpointParams(to, "to"),
      ...(searchParams.get("placesView")
        ? { placesView: searchParams.get("placesView") }
        : {}),
    };
    if (new URLSearchParams(params).toString() === searchParams.toString()) {
      setTripRetry((value) => value + 1);
    } else {
      setSearchParams(params);
    }
  }

  function chooseStop(stop: StopCatalogStop | null, field: EndpointField) {
    if (field === "from") {
      setFromStop(stop ?? undefined);
      setFromLocation(undefined);
      setFromInterestPlace(undefined);
    } else {
      setToStop(stop ?? undefined);
      setToLocation(undefined);
      setToInterestPlace(undefined);
    }
    setValidationError(undefined);
  }

  function chooseRecentTrip(journey: RecentJourney | null) {
    if (!journey) return;
    focusStopSummary.current = true;
    const { from, to } = journey;
    const params = { from: String(from.locid), to: String(to.locid) };
    if (
      params.from !== fromParam ||
      params.to !== toParam ||
      fromLinkedLocation !== null ||
      toLinkedLocation !== null
    ) {
      setSearchParams(params);
      return;
    }
    const origin = catalog?.stops.find((stop) => stop.locid === from.locid);
    const destination = catalog?.stops.find((stop) => stop.locid === to.locid);
    if (origin && destination) {
      chooseStop(origin, "from");
      chooseStop(destination, "to");
    }
    setTripRetry((value) => value + 1);
  }

  const response = plannedSearch?.response;
  const stopSummary = editingStops ? undefined : plannedSearch;
  const itineraries = response?.itineraries || [];
  const activeItinerary = itineraries[selectedItinerary];
  const inJourney = Boolean(
    journeyItinerary && journeyItinerary === activeItinerary,
  );
  const previewTrip =
    !inJourney && (!activeItinerary || editingTrip)
      ? (hoveredTrip ?? focusedTrip)
      : undefined;
  const highlightedLeg = hoveredLeg ?? mapLeg ?? focusedLeg;

  function clearTripPreview() {
    setHoveredTrip(undefined);
    setFocusedTrip(undefined);
  }

  usePlannerFocus(refs, {
    stopSummary,
    selectedItinerary,
    editingTrip,
    inJourney,
    directionsFooter,
  });

  function openJourney() {
    planningScrollTop.current =
      planningContent.current?.closest(".transit-nearby-results")?.scrollTop ??
      0;
    setHoveredLeg(undefined);
    setFocusedLeg(undefined);
    setJourneyItinerary(activeItinerary);
  }

  useEffect(() => {
    setHoveredLeg(undefined);
    setFocusedLeg(undefined);
    setMapLeg(undefined);
  }, [activeItinerary, selectedItinerary]);

  return {
    searchParams,
    fromParam,
    toParam,
    fromPlaceId,
    toPlaceId,
    confirmPlace,
    fromNamedPlace,
    toNamedPlace,
    placeCatalog,
    fromLinkedLocation,
    toLinkedLocation,
    fromInterestPlace,
    setFromInterestPlace,
    toInterestPlace,
    setToInterestPlace,
    fromStop,
    toStop,
    fromLocation,
    setFromLocation,
    toLocation,
    setToLocation,
    locating,
    pendingEndpointFocus,
    catalogState,
    catalog,
    transitColor,
    selectedItinerary,
    setSelectedItinerary,
    editingTrip,
    setEditingTrip,
    setHoveredTrip,
    setFocusedTrip,
    journeyItinerary,
    setJourneyItinerary,
    ...refs,
    setHoveredLeg,
    setFocusedLeg,
    setMapLeg,
    setTripRetry,
    tripState,
    plannedSearch,
    editingStops,
    setEditingStops,
    validationError,
    setValidationError,
    historyUnavailable,
    recentTrips,
    cancelLocationLookup,
    swapEndpoints,
    useNearestStop,
    submit,
    chooseStop,
    chooseRecentTrip,
    response,
    stopSummary,
    itineraries,
    activeItinerary,
    inJourney,
    previewTrip,
    highlightedLeg,
    clearTripPreview,
    openJourney,
  };
}

/** The state and actions returned by {@link useTripPlannerState}. */
export type TripPlannerState = ReturnType<typeof useTripPlannerState>;
