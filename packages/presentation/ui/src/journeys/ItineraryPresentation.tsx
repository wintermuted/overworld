import {
  faBus,
  faPersonWalking,
  faRoute,
  faTrain,
  faTrainTram,
} from "@fortawesome/free-solid-svg-icons";
import type {
  TripPlannerItinerary,
  TripPlannerLeg,
} from "@overworld/trimet-client";
import { isolate, METERS_PER_MILE, useFormatters } from "@overworld/i18n";
import React from "react";
import { Trans, useTranslation } from "react-i18next";
import { ActionDisclosure } from "@wintermuted/ui-react";
import FontAwesome from "react-fontawesome";
import { useTimeDisplay } from "../TimeDisplay";
import type { UiTranslate } from "../timeUtils";
import { DirectionsStopPair } from "./DirectionsStopPair";
import {
  LegTime,
  LegTimeRange,
  timeValue,
  usePlannedTimes,
} from "./PlannedTime";
import { modeName, modeRoute } from "./travelModes";
import { headingName } from "./headings";
import "./ItineraryPresentation.scss";

/** A function that returns the CSS color for a transit leg's icon. */
export type TransitLegColor = (leg: TripPlannerLeg) => string;

/**
 * Returns a stop's description and ID for display, such as "Main St (1234)",
 * falling back to "Stop 1234" or a placeholder when details are missing.
 * TriMet's stop names and IDs are marked not to be translated.
 *
 * @param t - Translates `ui` keys.
 * @param location - The stop, if TriMet gave one.
 */
function formatStop(
  t: UiTranslate,
  location?: TripPlannerLeg["from"],
): React.ReactNode {
  if (!location?.description) {
    return location?.stopId ? (
      <Trans
        t={t}
        i18nKey="journeys.stopId"
        values={{ id: location.stopId }}
        components={{ id: <span translate="no" /> }}
      />
    ) : (
      t("journeys.stopUnavailable")
    );
  }
  return (
    <span translate="no">
      {location.stopId
        ? t("journeys.stopNameId", {
            name: isolate(location.description),
            id: location.stopId,
          })
        : location.description}
    </span>
  );
}

/**
 * Returns whether a leg is ridden rather than walked. A leg TriMet gives no
 * mode counts as transit, as its "Transit" heading in the directions shows.
 */
function isTransitLeg(leg: TripPlannerLeg): boolean {
  return leg.mode !== "Walk";
}

/**
 * Returns the number of transfers in an itinerary, never less than `0`. Uses
 * TriMet's count when given, otherwise one less than the number of transit
 * legs, which is how many "Transfer" marks the directions show.
 *
 * @returns The number of transfers, or `undefined` when TriMet gives no count
 * and the itinerary has no legs.
 */
export function transferCount(
  itinerary: TripPlannerItinerary,
): number | undefined {
  if (itinerary.numberOfTransfers !== undefined)
    return Math.max(0, itinerary.numberOfTransfers);
  if (!itinerary.legs.length) return undefined;
  return Math.max(0, itinerary.legs.filter(isTransitLeg).length - 1);
}

/**
 * Returns a leg's heading: "Walk", the mode and route name such as
 * "Bus · 20", or "Transit" when neither is known. Modes are translated, and
 * TriMet's route names are marked not to be translated.
 *
 * @param t - Translates `ui` keys.
 * @param leg - The leg to name.
 */
function legTitle(t: UiTranslate, leg: TripPlannerLeg): React.ReactNode {
  if (leg.mode === "Walk") {
    return t("journeys.walk");
  }
  const mode = leg.mode?.trim();
  const routeName = leg.route?.name || leg.route?.number;
  if (mode && routeName) return modeRoute(t, mode, routeName);
  if (mode) return modeName(t, mode) ?? <bdi translate="no">{mode}</bdi>;
  return routeName ? (
    <bdi translate="no">{routeName}</bdi>
  ) : (
    t("journeys.transit")
  );
}

/**
 * Returns the Font Awesome icon for a travel mode, such as a bus or train,
 * falling back to a generic route icon for unknown modes.
 */
function legIcon(mode?: string) {
  const name = mode?.trim().toLowerCase() || "";
  if (name === "walk" || name === "walking") return faPersonWalking;
  if (/\b(bus|fx)\b/.test(name)) return faBus;
  if (/\b(light rail|max|streetcar|tram)\b/.test(name)) return faTrainTram;
  if (/\b(rail|train|wes)\b/.test(name)) return faTrain;
  return faRoute;
}

