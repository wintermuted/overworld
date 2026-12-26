import { Card, CardBody, CardHeader } from "@wintermuted/ui-react";
import React from "react";
import { useTranslation } from "react-i18next";
import { Alert } from "../../../api/trimet/interfaces/alertsData";
import { TrimetRoute } from "../../../api/trimet/interfaces/routes";
import LineDetailViewStops from "./LineDetailViewStops";

/** Props for {@link StopsCard}. */
interface StopsCardParams {
  /** The route whose stops to show. */
  route: TrimetRoute;
  /** The route's alerts, used to mark the stops they affect. */
  alertsData: Alert[];
}

/** Shows a card with a route's stops in each direction. */
export function StopsCard({ route, alertsData }: StopsCardParams) {
  const { t } = useTranslation();
  return (
    <Card>
      <CardHeader as="h2" className="transit-h5-style">
        {t("lines.stopsCard.title")}
      </CardHeader>
      <CardBody>
        <LineDetailViewStops route={route} alertsData={alertsData} />
      </CardBody>
    </Card>
  );
}
