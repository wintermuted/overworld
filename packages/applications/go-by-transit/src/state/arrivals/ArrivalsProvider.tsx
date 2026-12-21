import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useReducer,
  useRef,
  useState,
} from "react";
import { useTimeDisplay } from "@overworld/ui";
import { getArrivals } from "../../api/trimet/arrivals";
import type {
  Arrival,
  ArrivalData,
} from "../../api/trimet/interfaces/arrivals";
import formatStopLocations, {
  type StopLocationsDictionary,
} from "./formatStopLocations";

/** How often polled stops reload their arrivals, in milliseconds. */
const REFRESH_INTERVAL = 30000;

/** The arrivals state for one stop. */
interface StopArrivals {
  /** The stop's upcoming arrivals, or `undefined` before the first load. */
  arrivals?: Arrival[];
  /** Whether a request for the stop's arrivals is in progress. */
  loading: boolean;
  /** A message for the user when the last load failed. */
  error?: string;
  /**
   * When the next automatic reload happens, as a timestamp in milliseconds, or
   * `null` when the stop isn't being polled.
   */
  nextRefreshAt: number | null;
}

/** The arrivals state for all subscribed stops. */
interface State {
  /** The arrivals state of each stop, by stop location ID. */
  stops: Record<number, StopArrivals>;
  /** The details of each loaded stop, by stop location ID. */
  locations: StopLocationsDictionary;
  /**
   * When arrivals last loaded successfully for any stop, as a timestamp in
   * milliseconds, or `null` if they never have.
   */
  lastSuccess: number | null;
}

/**
 * A change to the arrivals state of one stop.
 *
 * - `loading`: a request started.
 * - `scheduled`: the next automatic reload time changed.
 * - `loaded`: a request succeeded, with its data and the time it finished.
 * - `failed`: a request failed, with a message for the user.
 */
type Action =
  | { type: "loading"; id: number }
  | { type: "scheduled"; id: number; nextRefreshAt: number | null }
  | { type: "loaded"; id: number; data: ArrivalData; at: number }
  | { type: "failed"; id: number; error: string };

const initialState: State = { stops: {}, locations: {}, lastSuccess: null };
const initialStop: StopArrivals = { loading: false, nextRefreshAt: null };

/** Returns the arrivals state after applying an {@link Action}. */
function reducer(state: State, action: Action): State {
  const previous = state.stops[action.id] || initialStop;
  if (action.type === "loaded") {
    const origin = action.data.location.find(
      (location) => location.id === action.id,
    );
    const locations = formatStopLocations([origin], {
      latitude: origin.lat,
      longitude: origin.lng,
    });
    return {
      stops: {
        ...state.stops,
        [action.id]: {
          ...previous,
          arrivals: action.data.arrival.filter(
            (arrival) => arrival.locid === action.id,
          ),
          loading: false,
          error: undefined,
        },
      },
      locations: { ...state.locations, ...locations },
      lastSuccess: action.at,
    };
  }
  const stop =
    action.type === "loading"
      ? { ...previous, loading: true, error: undefined }
      : action.type === "failed"
        ? { ...previous, loading: false, error: action.error }
        : { ...previous, nextRefreshAt: action.nextRefreshAt };
  return { ...state, stops: { ...state.stops, [action.id]: stop } };
}

/** The components subscribed to one stop's arrivals, and its pending work. */
interface Subscription {
  /** The number of components using the stop's arrivals. */
  consumers: number;
  /** The number of those components that want the arrivals reloaded. */
  pollers: number;
  /** The timer that reloads the arrivals, while any component polls. */
  timer?: ReturnType<typeof setInterval>;
  /** The request in progress, if any. */
  pending?: Promise<void>;
}

/** Actions that subscribe to and reload a stop's arrivals. */
interface Commands {
  /**
   * Starts using a stop's arrivals, loading them if no other component uses
   * them yet.
   *
   * @param id - The stop location ID.
   * @param poll - Whether to reload the arrivals every 30 seconds while
   *   subscribed.
   * @returns A function that ends the subscription.
   */
  subscribe: (id: number, poll: boolean) => () => void;
  /**
   * Reloads a stop's arrivals now, and restarts its reload timer.
   *
   * @throws `Error` if nothing is subscribed to the stop.
   */
  refresh: (id: number) => Promise<void>;
}

const StateContext = createContext<State | undefined>(undefined);
const CommandsContext = createContext<Commands | undefined>(undefined);
const RefreshTimeContext = createContext<number | null | undefined>(undefined);

/**
 * Checks that an arrivals response is well formed and includes the requested
 * stop.
 *
 * @throws `Error` if the response is missing data or has invalid values.
 */
function validateResponse(data: ArrivalData, id: number) {
  if (
    !data ||
    !Array.isArray(data.arrival) ||
    !Array.isArray(data.location) ||
    !data.location.some((location) => location.id === id) ||
    data.arrival.some(
      (arrival) => !arrival || !Number.isFinite(arrival.locid),
    ) ||
    data.location.some(
      (location) =>
        !Number.isFinite(location.id) ||
        !Number.isFinite(location.lat) ||
        !Number.isFinite(location.lng) ||
        Math.abs(location.lat) > 90 ||
        Math.abs(location.lng) > 180 ||
        typeof location.desc !== "string",
    )
  ) {
    throw new Error("Invalid arrival response");
  }
}