/**
 * Shows the icon for a leg's travel mode. Transit icons take the color from
 * `transitColor` when it is given; walking icons are never colored.
 */
function LegIcon({
  leg,
  transitColor,
}: {
  leg: TripPlannerLeg;
  transitColor?: TransitLegColor;
}) {
  const {
    iconName,
    icon: [width, height, , , paths],
  } = legIcon(leg.mode);
  const walking = iconName === "person-walking";
  return (
    <svg
      className={`transit-planner-leg-icon${walking ? " transit-planner-leg-icon--walk" : ""}`}
      style={walking ? undefined : { color: transitColor?.(leg) }}
      data-icon={iconName}
      viewBox={`0 0 ${width} ${height}`}
      aria-hidden="true"
      focusable="false"
    >
      {[paths].flat().map((path) => (
        <path key={path} d={path} />
      ))}
    </svg>
  );
}

/**
 * Shows the step-by-step directions for a planned trip, with where to board
 * and get off each leg and the planned times.
 *
 * `headingRef` receives the focusable "Journey directions" heading, and
 * `transitColor` colors the transit leg icons.
 */
export function JourneyDirections({
  itinerary,
  headingRef,
  transitColor,
}: {
  itinerary: TripPlannerItinerary;
  headingRef: React.Ref<HTMLHeadingElement>;
  transitColor?: TransitLegColor;
}) {
  const { t } = useTranslation("ui");
  const { formatTime } = useTimeDisplay();
  const times = usePlannedTimes(itinerary);
  const start = timeValue(formatTime, times.start, itinerary.startTime);
  const end = timeValue(formatTime, times.end, itinerary.endTime);
  return (
    <>
      <header className="transit-journey-header">
        <h2 tabIndex={-1} ref={headingRef}>
          {t("journeys.directionsHeading")}
        </h2>
        <p>{t("journeys.plannedTimes")}</p>
        {itinerary.startTime && itinerary.endTime && (
          <p>
            <Trans
              t={t}
              i18nKey="journeys.plannedTrip"
              values={{ start: start.text, end: end.text }}
              components={{ start: start.element, end: end.element }}
            />
          </p>
        )}
      </header>
      {itinerary.legs.length ? (
        <ol className="transit-journey-steps" aria-label={t("journeys.steps")}>
          {itinerary.legs.map((leg, index) => {
            const walking = /^walk(?:ing)?$/i.test(leg.mode?.trim() ?? "");
            const hasRoute =
              !walking && Boolean(leg.route?.name || leg.route?.number);
            const direction = leg.direction || leg.route?.direction;
            const heading = direction && headingName(t, direction);
            return (
              <li className="transit-planner-leg" key={index}>
                <h3>
                  <LegIcon leg={leg} transitColor={transitColor} />
                  {legTitle(t, leg)}
                </h3>
                {!walking && direction && heading !== null && (
                  <p className="transit-planner-leg-time">
                    <Trans
                      t={t}
                      i18nKey="journeys.direction"
                      values={{ direction: heading ?? direction }}
                      components={{
                        direction: heading ? <span /> : <span translate="no" />,
                      }}
                    />
                  </p>
                )}
                <dl>
                  <dt>
                    {walking
                      ? t("journeys.startWalking")
                      : hasRoute
                        ? t("journeys.boardAt")
                        : t("journeys.startAt")}
                  </dt>
                  <dd>
                    {formatStop(t, leg.from)}
                    <LegTime
                      time={leg.startTime}
                      at={times.legs[index].start}
                    />
                  </dd>
                  <dt>
                    {hasRoute ? t("journeys.getOffAt") : t("journeys.arriveAt")}
                  </dt>
                  <dd>
                    {formatStop(t, leg.to)}
                    <LegTime time={leg.endTime} at={times.legs[index].end} />
                  </dd>
                </dl>
              </li>
            );
          })}
        </ol>
      ) : (
        <p>{t("journeys.noSteps")}</p>
      )}
    </>
  );
}

/**
 * Shows a collapsible trip planner section with a caret, and an optional edit
 * button in its header.
 *
 * With `headingId`, the title is an `h2` with that ID; otherwise it is an
 * `h3`. `onCollapse` is called when the section collapses, and `edit` sets
 * the edit button's label, ref and click handler. Without `edit`, no edit
 * button is shown.
 */
