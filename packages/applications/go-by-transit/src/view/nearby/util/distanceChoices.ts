import { useMemo } from "react";
import {
  METERS_PER_FOOT,
  measurementSystem,
  useFormatters,
  type MeasurementSystem,
} from "@overworld/i18n";

/** One distance a select offers. */
export interface DistanceChoice {
  /**
   * The option's value, in the unit the select stores: feet for the search
   * radius and meters for the distance from a trip.
   */
  value: number;
  /** The distance in `unit`, as the option's label shows it. */
  amount: number;
  /** The unit the option's label shows. */
  unit: "foot" | "meter" | "kilometer";
}

/** A {@link DistanceChoice} with its label formatted for the app's language. */
export interface LabeledDistanceChoice extends DistanceChoice {
  /** The formatted distance, such as "1,000 ft" or "1.5 km". */
  label: string;
}

/** The distances a select offers in each measurement system. */
export type DistanceChoices = Readonly<
  Record<MeasurementSystem, readonly DistanceChoice[]>
>;

/** Returns a choice labeled in feet. */
function feet(amount: number, value: number): DistanceChoice {
  return { value, amount, unit: "foot" };
}

/** Returns a choice labeled in meters, or in kilometers from 1,000 meters. */
function meters(amount: number, value: number): DistanceChoice {
  return amount < 1000
    ? { value, amount, unit: "meter" }
    : { value, amount: amount / 1000, unit: "kilometer" };
}

/**
 * The search radius choices. Values are in feet, the unit TriMet's stop search
 * takes, so metric choices are the nearest whole number of feet.
 */
export const RADIUS_CHOICES: DistanceChoices = {
  imperial: [250, 500, 750, 1000, 1500, 2000, 2500, 5000].map((amount) =>
    feet(amount, amount),
  ),
  metric: [100, 200, 300, 500, 750, 1000, 1500].map((amount) =>
    meters(amount, Math.round(amount / METERS_PER_FOOT)),
  ),
};

/**
 * The choices for how far from a mapped trip a place can be. Values are in
 * meters, so imperial choices are the nearest whole number of meters.
 */
export const TRIP_DISTANCE_CHOICES: DistanceChoices = {
  imperial: [750, 1500, 3000].map((amount) =>
    feet(amount, Math.round(amount * METERS_PER_FOOT)),
  ),
  metric: [250, 500, 1000].map((amount) => meters(amount, amount)),
};

/**
 * Returns the value of the choice nearest `value`, so a distance chosen in one
 * measurement system becomes the closest one the other offers. A tie goes to
 * the earlier choice.
 *
 * @param value - A distance, in the unit the choices' values use.
 * @param choices - The choices to pick from. Must not be empty.
 */
export function nearestChoice(
  value: number,
  choices: readonly DistanceChoice[],
): number {
  return choices.reduce(
    (nearest, choice) =>
      Math.abs(choice.value - value) < Math.abs(nearest - value)
        ? choice.value
        : nearest,
    choices[0].value,
  );
}

/**
 * Returns the choices in the measurement system the app's language uses, the
 * one `formatDistance` shows other distances in, with formatted labels.
 */
export function useDistanceChoices(
  choices: DistanceChoices,
): readonly LabeledDistanceChoice[] {
  const { language, formatNumber } = useFormatters();
  return useMemo(
    () =>
      choices[measurementSystem(language)].map((choice) => ({
        ...choice,
        label: formatNumber(choice.amount, {
          style: "unit",
          unit: choice.unit,
          unitDisplay: "short",
        }),
      })),
    [choices, language, formatNumber],
  );
}
