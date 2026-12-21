/**
 * The names of TriMet's rail services as the lines pages show them. They are
 * agency brand names, so they are data rather than catalog text and are shown
 * in elements with `translate="no"`.
 */
export const SERVICE_BRANDS = {
  /** The MAX light rail service. */
  max: "Max",
  /** The Portland Streetcar service, as named on the service tabs. */
  streetcar: "Streetcar",
  /** The Portland Streetcar service, as named in the all lines list. */
  portlandStreetcar: "Portland Street Car",
  /** The WES commuter rail service. */
  wes: "WES",
} as const;