export function PlannerDisclosure({
  title,
  children,
  onCollapse,
  headingId,
  edit,
}: {
  title: string;
  children: React.ReactNode;
  onCollapse?: () => void;
  headingId?: string;
  edit?: {
    label: string;
    buttonRef: React.Ref<HTMLButtonElement>;
    onClick: () => void;
  };
}) {
  return (
    <ActionDisclosure
      title={title}
      headingId={headingId}
      headingLevel={headingId ? 2 : 3}
      onCollapse={onCollapse}
      indicator={<FontAwesome name="caret-right" aria-hidden="true" />}
      classNames={{
        header: "transit-planner-disclosure-header",
        heading: "transit-planner-disclosure-heading",
        action: "transit-planner-edit",
      }}
      action={
        edit && {
          ...edit,
          icon: <FontAwesome name="pencil" aria-hidden="true" />,
        }
      }
    >
      {children}
    </ActionDisclosure>
  );
}

/**
 * Shows a collapsible list of an itinerary's legs, with stops, times, duration
 * and distance, and marks where the rider transfers.
 *
 * `index` is the 0-based option number. With `highlight`, each leg can be
 * focused, the leg at `highlight.leg` is highlighted, and `highlight.onHover`
 * and `highlight.onFocus` are called with a leg's index when it is hovered or
 * focused, and with no index when it no longer is or the list collapses.
 */
export function ItineraryDetails({
  itinerary,
  index,
  highlight,
  transitColor,
}: {
  itinerary: TripPlannerItinerary;
  index: number;
  transitColor?: TransitLegColor;
  highlight?: {
    leg?: number;
    onHover: (leg?: number) => void;
    onFocus: (leg?: number) => void;
  };
}) {
  let transitLegSeen = false;
  const { t } = useTranslation("ui");
  const { formatDistance } = useFormatters();
  const times = usePlannedTimes(itinerary);

  return (
    <div className="transit-planner-itinerary-detail">
      <PlannerDisclosure
        title={t("journeys.directions")}
        onCollapse={() => {
          highlight?.onHover();
          highlight?.onFocus();
        }}
      >
        {itinerary.partial && (
          <p className="transit-planner-partial" role="status">
            {t("journeys.partial")}
          </p>
        )}
        <ol aria-label={t("journeys.itinerarySteps", { number: index + 1 })}>
          {itinerary.legs.map((leg, legIndex) => {
            const isTransit = isTransitLeg(leg);
            const showTransfer = isTransit && transitLegSeen;
            if (isTransit) {
              transitLegSeen = true;
            }
            const heading = leg.direction && headingName(t, leg.direction);

            return (
              <li
                className={`transit-planner-leg${highlight?.leg === legIndex ? " transit-planner-leg--highlighted" : ""}`}
                key={leg.id || `${index}-${legIndex}`}
                tabIndex={highlight ? 0 : undefined}
                onPointerEnter={
                  highlight
                    ? (event) => {
                        if (event.pointerType !== "touch")
                          highlight.onHover(legIndex);
                      }
                    : undefined
                }
                onPointerLeave={
                  highlight ? () => highlight.onHover() : undefined
                }
                onFocus={
                  highlight ? () => highlight.onFocus(legIndex) : undefined
                }
                onBlur={highlight ? () => highlight.onFocus() : undefined}
              >
                {showTransfer && (
                  <div className="transit-planner-transfer">
                    {t("journeys.transfer")}
                  </div>
                )}
                <div>
                  <LegIcon leg={leg} transitColor={transitColor} />
                  <strong>{legTitle(t, leg)}</strong>
                  {leg.direction && heading !== null && (
                    <span>
                      {" · "}
                      {heading ?? <span translate="no">{leg.direction}</span>}
                    </span>
                  )}
                </div>
                <DirectionsStopPair
                  from={formatStop(t, leg.from)}
                  to={formatStop(t, leg.to)}
                />
                {(leg.startTime || leg.endTime) && (
                  <p className="transit-planner-leg-time">
                    <LegTimeRange
                      start={leg.startTime}
                      end={leg.endTime}
                      startAt={times.legs[legIndex].start}
                      endAt={times.legs[legIndex].end}
                    />
                  </p>
                )}
                {(leg.duration !== undefined || leg.distance !== undefined) && (
                  <p className="transit-planner-leg-distance">
                    {leg.duration !== undefined &&
                      t("time.minutes", { count: leg.duration })}
                    {leg.duration !== undefined &&
                      leg.distance !== undefined &&
                      " · "}
                    {leg.distance !== undefined &&
                      formatDistance(leg.distance * METERS_PER_MILE)}
                  </p>
                )}
              </li>
            );
          })}
        </ol>
      </PlannerDisclosure>
    </div>
  );
}

