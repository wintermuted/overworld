import React from "react";

import { Outlet } from "react-router-dom";
import "./LinesViewComponent.scss";
import ServiceNavigation from "./ServiceNavigation";

/** Shows the lines section: the service tabs and the selected child route. */
export default function LinesViewComponent() {
  return (
    <div id="lines-view">
      <br />
      <ServiceNavigation />
      <Outlet />
    </div>
  );
}
