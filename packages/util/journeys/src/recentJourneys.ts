/** The `localStorage` key that recent journeys are stored under, as a JSON array, newest first. */
export const RECENT_JOURNEYS_KEY = "overworld:recent-journeys";
const LIMIT = 5;

/** A stop at one end of a recent journey. */
interface JourneyStop {
  /** The stop's location ID. */
  locid: number;
  /** The stop's name. */
  desc: string;
}

/** A trip between two stops that the user planned recently. */
export interface RecentJourney {
  /** The stop the trip starts at. */
  from: JourneyStop;
  /** The stop the trip ends at. */
  to: JourneyStop;
}

/** Returns whether a stored value is a valid journey stop. */
function isJourneyStop(value: unknown): value is JourneyStop {
  if (!value || typeof value !== "object") return false;
  const { locid, desc } = value as Partial<JourneyStop>;
  return (
    typeof locid === "number" &&
    Number.isSafeInteger(locid) &&
    locid > 0 &&
    typeof desc === "string" &&
    Boolean(desc.trim())
  );
}

/** Returns whether a stored value is a valid journey between two stops. */
function isJourney(value: unknown): value is RecentJourney {
  if (!value || typeof value !== "object") return false;
  const { from, to } = value as Partial<RecentJourney>;
  return isJourneyStop(from) && isJourneyStop(to) && from.locid !== to.locid;
}

/**
 * Returns the recent journeys saved in local storage, newest first. Skips
 * invalid entries and returns at most five.
 *
 * @throws `SyntaxError` if the stored value is not valid JSON.
 * @throws `Error` if the stored value is not an array.
 */
export function readRecentJourneys(): RecentJourney[] {
  const journeys: unknown = JSON.parse(
    localStorage.getItem(RECENT_JOURNEYS_KEY) ?? "[]",
  );
  if (!Array.isArray(journeys)) throw new Error("Invalid recent journeys");
  return journeys.filter(isJourney).slice(0, LIMIT);
}

/**
 * Saves a journey to local storage as the most recent one, moving it to the
 * front if it was already saved and dropping the oldest beyond five.
 *
 * @throws `Error` if the saved journeys can't be read.
 */
export function recordRecentJourney(from: JourneyStop, to: JourneyStop) {
  const previous = readRecentJourneys().filter(
    (journey) =>
      journey.from.locid !== from.locid || journey.to.locid !== to.locid,
  );
  const journey = {
    from: { locid: from.locid, desc: from.desc },
    to: { locid: to.locid, desc: to.desc },
  };
  localStorage.setItem(
    RECENT_JOURNEYS_KEY,
    JSON.stringify([journey, ...previous].slice(0, LIMIT)),
  );
}
