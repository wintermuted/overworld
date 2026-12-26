/**
 * The display settings for each place category: its plural `label`, the `singular` name of one
 * place, its icon name, its data file under `/data/places/` and its map color.
 */
export const PLACE_INFO = {
  park: {
    label: "Parks",
    singular: "Parks system site",
    icon: "tree",
    file: "parks.json",
    color: "#197346",
  },
  "food-cart-pod": {
    label: "Food-cart pods",
    singular: "Food-cart pod",
    icon: "cutlery",
    file: "food-cart-pods.json",
    color: "#a44c12",
  },
  "community-center": {
    label: "Community centers",
    singular: "Community center",
    icon: "users",
    file: "community-centers.json",
    color: "#7448a3",
  },
  library: {
    label: "Libraries",
    singular: "Public library",
    icon: "book",
    file: "libraries.json",
    color: "#176b95",
  },
  "community-garden": {
    label: "Community gardens",
    singular: "Community garden",
    icon: "leaf",
    file: "community-gardens.json",
    color: "#526d16",
  },
  "farmers-market": {
    label: "Farmers markets",
    singular: "Farmers market",
    icon: "shopping-basket",
    file: "farmers-markets.json",
    color: "#a32d58",
  },
  "public-restroom": {
    label: "Public restrooms",
    singular: "Parks-system restroom",
    icon: "restroom",
    file: "public-restrooms.json",
    color: "#1d6b73",
  },
  "heritage-tree": {
    label: "Heritage trees",
    singular: "Heritage tree",
    icon: "seedling",
    file: "heritage-trees.json",
    color: "#82561d",
  },
  "grocery-store": {
    label: "Grocery stores",
    singular: "Grocery store",
    icon: "shopping-cart",
    file: "grocery-stores.json",
    color: "#9d3e2f",
  },
  "reuse-repair": {
    label: "Reuse & repair",
    singular: "Resourceful PDX organization",
    icon: "recycle",
    file: "reuse-repair.json",
    color: "#336b43",
  },
  "csa-pickup": {
    label: "CSA pickups",
    singular: "CSA pickup site",
    icon: "carrot",
    file: "csa-pickups.json",
    color: "#8a6413",
  },
  "bicycle-parking": {
    label: "Bicycle parking",
    singular: "Bicycle rack",
    icon: "bicycle",
    file: "bicycle-parking.json",
    color: "#365eb0",
  },
  "drinking-fountain": {
    label: "Drinking fountains",
    singular: "Parks drinking-fountain asset",
    icon: "faucet-drip",
    file: "drinking-fountain.json",
    color: "#176b95",
  },
  "picnic-seating": {
    label: "Picnic & seating",
    singular: "Park table or bench",
    icon: "chair",
    file: "picnic-seating.json",
    color: "#805e32",
  },
  "park-artwork": {
    label: "Park artwork",
    singular: "Park artwork asset",
    icon: "palette",
    file: "park-artwork.json",
    color: "#8a4389",
  },
  museum: {
    label: "Museums",
    singular: "Museum",
    icon: "landmark",
    file: "museums.json",
    color: "#856019",
  },
  "art-gallery": {
    label: "Art galleries",
    singular: "Art gallery",
    icon: "images",
    file: "art-galleries.json",
    color: "#995388",
  },
  theatre: {
    label: "Theatres",
    singular: "Theatre / performing arts venue",
    icon: "masks-theater",
    file: "theatres.json",
    color: "#884758",
  },
  "arts-centre": {
    label: "Arts & cultural centres",
    singular: "Arts / cultural centre",
    icon: "paintbrush",
    file: "arts-centres.json",
    color: "#4f5c99",
  },
  viewpoint: {
    label: "Viewpoints & observation decks",
    singular: "Viewpoint / observation deck",
    icon: "binoculars",
    file: "viewpoints.json",
    color: "#296678",
  },
  playground: {
    label: "Playgrounds",
    singular: "Playground",
    icon: "child-reaching",
    file: "playgrounds.json",
    color: "#a44c12",
  },
  "splash-pad": {
    label: "Splash pads",
    singular: "Splash pad",
    icon: "water",
    file: "splash-pads.json",
    color: "#176b95",
  },
  "historic-site": {
    label: "Historic landmarks & monuments",
    singular: "Historic landmark / monument",
    icon: "monument",
    file: "historic-sites.json",
    color: "#805e32",
  },
  "public-art": {
    label: "Public art & murals",
    singular: "Source-mapped artwork / mural",
    icon: "spray-can",
    file: "public-art.json",
    color: "#8a4389",
  },
  "sports-court": {
    label: "Sports courts",
    singular: "Sports court",
    icon: "basketball",
    file: "sports-courts.json",
    color: "#9d3e2f",
  },
  skatepark: {
    label: "Skateparks",
    singular: "Skatepark",
    icon: "person-skating",
    file: "skateparks.json",
    color: "#4f5c99",
  },
  "public-garden": {
    label: "Visitor gardens",
    singular: "Visitor garden",
    icon: "spa",
    file: "public-gardens.json",
    color: "#526d16",
  },
  "nature-reserve": {
    label: "Nature reserves",
    singular: "Nature reserve",
    icon: "mountain-sun",
    file: "nature-reserves.json",
    color: "#336b43",
  },
  cafe: {
    label: "Cafés",
    singular: "Café",
    icon: "mug-saucer",
    file: "cafes.json",
    color: "#82561d",
  },
  bakery: {
    label: "Bakeries",
    singular: "Bakery",
    icon: "bread-slice",
    file: "bakeries.json",
    color: "#8a6413",
  },
} as const;
/** A kind of place, such as a park or library. */
export type PlaceCategory = keyof typeof PLACE_INFO;
/** A Portland-area position as `[longitude, latitude]`, in degrees. */
export type PlacePoint = [number, number];
/**
 * A place of interest from one of the Places data files.
 *
 * Most optional fields only appear on places of particular categories, as noted on each field.
 */
