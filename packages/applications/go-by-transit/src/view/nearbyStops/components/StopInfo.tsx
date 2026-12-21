import { Card, CardBody, CardHeader } from "@wintermuted/ui-react";
import { useFormatters } from "@overworld/i18n";
import React from "react";
import { Trans, useTranslation } from "react-i18next";
import { TrimetRoute } from "../../../api/trimet/interfaces/types";
import StopLocationIndicator from "../../../component/stop/StopLocationIndicator";
import { StopLocationWithDistance } from "../../../state/arrivals/formatStopLocations";
import "./StopInfo.css";
import StopRouteListing from "./StopRouteListing";

/** Props for {@link StopInfo}. */
interface Props {
  /** The stop to show. When unset, nothing is shown. */
  stopLocation: StopLocationWithDistance;
  /** Called when the user clicks a route, with that route. */
  onClick: (route: TrimetRoute) => void;
}

/**
 * Shows a card with a stop's name, direction, distance and the
 * routes that serve it.
 */
export default function StopInfo({ stopLocation, onClick }: Props) {
  const { t } = useTranslation();
  const { formatDistance } = useFormatters();
  if (!stopLocation) {
    return null;
  }

  const id = stopLocation.locid ? stopLocation.locid : stopLocation.id;
  return (
    <Card className="stop-info-header">
      <CardHeader>
        <h3 style={{ fontSize: "1rem" }}>
          <StopLocationIndicator locationId={id} />
          <span className="stop-info">
            <Trans
              t={t}
              i18nKey="nearbyStops.stop.heading"
              values={{ desc: stopLocation.desc, dir: stopLocation.dir }}
              components={{
                desc: <span translate="no" />,
                dir: <span translate="no" />,
              }}
            />
          </span>
          <span>
            {t("nearbyStops.stop.distance", {
              distance: formatDistance(stopLocation.distance),
            })}
          </span>
        </h3>
      </CardHeader>
      <CardBody>
        <StopRouteListing routes={stopLocation.route} onClick={onClick} />
      </CardBody>
    </Card>
  );
}
