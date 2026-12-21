/** A `[longitude, latitude]` position. */
type Point = [number, number];

/** A vehicle's move from one position to another. */
interface TimedMovement {
  /** Where the vehicle starts. */
  from: Point;
  /** Where the vehicle ends. */
  to: Point;
  /** When the move started, in milliseconds, on the same clock as `now`. */
  started: number;
}

/**
 * Eases a value so it changes quickly at first and slows towards the end.
 *
 * @param progress - How far through the movement it is, from `0` to `1`.
 * @returns The eased progress, from `0` to `1`.
 */
export const easeOutCubic = (progress: number) => 1 - (1 - progress) ** 3;

/**
 * Returns where a moving vehicle should be drawn at a moment in time, easing
 * it from its old position to its new one.
 *
 * @param moving - The vehicle's move.
 * @param now - The current time, in milliseconds.
 * @param durationMs - How long the move takes, in milliseconds. After that
 *   the vehicle stays at `moving.to`.
 */
export function vehiclePoint(
  moving: TimedMovement,
  now: number,
  durationMs: number,
): Point {
  const progress = Math.max(
    0,
    Math.min(1, (now - moving.started) / durationMs),
  );
  const eased = easeOutCubic(progress);
  return [
    moving.from[0] + (moving.to[0] - moving.from[0]) * eased,
    moving.from[1] + (moving.to[1] - moving.from[1]) * eased,
  ];
}
