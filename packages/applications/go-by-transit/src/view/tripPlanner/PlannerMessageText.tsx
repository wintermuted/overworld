import React from "react";
import { Trans, useTranslation } from "react-i18next";
import type { PlannerMessage } from "./TripPlannerModel";

/** Props for {@link PlannerMessageText}. */
interface PlannerMessageTextProps {
  /** The problem to describe. */
  message: PlannerMessage;
}

const example = { example: <span translate="no" /> };

/**
 * Shows the text for a trip search or validation problem. Messages from
 * TriMet are shown as they are, marked as not to be translated.
 */
export default function PlannerMessageText({
  message,
}: PlannerMessageTextProps) {
  const { t } = useTranslation();
  switch (message.kind) {
    case "placeUnverified":
      return t("planner.messages.placeUnverified");
    case "linkedLocationInvalid":
      return (
        <Trans
          i18nKey="planner.messages.linkedLocationInvalid"
          components={example}
        />
      );
    case "sameStops":
      return t("planner.messages.sameStops");
    case "sameLocations":
      return t("planner.messages.sameLocations");
    case "uncertainLocation":
      return (
        <Trans
          i18nKey="planner.messages.uncertainLocation"
          components={{ detail: <span translate="no" /> }}
          values={{ detail: message.detail }}
        />
      );
    case "apiError":
      return <span translate="no">{message.detail}</span>;
    case "noTrip":
      return t("planner.messages.noTrip");
    case "loadFailed":
      return t("planner.messages.loadFailed");
    case "noNearbyStop":
      return t("planner.messages.noNearbyStop");
    case "locationFailed":
      return t("planner.messages.locationFailed");
    case "checkCoordinates":
      return message.field === "from" ? (
        <Trans i18nKey="planner.messages.checkOrigin" components={example} />
      ) : (
        <Trans
          i18nKey="planner.messages.checkDestination"
          components={example}
        />
      );
    case "chooseEndpoints":
      return t("planner.messages.chooseEndpoints");
  }
}
