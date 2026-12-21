const DEFAULT_STOP_BACK = "/nearby/stops";
const LOCAL_ORIGIN = "https://local.invalid";

/**
 * Returns the path of a stop's detail page, recording the page to go back to.
 *
 * @param stopId - The stop's ID.
 * @param referrer - The path the stop page's back link returns to.
 */
export function stopDetailUrl(stopId: number, referrer: string): string {
  const query = new URLSearchParams({ referrer });
  return `/nearby/stops/${stopId}?${query.toString()}`;
}

/**
 * Returns the path a stop detail page's back link goes to, from the
 * `referrer` in its query string.
 *
 * Only a single referrer to `/` or a `/nearby` page is accepted. Otherwise,
 * logs a warning and returns `/nearby/stops`, so the back link can't lead off
 * the site.
 *
 * @param search - The stop page's query string.
 */
export function stopBackUrl(search: string): string {
  const referrers = new URLSearchParams(search).getAll("referrer");
  if (!referrers.length) return DEFAULT_STOP_BACK;
  const referrer = referrers[0];
  // oxlint-disable-next-line no-control-regex -- Reject controls before URL parsing normalizes them.
  const hasUnsafeCharacters = /[\\\u0000-\u001f\u007f]/.test(referrer);
  if (
    referrers.length === 1 &&
    referrer.startsWith("/") &&
    !referrer.startsWith("//") &&
    !hasUnsafeCharacters
  ) {
    try {
      const url = new URL(referrer, LOCAL_ORIGIN);
      if (
        url.origin === LOCAL_ORIGIN &&
        (url.pathname === "/" ||
          url.pathname === "/nearby" ||
          url.pathname.startsWith("/nearby/"))
      ) {
        return `${url.pathname}${url.search}${url.hash}`;
      }
    } catch {
      // Invalid referrers fall back to the stop list.
    }
  }
  console.warn("Invalid stop referrer; returning to nearby stops.");
  return DEFAULT_STOP_BACK;
}
