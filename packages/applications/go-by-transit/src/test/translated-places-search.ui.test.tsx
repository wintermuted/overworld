import { vi } from "vitest";
import React, { act } from "react";
import { createRoot } from "react-dom/client";
import { fireEvent } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import * as places from "@overworld/places/catalog";
import { createFormatters } from "@overworld/i18n";
import i18n from "../i18n/config";
import GlobalPlacesSearch from "../view/mainNav/components/GlobalPlacesSearch";
import { placeCategoryName } from "../view/nearby/util/placeLabels";
import {
  placeName,
  placeSearchWords,
  placeSiteType,
} from "../view/nearby/util/placeDataLabels";
import * as deviceGeolocation from "../api/geolocation/geoLocateCurrentPosition";
import { cafe, loadedSources, park } from "./globalPlacesSearchFixtures";

/** A playground that OpenStreetMap doesn't name. */
const playground: places.InterestPlace = {
  ...cafe,
  id: "osm:playground:node:5",
  category: "playground",
  name: undefined,
  address: undefined,
  siteType: undefined,
};
/** A tennis court, a type the catalog names. */
const court: places.InterestPlace = {
  ...cafe,
  id: "osm:sports-court:way:6",
  category: "sports-court",
  name: "Alder courts",
  address: undefined,
  siteType: "tennis",
};
const records = [park, cafe, playground, court];

/** Returns the first word of a translated label, as someone would type it. */
const firstWord = (text: string) => text.replace(/[[\]]/g, "").split(" ")[0];
/**
 * Returns translated text as someone would type it: without the invisible marks
 * around its words and values, such as en-Arab's Arabic letter marks.
 */
const typed = (text: string) => text.replace(/\p{Cf}/gu, "");

describe.each(["en-XA", "en-Arab"])("Places search in %s", (locale) => {
  beforeEach(async () => {
    await i18n.changeLanguage(locale);
    vi.spyOn(places, "usePlaceCatalog").mockReturnValue({
      places: records,
      sources: loadedSources(records),
      retry: vi.fn(),
    });
    vi.spyOn(deviceGeolocation, "useSharedDeviceLocation").mockReturnValue(
      undefined,
    );
  });
  afterEach(async () => {
    vi.restoreAllMocks();
    await i18n.changeLanguage("en");
  });

  it("finds places by their translated category, type and name in Search all places", () => {
    const container = document.createElement("div");
    document.body.append(container);
    const root = createRoot(container);
    act(() =>
      root.render(
        <MemoryRouter>
          <GlobalPlacesSearch />
        </MemoryRouter>,
      ),
    );
    const input = container.querySelector<HTMLInputElement>(
      'input[type="search"]',
    );
    const found = (query: string) => {
      act(() => input.focus());
      act(() => fireEvent.change(input, { target: { value: query } }));
      return [
        ...container.querySelectorAll<HTMLAnchorElement>(
          "a[data-global-place]",
        ),
      ].map((link) => link.getAttribute("href"));
    };
    const link = (place: places.InterestPlace) =>
      places.placeDetailLink(place.id);
    try {
      expect(found(firstWord(placeCategoryName(i18n.t, "park")))).toEqual([
        link(park),
      ]);
      const type = placeSiteType(
        i18n.t,
        createFormatters(locale).formatList,
        court,
      );
      expect(type.data).toBe(false);
      expect(found(firstWord(type.text))).toEqual([link(court)]);
      expect(found(placeName(i18n.t, playground))).toEqual([link(playground)]);
      expect(found(typed(placeName(i18n.t, playground)))).toEqual([
        link(playground),
      ]);
      // English still matches.
      expect(found("park")).toEqual([link(park)]);
      expect(found("OSM node 5")).toEqual([link(playground)]);
    } finally {
      act(() => root.unmount());
      container.remove();
    }
  });

  it("matches translated text in the Places filter", () => {
    const words = placeSearchWords(i18n.t, createFormatters(locale).formatList);
    const filter = (search: string) =>
      places.filterPlaces(
        records,
        { ...places.DEFAULT_PLACE_FILTERS, cafe: true, search },
        true,
        words,
      );
    expect(filter(firstWord(placeCategoryName(i18n.t, "playground")))).toEqual([
      playground,
    ]);
    expect(filter(placeName(i18n.t, playground))).toEqual([playground]);
    expect(typed(placeName(i18n.t, playground))).not.toBe(
      placeName(i18n.t, playground),
    );
    expect(filter(typed(placeName(i18n.t, playground)))).toEqual([playground]);
    expect(filter("playground")).toEqual([playground]);
  });
});
