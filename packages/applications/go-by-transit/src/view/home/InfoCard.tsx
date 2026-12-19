import { Card, CardBody, CardHeader } from "@wintermuted/ui-react";
import React from "react";
import FontAwesome from "react-fontawesome";

/** Shows a card welcoming the user and describing Go By Transit. */
export function InfoCard() {
  return (
    <Card>
      <CardHeader as="h5">
        <FontAwesome name="circle-info" />
        Welcome to Go By Transit
      </CardHeader>
      <CardBody style={{ fontSize: "1.25rem" }}>
        Go By Transit is a web service that can be used to get useful
        information about the state of the Trimet Transit Service.
      </CardBody>
    </Card>
  );
}
