import React from "react";
import { useTranslation } from "react-i18next";
import {
  BrowserRouter as Router,
  Route,
  Routes,
  useParams,
} from "react-router";
import MovedNotice from "../component/moved/MovedNotice";
import BookmarksViewContainer from "../view/bookmarks/container/BookmarksViewContainer";
import Home from "../view/home/Home";
import SearchHome from "../view/home/SearchHome";
import LineDetailComponent from "../view/lineDetail/component/LineDetailComponent";
import { AllLines } from "../view/lines/component/AllLines";
import { BusLines } from "../view/lines/component/BusLines";
import LinesViewComponent from "../view/lines/component/LinesViewComponent";
import { MaxLines } from "../view/lines/component/MaxLines";
import { StreetCarLines } from "../view/lines/component/StreetCarLines";
import { WES } from "../view/lines/component/WES";
import MainNavigationContainer from "../view/mainNav/containers/MainNavigationContainer";
import NearbyView, {
  NearbyDirectionsComp,
  NearbyRoutesComponent,
  NearbySimpleRouteArrivalsComp,
  NearbySimpleRoutesComp,
  NearbyStopDetailComponent,
  NearbyStopsComponent,
  NearbyTripPlannerComponent,
} from "../view/nearby/components/NearbyViewComponent";
import StopLocationViewContainer from "../view/stop/container/StopLocationViewContainer";
import StopCatalogView from "../view/stops/StopCatalogView";
import { ConnectedTripPlannerView } from "../view/tripPlanner/TripPlannerView";
import { PageTitle, PageTitleProvider, type PageTitleKey } from "./PageTitle";

/** Titles a page that has a stop, route or line ID in its URL. */
function PageTitleWithId({ page }: { page: PageTitleKey }) {
  const { id } = useParams();
  return <PageTitle page={page} id={id} />;
}

/**
 * Titles the current page and gives it its level-one heading. The routes are
 * flat, unlike the pages' nested routes, so exactly one title matches and a
 * parent page's title can't replace its child's. An unknown URL is titled
 * "Page not found".
 */
function PageTitles() {
  return (
    <Routes>
      <Route path="/" element={<PageTitle page="home" />} />
      <Route path="stops" element={<PageTitle page="stops" />} />
      <Route path="planner" element={<PageTitle page="planner" />} />
      <Route path="nearby" element={<PageTitle page="nearby" />} />
      <Route
        path="nearby/planner"
        element={<PageTitle page="nearbyPlanner" />}
      />
      <Route path="nearby/places" element={<PageTitle page="nearbyPlaces" />} />
      <Route
        path="nearby/places/:placeId"
        element={<PageTitle page="nearbyPlace" />}
      />
      <Route
        path="nearby/simple-routes"
        element={<PageTitle page="nearbyRoutes" />}
      />
      <Route
        path="nearby/simple-routes/:id"
        element={<PageTitleWithId page="route" />}
      />
      <Route
        path="nearby/directions"
        element={<PageTitle page="nearbyDirections" />}
      />
      <Route
        path="nearby/directions/arrivals"
        element={<PageTitle page="nearbyTripTimes" />}
      />
      <Route
        path="nearby/directions/trip"
        element={<PageTitle page="nearbyTripDetails" />}
      />
      <Route path="nearby/stops" element={<PageTitle page="nearbyStops" />} />
      <Route
        path="nearby/stops/:id"
        element={<PageTitleWithId page="stop" />}
      />
      <Route path="nearby/routes" element={<PageTitle page="nearbyRoutes" />} />
      <Route
        path="nearby/routes/:id"
        element={<PageTitleWithId page="route" />}
      />
      <Route
        path="homepage-backup"
        element={<PageTitle page="previousHome" />}
      />
      <Route path="stop/:id/*" element={<PageTitleWithId page="stop" />} />
      <Route path="lines" element={<PageTitle page="lines" />} />
      <Route path="lines/all" element={<PageTitle page="allLines" />} />
      <Route
        path="lines/max"
        element={<PageTitle page="maxLines" brand="MAX" />}
      />
      <Route
        path="lines/streetcar"
        element={<PageTitle page="streetcarLines" />}
      />
      <Route path="lines/bus" element={<PageTitle page="busLines" />} />
      <Route path="lines/wes" element={<PageTitle page="wes" brand="WES" />} />
      <Route path="lines/:id" element={<PageTitleWithId page="line" />} />
      <Route path="bookmarks/*" element={<PageTitle page="bookmarks" />} />
      <Route path="*" element={<PageTitle page="notFound" />} />
    </Routes>
  );
}

/**
 * Shows the stop page for the stop ID in the URL, including its route tabs
 * under `route/:routeId`.
 */
function StopLocationViewRouter() {
  const { id } = useParams();

  return <StopLocationViewContainer locationId={parseInt(id, 10)} />;
}

/** Shows placeholder text for a nearby route's details. */
function NearbyRouteDetails() {
  const { t } = useTranslation();
  return <div>{t("nearbyRouteDetails")}</div>;
}

/** Shows the main navigation and the page for the current URL. */
export default function RootAppRoutes() {
  return (
    <Router basename={process.env.PUBLIC_URL}>
      <PageTitleProvider>
        <MainNavigationContainer />
        <MovedNotice />
        <main className="main-view" tabIndex={0}>
          <PageTitles />
          <Routes>
            <Route path="/" element={<SearchHome />} />
            <Route path="stops" element={<StopCatalogView />} />
            <Route path="planner" element={<ConnectedTripPlannerView />} />
            <Route path="nearby" element={<NearbyView />}>
              <Route path="planner" element={<NearbyTripPlannerComponent />} />
              <Route path="places" element={null} />
              <Route path="places/:placeId" element={null} />
              <Route
                path="simple-routes"
                element={<NearbySimpleRoutesComp />}
              />
              <Route
                path="simple-routes/:id"
                element={<NearbySimpleRouteArrivalsComp />}
              />
              <Route path="directions" element={<NearbyDirectionsComp />} />
              <Route
                path="directions/arrivals"
                element={<NearbyDirectionsComp showTripTimes />}
              />
              <Route
                path="directions/trip"
                element={<NearbyDirectionsComp showTrip />}
              />
              <Route path="stops" element={<NearbyStopsComponent />} />
              <Route path="stops/:id" element={<NearbyStopDetailComponent />} />
              <Route path="routes" element={<NearbyRoutesComponent />} />
              <Route path="routes/:id" element={<NearbyRouteDetails />} />
            </Route>
            <Route path="/homepage-backup" element={<Home />} />
            <Route path="stop/:id/*" element={<StopLocationViewRouter />} />
            <Route path="lines" element={<LinesViewComponent />}>
              <Route path="all" element={<AllLines />} />
              <Route path={`max`} element={<MaxLines />} />
              <Route path={`streetcar`} element={<StreetCarLines />} />
              <Route path={`bus`} element={<BusLines />} />
              <Route path={`wes`} element={<WES />} />
              <Route path={`:id`} element={<LineDetailComponent />} />
            </Route>
            <Route path="bookmarks/*" element={<BookmarksViewContainer />} />
          </Routes>
        </main>
      </PageTitleProvider>
    </Router>
  );
}
