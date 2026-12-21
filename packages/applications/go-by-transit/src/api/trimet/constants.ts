/** The base URL of the TriMet web services API. */
export const BASE_URL = "https://developer.trimet.org/ws/";
/** The app ID sent with every TriMet API request. */
export const API_ID = "B1566B8AE694D0B955B73666A";
/** The TriMet API URL path segment that carries {@link API_ID}. */
export const API = `appID/${API_ID}`;

/** The TriMet route number of the MAX Red Line. */
export const RED_LINE_NUMBER = 90;
/** The TriMet route number of the MAX Blue Line. */
export const BLUE_LINE_NUMBER = 100;
/** The TriMet route number of the MAX Green Line. */
export const GREEN_LINE_NUMBER = 200;
/** The TriMet route number of the MAX Yellow Line. */
export const YELLOW_LINE_NUMBER = 190;
/** The TriMet route number of the MAX Orange Line. */
export const ORANGE_LINE_NUMBER = 290;
/** The TriMet route number of the Portland Streetcar NS Line. */
export const STREETCAR_S_LINE = 193;
/** The TriMet route number of the Portland Streetcar B Loop. */
export const STREETCAR_B_LOOP = 195;
/** The TriMet route number of the Portland Streetcar A Loop. */
export const STREETCAR_A_LOOP = 194;
/** The TriMet route number of the Portland Streetcar CL Line shuttle. */
export const STREETCAR_CL_LINE_SHUTTLE = 294;

/** Short display names for MAX and streetcar lines, by route number. */
export const ROUTE_DISPLAY: Routes = {
  [RED_LINE_NUMBER]: "Red",
  [BLUE_LINE_NUMBER]: "Blue",
  [GREEN_LINE_NUMBER]: "Green",
  [YELLOW_LINE_NUMBER]: "Yellow",
  [ORANGE_LINE_NUMBER]: "Orange",
  [STREETCAR_A_LOOP]: "A Loop",
  [STREETCAR_B_LOOP]: "B Loop",
  [STREETCAR_S_LINE]: "NS Line",
  [STREETCAR_CL_LINE_SHUTTLE]: "CL Line",
};

/** A map from route number to display name. */
interface Routes {
  /** The display name for a route number. */
  [routeNumber: number]: string;
}
