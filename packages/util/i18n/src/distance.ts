/**
 * The units distances are shown in: feet and miles, or meters and kilometers.
 */
export type MeasurementSystem = "imperial" | "metric";

/**
 * The regions that use the US measurement system, as CLDR lists them. Every
 * other region is shown metric distances.
 */
const IMPERIAL_REGIONS = new Set(["US", "LR", "MM"]);

/** The meters in one foot. */
export const METERS_PER_FOOT = 0.3048;
/** The meters in one mile. */
export const METERS_PER_MILE = 1609.344;

/**
 * Returns the units a language's readers expect for distances, from the
 * language's region. A language without a region, such as `en`, uses the
 * region its script and speakers most likely mean, so `en` is imperial.
 *
 * @param language - A BCP 47 language tag, such as `en`, `en-GB` or `fr-CA`.
 */
export function measurementSystem(language: string): MeasurementSystem {
  let region: string | undefined;
  try {
    region = new Intl.Locale(language).maximize().region;
  } catch {
    region = undefined;
  }
  return region && IMPERIAL_REGIONS.has(region) ? "imperial" : "metric";
}

/**
 * Formats a distance with the units a language's readers expect: feet under
 * 1,000 feet and miles above for imperial, and meters under 1,000 meters and
 * kilometers above for metric. Short distances are whole numbers, and long
 * ones have one decimal place.
 *
 * @param meters - The distance, in meters. Negative distances are shown as 0.
 * @param language - The BCP 47 language tag to format for.
 * @param formatNumber - Formats a number for `language`, so cached `Intl`
 *   objects can be reused. Defaults to a new `Intl.NumberFormat`.
 * @returns The distance with a short unit, such as "850 ft", "1.2 mi",
 *   "250 m" or "3.4 km".
 */
export function formatDistance(
  meters: number,
  language: string,
  formatNumber: (value: number, options: Intl.NumberFormatOptions) => string = (
    value,
    options,
  ) => new Intl.NumberFormat(language, options).format(value),
): string {
  const distance = Number.isFinite(meters) ? Math.max(meters, 0) : 0;
  const unitStyle = { style: "unit", unitDisplay: "short" } as const;
  if (measurementSystem(language) === "imperial") {
    const feet = distance / METERS_PER_FOOT;
    return Math.round(feet) < 1000
      ? formatNumber(Math.round(feet), { ...unitStyle, unit: "foot" })
      : formatNumber(distance / METERS_PER_MILE, {
          ...unitStyle,
          unit: "mile",
          minimumFractionDigits: 1,
          maximumFractionDigits: 1,
        });
  }
  return Math.round(distance) < 1000
    ? formatNumber(Math.round(distance), { ...unitStyle, unit: "meter" })
    : formatNumber(distance / 1000, {
        ...unitStyle,
        unit: "kilometer",
        minimumFractionDigits: 1,
        maximumFractionDigits: 1,
      });
}
