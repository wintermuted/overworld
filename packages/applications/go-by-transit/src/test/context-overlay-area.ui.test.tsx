import { act, renderHook } from "@testing-library/react";
import { vi } from "vitest";
import {
  useContextOverlay,
  type MapBounds,
} from "@overworld/places/contextOverlays";

afterEach(() => vi.unstubAllGlobals());

it("keeps loading when the same map area is passed as a new array", async () => {
  const signals: AbortSignal[] = [];
  vi.stubGlobal("fetch", (_url: string, { signal }: RequestInit) => {
    signals.push(signal);
    return new Promise(() => {});
  });
  const area: MapBounds = [-122.7, 45.5, -122.65, 45.54];
  const { rerender } = renderHook(
    ({ bounds }) => useContextOverlay("crossings", true, bounds, 14),
    { initialProps: { bounds: area } },
  );

  await act(async () => rerender({ bounds: [...area] }));
  expect(signals.map((signal) => signal.aborted)).toEqual([false]);

  await act(async () => rerender({ bounds: [-122.7, 45.5, -122.65, 45.55] }));
  expect(signals.map((signal) => signal.aborted)).toEqual([true, false]);
});
