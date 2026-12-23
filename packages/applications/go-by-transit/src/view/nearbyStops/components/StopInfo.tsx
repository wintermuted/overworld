import { Card, CardBody, CardHeader } from "@wintermuted/ui-react";
import { useFormatters } from "@overworld/i18n";
import React from "react";
import { Trans, useTranslation } from "react-i18next";

import StopLocationIndicator from "../../../component/stop/StopLocationIndicator";
import { StopLocationWithDistance } from "../../../state/arrivals/formatStopLocations";
import "./StopInfo.css";
import StopRouteListing from "./StopRouteListing";

/** Props for {@link StopInfo}. */
interface Props {
  /** The stop to show. When unset, nothing is shown. */
  stopLocation: StopLocationWithDistance;
}

/**
 * Shows a card with a stop's name, direction, distance and the
 * routes that serve it.
 */
export default function StopInfo({ stopLocation }: Props) {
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
              i18nKey={
                stopLocation.dir
                  ? "nearbyStops.stop.heading"
                  : "nearbyStops.stop.headingNoDirection"
              }
              values={{
                desc: stopLocation.desc,
                dir: stopLocation.dir,
                distance: formatDistance(stopLocation.distance),
              }}
              components={{
                desc: <bdi className="stop-info-name" translate="no" />,
                dir: <bdi translate="no" />,
              }}
            />
          </span>
        </h3>
      </CardHeader>
      <CardBody>
        <StopRouteListing routes={stopLocation.route} />
      </CardBody>
    </Card>
  );
}
