import { createRef, useEffect, useLayoutEffect, useState } from "react";

/**
 * Creates the element refs and focus flags the trip planner moves focus
 * with. The returned object stays the same across renders.
 */
export function usePlannerFocusRefs() {
  const [refs] = useState(() => ({
    planningContent: createRef<HTMLElement>(),
    journeyHeading: createRef<HTMLHeadingElement>(),
    planningScrollTop: { current: undefined as number | undefined },
    editTripButton: createRef<HTMLButtonElement>(),
    currentTripOption: createRef<HTMLButtonElement>(),
    editStopsButton: createRef<HTMLButtonElement>(),
    searchFields: createRef<HTMLFieldSetElement>(),
    focusStopSummary: { current: false },
    focusBoardingStop: { current: false },
  }));
  return refs;
}

/** The refs created by {@link usePlannerFocusRefs}. */
export type PlannerFocusRefs = ReturnType<typeof usePlannerFocusRefs>;

/** The trip planner state that decides where focus goes. */
interface PlannerFocusState {
  /**
   * The searched endpoints when they are shown as a summary, or `undefined`
   * while they are being edited.
   */
  stopSummary: unknown;
  /** The selected itinerary index, `-1` for none. */
  selectedItinerary: number;
  /** Whether the user is choosing another trip option. */
  editingTrip: boolean;
  /** Whether step-by-step directions are open. */
  inJourney: boolean;
  /** The element holding the directions button, if any. */
  directionsFooter?: HTMLDivElement;
}

/**
 * Moves focus and scroll position as the user switches between editing the
 * endpoints, choosing a trip and following directions.
 */
export function usePlannerFocus(
  refs: PlannerFocusRefs,
  {
    stopSummary,
    selectedItinerary,
    editingTrip,
    inJourney,
    directionsFooter,
  }: PlannerFocusState,
) {
  useEffect(() => {
    if (stopSummary && refs.focusStopSummary.current) {
      refs.editStopsButton.current?.focus();
      refs.focusStopSummary.current = false;
    }
    if (!stopSummary && refs.focusBoardingStop.current) {
      refs.searchFields.current
        ?.querySelector<HTMLInputElement>("#planner-from")
        ?.focus();
      refs.focusBoardingStop.current = false;
    }
  }, [stopSummary, refs]);

  useEffect(() => {
    if (selectedItinerary < 0) return;
    (editingTrip
      ? refs.currentTripOption
      : refs.editTripButton
    ).current?.focus();
  }, [selectedItinerary, editingTrip, refs]);

  useLayoutEffect(() => {
    const scrollRegion = refs.planningContent.current?.closest(
      ".transit-nearby-results",
    );
    if (inJourney) {
      if (scrollRegion) scrollRegion.scrollTop = 0;
      refs.journeyHeading.current?.focus({ preventScroll: true });
    } else if (refs.planningScrollTop.current !== undefined) {
      if (scrollRegion) scrollRegion.scrollTop = refs.planningScrollTop.current;
      refs.planningScrollTop.current = undefined;
      directionsFooter?.querySelector("button")?.focus({ preventScroll: true });
    }
  }, [inJourney, directionsFooter, refs]);
}
