/** Settings shared by the TriMet client's requests. */
export interface TrimetClientOptions {
  /** TriMet service root, including the trailing slash. */
  baseUrl: string;
  /** The TriMet developer app ID sent with every request. */
  appId: string;
  /**
   * Whether to return built-in fixture data instead of calling TriMet, for the requests that
   * support it. Defaults to `false`.
   */
  useFixtures?: boolean;
}
