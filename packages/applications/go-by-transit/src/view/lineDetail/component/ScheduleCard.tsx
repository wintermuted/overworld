import { Card, CardBody, CardHeader } from "@wintermuted/ui-react";
import React from "react";
import { useTranslation } from "react-i18next";
import FrequentServiceIndicator from "../../../component/route/FrequentServiceIndicator";
import { LineScheduleInfo } from "../../../data/trimet/schedules/maxLightRail";

/** Props for {@link ScheduleCard}. */
interface ScheduleCardParams {
  /**
   * The line's schedule information. If it is `undefined` or has no frequent
   * service, nothing is shown.
   */
  routeSchedule: LineScheduleInfo | undefined;
}

/**
 * Shows a card saying the line has frequent service, or nothing for lines
 * without frequent service information.
 */
export function ScheduleCard({ routeSchedule }: ScheduleCardParams) {
  const { t } = useTranslation();
  if (!routeSchedule?.frequentService) {
    return null;
  }
  return (
    <Card>
      <CardHeader as="h2" className="transit-h5-style">
        {t("lines.scheduleCard.title")}
      </CardHeader>
      <CardBody>
        <FrequentServiceIndicator
          frequentService={routeSchedule.frequentService}
        />
      </CardBody>
    </Card>
  );
}
