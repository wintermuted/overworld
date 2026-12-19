import {
  Card,
  CardBody,
  CardHeader,
  CardText
} from "@wintermuted/ui-react";
import React from "react";
/** Shows a card that holds the place for a line's map. */
export function MapCard() {
  return (
    <Card>
      <CardHeader as="h5">Map</CardHeader>
      <CardBody>
        <CardText>
          <p>Map goes here</p>
        </CardText>
      </CardBody>
    </Card>
  );
}