/**
 * Provides stop arrivals to its children. Each stop is fetched once however
 * many components use it, and reloaded every 30 seconds while any of them
 * polls.
 */
export function ArrivalsProvider({ children }: { children: React.ReactNode }) {
  const [state, dispatch] = useReducer(reducer, initialState);
  const subscriptions = useRef(new Map<number, Subscription>());
  const commands = useMemo<Commands>(() => {
    const current = (id: number, subscription: Subscription) =>
      subscriptions.current.get(id) === subscription;

    function load(id: number, subscription: Subscription): Promise<void> {
      if (subscription.pending) return subscription.pending;
      dispatch({ type: "loading", id });
      const pending = Promise.resolve()
        .then(() =>
          current(id, subscription) ? getArrivals(String(id), 45) : undefined,
        )
        .then((data) => {
          if (current(id, subscription)) {
            validateResponse(data, id);
            dispatch({ type: "loaded", id, data, at: Date.now() });
          }
        })
        .catch(() => {
          if (current(id, subscription)) {
            dispatch({
              type: "failed",
              id,
              error: `Unable to load arrivals for stop ${id}. Please try again.`,
            });
          }
        })
        .finally(() => {
          subscription.pending = undefined;
        });
      subscription.pending = pending;
      return pending;
    }

    function schedule(id: number, subscription: Subscription) {
      clearInterval(subscription.timer);
      subscription.timer = undefined;
      const nextRefreshAt =
        subscription.pollers > 0 ? Date.now() + REFRESH_INTERVAL : null;
      dispatch({ type: "scheduled", id, nextRefreshAt });
      if (subscription.pollers > 0) {
        subscription.timer = setInterval(() => {
          if (!current(id, subscription)) return;
          dispatch({
            type: "scheduled",
            id,
            nextRefreshAt: Date.now() + REFRESH_INTERVAL,
          });
          void load(id, subscription);
        }, REFRESH_INTERVAL);
      }
    }

    return {
      subscribe(id, poll) {
        let subscription = subscriptions.current.get(id);
        if (!subscription) {
          subscription = { consumers: 0, pollers: 0 };
          subscriptions.current.set(id, subscription);
        }
        subscription.consumers++;
        if (poll) {
          subscription.pollers++;
          if (subscription.pollers === 1) schedule(id, subscription);
        }
        if (subscription.consumers === 1) void load(id, subscription);
        const retained = subscription;
        return () => {
          if (!current(id, retained)) return;
          retained.consumers--;
          if (poll) {
            retained.pollers--;
            if (retained.pollers === 0) schedule(id, retained);
          }
          if (retained.consumers === 0) {
            clearInterval(retained.timer);
            subscriptions.current.delete(id);
          }
        };
      },
      refresh(id) {
        const subscription = subscriptions.current.get(id);
        if (!subscription)
          throw new Error(`Stop ${id} has no active arrival consumer`);
        if (!subscription.pending) schedule(id, subscription);
        return load(id, subscription);
      },
    };
  }, []);

  useEffect(
    () => () => {
      for (const subscription of subscriptions.current.values()) {
        clearInterval(subscription.timer);
      }
      subscriptions.current.clear();
    },
    [],
  );

  return (
    <CommandsContext.Provider value={commands}>
      <RefreshTimeContext.Provider value={state.lastSuccess}>
        <StateContext.Provider value={state}>{children}</StateContext.Provider>
      </RefreshTimeContext.Provider>
    </CommandsContext.Provider>
  );
}

/**
 * Returns a stop's arrivals, loading them while the component is mounted.
 *
 * @param id - The stop location ID.
 * @param poll - Whether to reload the arrivals every 30 seconds. Defaults to
 *   `false`.
 * @returns The stop's {@link StopArrivals} state, plus:
 *   - `stopLocation`: the stop's details, or `undefined` before the first load;
 *   - `refresh`: reloads the arrivals now;
 *   - `now`: the current time in milliseconds, updated every second while
 *     polling.
 * @throws `Error` if called outside an {@link ArrivalsProvider}.
 */
export function useStopArrivals(id: number, poll = false) {
  const state = useContext(StateContext);
  const commands = useContext(CommandsContext);
  if (!state || !commands) {
    throw new Error("Arrival consumers require ArrivalsProvider");
  }
  useEffect(() => commands.subscribe(id, poll), [commands, id, poll]);
  const refresh = useCallback(() => {
    void commands.refresh(id);
  }, [commands, id]);
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    if (!poll) return;
    setNow(Date.now());
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [id, poll]);

  return {
    ...(state.stops[id] || { ...initialStop, loading: true }),
    stopLocation: state.locations[id],
    refresh,
    now,
  };
}

/**
 * Returns when arrivals last loaded successfully, as a time of day with seconds
 * in the user's time display preferences, or an empty string if they never
 * have.
 *
 * @throws `Error` if called outside an {@link ArrivalsProvider}.
 */
export function useArrivalRefreshTime() {
  const at = useContext(RefreshTimeContext);
  const { formatTime } = useTimeDisplay();
  if (at === undefined)
    throw new Error("Refresh status requires ArrivalsProvider");
  return at === null ? "" : formatTime(at, undefined, true);
}