export interface InterestPlace {
  /**
   * The place's unique id. Its prefix identifies the place's category and source; see
   * {@link placeCategoryForId}.
   */
  id: string;
  /**
   * The place's name in its source. Never empty. Left out only for a place in
   * {@link UNNAMED_PLACE_CATEGORIES} that the source doesn't name, which the app names from its
   * category and {@link osmElementForId}.
   */
  name?: string;
  /** The kind of place. */
  category: PlaceCategory;
  /** The place's position. */
  coordinates: PlacePoint;
  /** How precise `coordinates` is as a destination. Always `approximate`. */
  arrival: "approximate";
  /** The URL of the place's record in its source data. */
  sourceUrl: string;
  /** The place's street address. Unknown when left out. */
  address?: string;
  /** The place's website, as an `http` or `https` URL. Unknown when left out. */
  website?: string;
  /** For community gardens, the id of the park property the garden is on. */
  parkPropertyId?: number;
  /** For farmers markets, the days the market is open. */
  marketDays?: string;
  /** For farmers markets, the dates or season the market is open. */
  marketSeason?: string;
  /** For farmers markets, the market's opening hours. */
  marketHours?: string;
  /**
   * For public restrooms, the listed opening hours.
   *
   * - `listed-24-7`: the source lists the restroom as open all day, every day.
   * - `unknown`: the source doesn't list its hours.
   */
  restroomStatus?: "listed-24-7" | "unknown";
  /** For public restrooms, whether the source lists the restroom as ADA accessible. */
  restroomAda?: "yes" | "no" | "unknown";
  /** For heritage trees, the tree's scientific name. */
  scientificName?: string;
  /** For heritage trees, who owns the tree. */
  treeOwnership?: string;
  /** For reuse and repair organizations, the services they offer. */
  reuseServices?: string;
  /** For reuse and repair organizations, what they offer or accept. */
  reuseItems?: string;
  /** For CSA pickups, the season that pickups run, such as `June - November`. */
  pickupSeason?: string;
  /** For CSA pickups, the farm's main products. */
  pickupProducts?: string;
  /** For bicycle parking, the number of bicycle spaces. Unknown when left out. */
  bikeSpaces?: number;
  /** For bicycle parking, whether the spaces are covered. */
  bikeCovered?: "yes" | "no" | "unknown";
  /**
   * For park amenities, the kind of amenity: `Drinking Fountain` for drinking fountains, `Picnic
   * Table` or `Bench` for picnic and seating, and `Art Work` for park artwork.
   */
  amenityType?: "Drinking Fountain" | "Picnic Table" | "Bench" | "Art Work";
  /** For park amenities, the amenity's style, as named in the source. */
  amenityStyle?: string;
  /**
   * For {@link OUTING_PLACE_CATEGORIES}, the source's code for a more specific kind of site. Never
   * empty. It's an OpenStreetMap tag value: for sports courts, the `sport` values separated by `;`,
   * such as `tennis;pickleball`; for historic sites, the `historic` value, such as `memorial`; and
   * for public art, the `artwork_type` value, such as `mural`. Other categories don't have one.
   */
  siteType?: string;
}
/** The data file of a place category: its places with source details. */
export interface PlaceSnapshot {
  /** The data file format version. */
  version: 1;
  /** The category of every place in the file. */
  category: PlaceCategory;
  /** When the data was retrieved from its source, as an ISO 8601 date-time. */
  retrievedAt: string;
  /** When the source last updated the data, as an ISO 8601 date-time. Unknown when left out. */
  sourceUpdatedAt?: string;
  /** The name of the data's source. */
  source: string;
  /** The URL of the data's source. */
  sourceUrl: string;
  /** The name of the data's license. */
  license: string;
  /** The URL of the data's license. */
  licenseUrl: string;
  /** The places, with unique ids. Never empty. */
  places: InterestPlace[];
}
/** The loading state of one place category. */
export interface PlaceSourceState {
  /** The category's data, or `undefined` before it has loaded. */
  snapshot?: PlaceSnapshot;
  /** Whether the data is being loaded. */
  loading: boolean;
  /** Whether the last load failed. */
  error: boolean;
}
/** Every place category, in display order. */
export const PLACE_CATEGORIES = Object.keys(PLACE_INFO) as PlaceCategory[];
/** The arts and culture place categories, whose data comes from OpenStreetMap. */
export const CULTURE_PLACE_CATEGORIES: PlaceCategory[] = [
  "museum",
  "art-gallery",
  "theatre",
  "arts-centre",
];
/** The outing place categories, whose data comes from OpenStreetMap and may have a `siteType`. */
export const OUTING_PLACE_CATEGORIES: PlaceCategory[] = [
  "viewpoint",
  "playground",
  "splash-pad",
  "historic-site",
  "public-art",
  "sports-court",
  "skatepark",
  "public-garden",
  "nature-reserve",
  "cafe",
  "bakery",
];
/** Every place category whose data comes from OpenStreetMap. */
export const OSM_PLACE_CATEGORIES: PlaceCategory[] = [
  "food-cart-pod",
  ...CULTURE_PLACE_CATEGORIES,
  ...OUTING_PLACE_CATEGORIES,
];
/** The outing categories that include places with no name in the source, such as playgrounds. */
export const UNNAMED_PLACE_CATEGORIES: PlaceCategory[] = [
  "splash-pad",
  "playground",
  "public-art",
  "skatepark",
  "sports-court",
];
/** An OpenStreetMap element that a place comes from. */
export interface OsmElement {
  /** The element's type. */
  type: "node" | "way" | "relation";
  /** The element's number, as digits. */
  id: string;
}
/**
 * Returns the OpenStreetMap element of an arts, culture or outing place from its id, such as
 * `{ type: "node", id: "10299693088" }` for `osm:public-art:node:10299693088`.
 *
 * @returns The element, or `undefined` for other places.
 */
