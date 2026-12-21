import React from "react";
import {
  SystemAlertsCard as SharedSystemAlertsCard,
  type SystemAlertsCardProps,
} from "@overworld/ui/alerts";
import Loading from "../loading/Loading";

/** Shows TriMet's system-wide alerts, with the app's loading indicator. */
export function SystemAlertsCard(
  props: Omit<SystemAlertsCardProps, "loadingContent">,
) {
  return <SharedSystemAlertsCard {...props} loadingContent={<Loading />} />;
}
