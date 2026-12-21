import { Card, CardBody, CardText, CardTitle } from "@wintermuted/ui-react";
import React from "react";
import { Trans, useTranslation } from "react-i18next";

/** The placeholder route numbers listed as also serving the stop. */
const PLACEHOLDER_ROUTES = "56, 54";

/** Props for {@link InfoCard}. */
interface InfoCardParams {
  /** The name shown in the schedule heading. */
  id: string;
}

/** Shows a card with placeholder schedule and connecting-route text. */
export function InfoCard({ id }: InfoCardParams) {
  const { t } = useTranslation();
  return (
    <Card>
      {/*<Card.Header>Stop Info</Card.Header>*/}
      <CardBody>
        <CardTitle as="h6">
          <Trans
            t={t}
            i18nKey="nearbyPlaces.infoCard.schedule"
            values={{ name: id }}
            components={{ name: <span translate="no" /> }}
          />
        </CardTitle>
        <CardText>{t("nearbyPlaces.infoCard.hours")}</CardText>
        <hr />
        <CardTitle as="h6">{t("nearbyPlaces.infoCard.alsoServes")}</CardTitle>
        <CardText translate="no">{PLACEHOLDER_ROUTES}</CardText>
      </CardBody>
    </Card>
  );
}
