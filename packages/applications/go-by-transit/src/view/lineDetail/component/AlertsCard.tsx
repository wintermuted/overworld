import React from "react";
import { StopAlertsCard, type StopAlertsCardProps } from "@overworld/ui/alerts";
import { getAlertsForStop } from "../../../api/trimet/alertScopes";
import RouteIndicator from "../../../component/route/RouteIndicator";
import Loading from "../../loading/Loading";

/**
 * Props for {@link AlertsCard}: the {@link StopAlertsCard} props, minus the
 * loading content and route indicator that this card supplies itself.
 *
 * - `stopId`: the TriMet location ID of the stop. Only alerts that apply to
 *   this stop are shown.
 */
type Props = Omit<
  StopAlertsCardProps,
  "loadingContent" | "renderRouteIndicator"
> & { stopId: number };

/** Shows the service alerts that apply to one stop. */
export function AlertsCard({ alertsData, stopId, ...props }: Props) {
  return (
    <StopAlertsCard
      {...props}
      alertsData={
        alertsData === undefined
          ? undefined
          : getAlertsForStop(alertsData, stopId)
      }
      loadingContent={<Loading />}
      renderRouteIndicator={(id) => <RouteIndicator routeId={id} />}
    />
  );
}
