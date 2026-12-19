import { useCallback, useEffect, useRef } from "react";

/**
 * Tracks which stop is highlighted by hovering or keyboard focus. A hovered
 * stop takes priority over a focused one. Clears the highlight on unmount.
 *
 * @param onChange - Called when the highlighted stop changes, with its ID, or
 *   `undefined` when no stop is highlighted.
 * @returns Functions to set the hovered and focused stops, each taking a stop
 *   ID or `undefined`, and to clear both.
 */
export default function useStopHighlight(onChange?: (stopId?: number) => void) {
  const hoveredStop = useRef<number | undefined>(undefined);
  const focusedStop = useRef<number | undefined>(undefined);
  const clearHighlight = useCallback(() => {
    hoveredStop.current = undefined;
    focusedStop.current = undefined;
    onChange?.();
  }, [onChange]);

  useEffect(() => clearHighlight, [clearHighlight]);

  function hoverStop(stopId?: number) {
    hoveredStop.current = stopId;
    onChange?.(stopId ?? focusedStop.current);
  }

  function focusStop(stopId?: number) {
    focusedStop.current = stopId;
    onChange?.(hoveredStop.current ?? stopId);
  }

  return { clearHighlight, focusStop, hoverStop };
}
