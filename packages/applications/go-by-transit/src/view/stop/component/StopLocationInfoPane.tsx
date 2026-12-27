import {
  Badge,
  Card,
  CardHeader,
  ListGroup,
  ListItem,
} from "@wintermuted/ui-react";
import React from "react";
import { useTranslation } from "react-i18next";
import { useTimeDisplay } from "@overworld/ui";
import { ArrivalData } from "../../../api/trimet/interfaces/arrivals";

/** Props for {@link LocationInfoPane}. */
interface LocationInfoPaneProps {
  /** The arrival data for the stop. Its first location is the one shown. */
  arrivalData: ArrivalData;
}

/**
 * Shows a card with a stop's ID, direction, coordinates and passenger code,
 * and the time its arrivals were queried, to the second, with the reader's
 * clock and time zone settings.
 */
function LocationInfoPane({ arrivalData }: LocationInfoPaneProps) {
  const { t } = useTranslation();
  const { formatTime } = useTimeDisplay();
  const location = arrivalData.location[0];

  return (
    <Card>
      <CardHeader as="h3" className="transit-h5-style">
        {t("stops.stop.info.title")}
      </CardHeader>
      <ListGroup>
        <ListItem>
          <strong>{t("stops.stop.info.id")}</strong>
          <Badge>
            <span translate="no">{location.id}</span>
          </Badge>
        </ListItem>
        <ListItem>
          <strong>{t("stops.stop.info.direction")}</strong>{" "}
          <span translate="no">{location.dir}</span>
        </ListItem>
        <ListItem>
          <strong>{t("stops.stop.info.queried")}</strong>{" "}
          <bdi>{formatTime(arrivalData.queryTime, undefined, true)}</bdi>
        </ListItem>
        <ListItem>
          <strong>{t("stops.stop.info.latLng")}</strong>{" "}
          {/* Coordinates read left to right in every language. */}
          <span translate="no" dir="ltr">
            {location.lat} / {location.lng}
          </span>
        </ListItem>
        <ListItem>
          <strong>{t("stops.stop.info.passengerCode")}</strong>{" "}
          <span translate="no">{location.passengerCode}</span>
        </ListItem>
      </ListGroup>
    </Card>
  );
}

export default LocationInfoPane;
