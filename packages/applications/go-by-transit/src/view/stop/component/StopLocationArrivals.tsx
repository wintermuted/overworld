import React from "react";
import { Route, Routes } from "react-router-dom";
import { ArrivalData } from "../../../api/trimet/interfaces/arrivals";
import StopLocationArrivalsTable from "./StopLocationArrivalsTable";

/** Props for {@link StopLocationArrivals}. */
interface Props {
  /** The arrivals and location data for the stop. */
  arrivalData: ArrivalData;
}

/**
 * Shows a stop's arrivals, for all routes or, under `route/:routeId` below
 * the stop page's URL, for one route.
 */
function StopLocationArrivals({ arrivalData }: Props) {
  return (
    <Routes>
      <Route
        index
        element={<StopLocationArrivalsTable arrivalData={arrivalData} />}
      />
      <Route
        path="route/:routeId"
        element={<StopLocationArrivalsTable arrivalData={arrivalData} />}
      />
    </Routes>
  );
}

export default StopLocationArrivals;