/**
 * Returns a short label for a leg in a trip option summary, such as "Walk",
 * "MAX Blue Line" or "Bus 20", or a placeholder when details are missing.
 * Modes are translated, and TriMet's route names and numbers are marked not to
 * be translated.
 *
 * @param t - Translates `ui` keys.
 * @param leg - The leg to label.
 */
function optionLegLabel(t: UiTranslate, leg: TripPlannerLeg): React.ReactNode {
  const mode = leg.mode?.trim();
  const name = leg.route?.name?.trim();
  const number = leg.route?.number?.trim();
  if (legIcon(mode) === faPersonWalking) return t("journeys.walk");
  const maxLine = name?.match(/^(MAX \w+ Line)(?: to |$)/i);
  if (maxLine) return <bdi translate="no">{maxLine[1]}</bdi>;
  if (
    mode?.toLowerCase() === "bus" &&
    number &&
    /^\d+$/.test(number) &&
    !/^FX\b/i.test(name || "")
  ) {
    return (
      <Trans
        t={t}
        i18nKey="journeys.busRoute"
        values={{ route: number }}
        components={{ route: <bdi translate="no" /> }}
      />
    );
  }
  if (name) return <bdi translate="no">{name}</bdi>;
  if (mode && number) return modeRoute(t, mode, number);
  if (mode) return modeName(t, mode) ?? <bdi translate="no">{mode}</bdi>;
  return number ? (
    <bdi translate="no">{number}</bdi>
  ) : (
    t("journeys.legUnavailable")
  );
}

/**
 * Shows a summary of one trip option: its times, duration, the legs in order
 * and the number of transfers.
 *
 * `index` is the 0-based option number, and `current` marks the option as the
 * current trip.
 */
export function TripOptionSummary({
  itinerary,
  index,
  current,
  transitColor,
}: {
  itinerary: TripPlannerItinerary;
  index: number;
  current: boolean;
  transitColor?: TransitLegColor;
}) {
  const { startTime, endTime, duration, legs } = itinerary;
  const transfers = transferCount(itinerary);
  const { t } = useTranslation("ui");
  const { formatTime } = useTimeDisplay();
  const times = usePlannedTimes(itinerary);
  const start = timeValue(formatTime, times.start, startTime);
  const end = timeValue(formatTime, times.end, endTime);
  const schedule =
    startTime && endTime ? (
      <Trans
        t={t}
        i18nKey="journeys.schedule"
        values={{ start: start.text, end: end.text }}
        components={{ start: start.element, end: end.element }}
      />
    ) : startTime || endTime ? (
      <Trans
        t={t}
        i18nKey={startTime ? "journeys.departs" : "journeys.arrives"}
        values={{ time: startTime ? start.text : end.text }}
        components={{ time: startTime ? start.element : end.element }}
      />
    ) : (
      t("journeys.timesUnavailable")
    );
  const meta = [
    t("journeys.option", { number: index + 1 }),
    transfers !== undefined && t("journeys.transfers", { count: transfers }),
    current && t("journeys.currentTrip"),
  ].filter(Boolean);
  return (
    <>
      <span className="transit-planner-option-timing">
        <strong>{schedule}</strong>
        <span className="transit-planner-option-duration">
          {duration !== undefined
            ? t("time.minutes", { count: duration })
            : t("journeys.durationUnavailable")}
        </span>
      </span>
      {legs.length > 0 ? (
        <span className="transit-planner-option-route">
          {legs.map((leg, legIndex) => (
            <span className="transit-planner-option-step" key={legIndex}>
              {legIndex > 0 && (
                <>
                  <span className="wm-sr-only">{t("journeys.then")} </span>
                  <span
                    className="transit-planner-option-chevron"
                    aria-hidden="true"
                  >
                    {t("journeys.nextStep")}
                  </span>
                </>
              )}
              <span className="transit-planner-option-leg">
                <LegIcon leg={leg} transitColor={transitColor} />
                <span>{optionLegLabel(t, leg)}</span>
              </span>
            </span>
          ))}
        </span>
      ) : (
        <span className="transit-planner-option-meta">
          {t("journeys.routeUnavailable")}
        </span>
      )}
      <span className="transit-planner-option-meta">{meta.join(" · ")}</span>
    </>
  );
}
