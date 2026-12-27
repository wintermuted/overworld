import { useCallback, useEffect, useRef, useState } from "react";
import type { StopCatalog } from "./stopCatalog";

/**
 * Loads a stop catalog for {@link useStopCatalog}.
 *
 * `forceRefresh` is `true` for the load that `refresh` starts, and for any load that replaces it
 * before it finishes, to ask for fresh data instead of a cached catalog.
 */
export type StopCatalogRequest<C extends StopCatalog> = (
  forceRefresh: boolean,
) => Promise<C>;

/** The loading state of a stop catalog. */
export interface StopCatalogState<C extends StopCatalog> {
  /** The latest catalog. `undefined` until the first load succeeds; kept while reloading. */
  catalog?: C;
  /** Whether the latest load failed. */
  error: boolean;
  /** When the catalog's data was received. `undefined` until the first load succeeds. */
  fetchedAt?: Date;
  /** Whether a load is in progress. */
  loading: boolean;
}

/**
 * Returns a stop catalog loaded with `request`, and a function to reload it.
 *
 * Loads again whenever `request` changes, so pass a stable function. Results from a superseded
 * load are ignored.
 *
 * @param request - Loads the catalog. Its `receivedAt` timestamp, if any, sets `fetchedAt`.
 * @returns The {@link StopCatalogState} fields, and `refresh`, which reloads the catalog with
 *   `forceRefresh` set to `true`.
 */
export function useStopCatalog<C extends StopCatalog & { receivedAt?: string }>(
  request: StopCatalogRequest<C>,
) {
  const [state, setState] = useState<StopCatalogState<C>>({
    error: false,
    loading: true,
  });
  const [revision, setRevision] = useState(0);
  const refresh = useCallback(() => setRevision((value) => value + 1), []);
  const settledRevision = useRef(0);

  useEffect(() => {
    let active = true;
    const forceRefresh = revision > settledRevision.current;
    setState((previous) => ({ ...previous, error: false, loading: true }));
    async function load() {
      try {
        const catalog = await request(forceRefresh);
        if (active) {
          settledRevision.current = revision;
          setState({
            catalog,
            error: false,
            fetchedAt: catalog.receivedAt
              ? new Date(catalog.receivedAt)
              : new Date(),
            loading: false,
          });
        }
      } catch {
        if (active) {
          settledRevision.current = revision;
          setState((previous) => ({
            ...previous,
            error: true,
            loading: false,
          }));
        }
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, [request, revision]);

  return { ...state, refresh };
}
