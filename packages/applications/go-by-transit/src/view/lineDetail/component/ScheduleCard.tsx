import { Card, CardBody, CardHeader, CardText } from "@wintermuted/ui-react";
import { useTimeDisplay } from "@overworld/ui";
import React from "react";
import { Trans, useTranslation } from "react-i18next";
import { TrimetRoute } from "../../../api/trimet/interfaces/routes";
import FrequentServiceIndicator from "../../../component/route/FrequentServiceIndicator";
import { LineScheduleInfo } from "../../../data/trimet/schedules/maxLightRail";

/**
 * The placeholder start of service, 5:00 AM in TriMet's time zone, as a
 * timestamp in milliseconds on a fixed winter day.
 */
const SERVICE_START = Date.UTC(2026, 0, 5, 13);
/**
 * The placeholder end of service, 12:00 PM in TriMet's time zone, as a
 * timestamp in milliseconds on a fixed winter day.
 */
const SERVICE_END = Date.UTC(2026, 0, 5, 20);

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
  const { t } = useTranslation();
  const { formatTime } = useTimeDisplay();
  return (
    <Card>
      <CardHeader as="h5">{t("lines.scheduleCard.title")}</CardHeader>
      <CardBody>
        <CardText>
          <>
            {routeSchedule && routeSchedule.frequentService && (
              <FrequentServiceIndicator
                frequentService={routeSchedule.frequentService}
              />
            )}
            <Trans
              t={t}
              i18nKey="lines.scheduleCard.hours"
              values={{
                start: formatTime(SERVICE_START),
                end: formatTime(SERVICE_END),
              }}
              components={{ strong: <strong />, time: <time translate="no" /> }}
            />
            <br />
            <strong>{t("lines.scheduleCard.connections")}</strong>
            <br />
            <strong>{t("lines.scheduleCard.areasServed")}</strong>
          </>
        </CardText>
      </CardBody>
    </Card>
  );
}
