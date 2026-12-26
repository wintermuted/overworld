import { Card, CardBody, CardHeader } from "@wintermuted/ui-react";
import React from "react";
import { useTranslation } from "react-i18next";
import FontAwesome from "react-fontawesome";

/** Shows a card welcoming the user and describing Go By Transit. */
export function InfoCard() {
  const { t } = useTranslation();
  return (
    <Card>
      <CardHeader as="h2" className="transit-h5-style">
        <FontAwesome name="circle-info" />
        {t("home.info.title")}
      </CardHeader>
      <CardBody style={{ fontSize: "1.25rem" }}>{t("home.info.body")}</CardBody>
    </Card>
  );
}
