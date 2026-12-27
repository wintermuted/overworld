/**
 * Fetches a TriMet JSON URL and returns its `resultSet`.
 *
 * TriMet reports some request errors, such as an unknown stop, with a successful status and an
 * `error` in the `resultSet`, which this returns for the caller to check.
 *
 * @param requestURI - The full request URL, including the app ID.
 * @param signal - Cancels the request when aborted. Leave it out to make an uncancelable request.
 * @returns The response's `resultSet`, typed as `T` without being checked.
 * @throws `Error` if the response has an HTTP error status, such as `403` for a bad app ID.
 */
export async function getTrimetData<T>(
  requestURI: string,
  signal?: AbortSignal,
): Promise<T> {
  const res = await fetch(requestURI, signal ? { signal } : undefined);
  if (!res.ok) {
    throw new Error(`TriMet request failed (${res.status} ${res.statusText}).`);
  }
  const json = await res.json();
  return json.resultSet;
}
