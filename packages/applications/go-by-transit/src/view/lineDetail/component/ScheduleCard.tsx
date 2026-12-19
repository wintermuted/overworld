import {
  Card,
  CardBody,
  CardHeader,
  CardText
} from "@wintermuted/ui-react";
import React from "react";
import { TrimetRoute } from "../../../api/trimet/interfaces/routes";
import FrequentServiceIndicator from "../../../component/route/FrequentServiceIndicator";
import { LineScheduleInfo } from "../../../data/trimet/schedules/maxLightRail";

/** Props for {@link ScheduleCard}. */
interface ScheduleCardParams {
  /**
   * The line's schedule information. If it is `undefined` or has no frequent
   * service, no frequent service indicator is shown.
   */
  routeSchedule: LineScheduleInfo;
  /** The route the schedule is for. Currently unused. */
  route: TrimetRoute;
}

/** Shows a card with a line's frequent service, hours and connections. */
export function ScheduleCard({ routeSchedule, route }: ScheduleCardParams) {
  return (
    <Card>
      <CardHeader as="h5">Schedule</CardHeader>
      <CardBody>
        <CardText>
          <>
            {routeSchedule && routeSchedule.frequentService && (
              <FrequentServiceIndicator
                frequentService={routeSchedule.frequentService}
              />
            )}
            <strong>Hours of Operation:</strong> 5:00 AM - 12:00 PM
            <br />
            <strong>Connections:</strong>
            <br />
            <strong>Areas served:</strong>
          </>
        </CardText>
      </CardBody>
    </Card>
  );
}
