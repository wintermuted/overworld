import { Card, CardBody, CardHeader, CardText } from "@wintermuted/ui-react";
import React from "react";
import { useTranslation } from "react-i18next";
/** Shows a card that holds the place for a line's map. */
export function MapCard() {
  const { t } = useTranslation();
  return (
    <Card>
      <CardHeader as="h2" className="transit-h5-style">
        {t("lines.mapCard.title")}
      </CardHeader>
      <CardBody>
        <CardText>
          <p>{t("lines.mapCard.placeholder")}</p>
        </CardText>
      </CardBody>
    </Card>
  );
}
