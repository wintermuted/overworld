import {
  Card,
  CardBody,
  CardText,
  CardTitle
} from "@wintermuted/ui-react";
import React from "react";
/** Props for {@link InfoCard}. */
interface InfoCardParams {
  /** The name shown in the schedule heading. */
  id: string;
}

/** Shows a card with placeholder schedule and connecting-route text. */
export function InfoCard({ id }: InfoCardParams) {
  return (
    <Card>
      {/*<Card.Header>Stop Info</Card.Header>*/}
      <CardBody>
        <CardTitle as="h6">{id} schedule:</CardTitle>
        <CardText>5:00 to 23:30</CardText>
        <hr />
        <CardTitle as="h6">Stop also serves:</CardTitle>
        <CardText>56, 54</CardText>
      </CardBody>
    </Card>
  );
}
