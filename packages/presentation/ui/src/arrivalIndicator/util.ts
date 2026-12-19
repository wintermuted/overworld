/**
 * Splits the time from `compare` to `base` into whole minutes and seconds.
 *
 * @param base - The later time, in milliseconds since the epoch.
 * @param compare - The earlier time, in milliseconds since the epoch.
 * @returns The difference in whole minutes and the seconds left over, both
 * truncated towards zero. Both are negative when `compare` is after `base`.
 */
export function timeDiff(base: number, compare: number) {
  const totalSeconds = Math.trunc((base - compare) / 1000);
  const minutes = Math.trunc(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return { seconds, minutes };
}