export function osmElementForId(id: string): OsmElement | undefined {
  const match = /^osm:[a-z-]+:(node|way|relation):([1-9]\d*)$/.exec(id || "");
  return match
    ? { type: match[1] as OsmElement["type"], id: match[2] }
    : undefined;
}
/** Returns the plural display name of a place category, such as `Parks`. */
export const categoryName = (category: PlaceCategory) =>
  PLACE_INFO[category].label;
/** Returns the name of a place category's icon. */
export const categoryIcon = (category: PlaceCategory) =>
  PLACE_INFO[category].icon;
/** Returns a new loading state for every place category, with nothing loaded or loading. */
export const emptyPlaceSources = (): Record<
  PlaceCategory,
  PlaceSourceState
> => ({
  park: { loading: false, error: false },
  "food-cart-pod": { loading: false, error: false },
  "community-center": { loading: false, error: false },
  library: { loading: false, error: false },
  "community-garden": { loading: false, error: false },
  "farmers-market": { loading: false, error: false },
  "public-restroom": { loading: false, error: false },
  "heritage-tree": { loading: false, error: false },
  "grocery-store": { loading: false, error: false },
  "reuse-repair": { loading: false, error: false },
  "csa-pickup": { loading: false, error: false },
  "bicycle-parking": { loading: false, error: false },
  "drinking-fountain": { loading: false, error: false },
  "picnic-seating": { loading: false, error: false },
  "park-artwork": { loading: false, error: false },
  museum: { loading: false, error: false },
  "art-gallery": { loading: false, error: false },
  theatre: { loading: false, error: false },
  "arts-centre": { loading: false, error: false },
  viewpoint: { loading: false, error: false },
  playground: { loading: false, error: false },
  "splash-pad": { loading: false, error: false },
  "historic-site": { loading: false, error: false },
  "public-art": { loading: false, error: false },
  "sports-court": { loading: false, error: false },
  skatepark: { loading: false, error: false },
  "public-garden": { loading: false, error: false },
  "nature-reserve": { loading: false, error: false },
  cafe: { loading: false, error: false },
  bakery: { loading: false, error: false },
});
/**
 * Returns the category of a place from its id, or `undefined` if the id doesn't match any known
 * category's format.
 */
