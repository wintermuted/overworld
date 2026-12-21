/**
 * Fetches a TriMet JSON URL and returns its `resultSet`.
 *
 * Doesn't check the HTTP status, so an error response that still has a JSON body resolves with
 * its `resultSet`, which may be `undefined`.
 *
 * @param requestURI - The full request URL, including the app ID.
 * @param signal - Cancels the request when aborted. Leave it out to make an uncancelable request.
 * @returns The response's `resultSet`, typed as `T` without being checked.
 */
export async function getTrimetData<T>(
  requestURI: string,
  signal?: AbortSignal,
): Promise<T> {
  return fetch(requestURI, signal ? { signal } : undefined)
    .then((res) => res.json())
    .then((json) => json.resultSet);
}