export function placeCategoryForId(id: string): PlaceCategory | undefined {
  if (id?.startsWith("portland:park:")) return "park";
  if (id?.startsWith("metro:community-center:")) return "community-center";
  if (id?.startsWith("metro:library:")) return "library";
  if (
    /^portland:garden:[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(
      id || "",
    )
  )
    return "community-garden";
  if (/^portland:market:\d+$/.test(id || "")) return "farmers-market";
  if (/^portland:restroom:[1-9]\d*$/.test(id || "")) return "public-restroom";
  if (/^portland:tree:[1-9]\d*$/.test(id || "")) return "heritage-tree";
  if (/^portland:grocery:[1-9]\d*$/.test(id || "")) return "grocery-store";
  if (/^portland:reuse:[1-9]\d*$/.test(id || "")) return "reuse-repair";
  if (/^portland:csa:[1-9]\d*$/.test(id || "")) return "csa-pickup";
  if (/^portland:bike:[a-z0-9]+(?:-[a-z0-9]+)*$/i.test(id || ""))
    return "bicycle-parking";
  const amenity =
    /^portland:(drinking-fountain|picnic-seating|park-artwork):[1-9]\d*$/.exec(
      id || "",
    );
  if (amenity) return amenity[1] as PlaceCategory;
  const osm = /^osm:([a-z-]+):(node|way|relation):([1-9]\d*)$/.exec(id || "");
  if (osm && Number.isSafeInteger(Number(osm[3]))) {
    return [...CULTURE_PLACE_CATEGORIES, ...OUTING_PLACE_CATEGORIES].find(
      (category) => category === osm[1],
    );
  }
  if (/^osm:(node|way|relation):\d+$/.test(id || "")) return "food-cart-pod";
  return undefined;
}
