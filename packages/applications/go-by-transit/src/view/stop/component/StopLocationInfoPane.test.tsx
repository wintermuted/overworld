import React from "react";
import { cleanup, render } from "@testing-library/react";
import { TimeDisplayProvider } from "@overworld/ui";
import { ArrivalData } from "../../../api/trimet/interfaces/arrivals";
import i18n from "../../../i18n/config";
import LocationInfoPane from "./StopLocationInfoPane";

// 19:50 UTC on 27 December 2025: 11:50 AM in Portland.
const QUERY_TIME = 1766865000000;

// en-Arab uses a 24-hour clock and names the zone by its offset, writing
// "GMT" right to left between Arabic letter marks.
const ARAB_GMT = "\u061C\u202EƓḾŦ\u202C\u061C";

const arrivalData: ArrivalData = {
  arrival: [],
  detour: [],
  queryTime: QUERY_TIME,
  location: [
    {
      id: 8334,
      desc: "Pioneer Square South MAX Station",
      dir: "Southbound",
      lat: 45.5185,
      lng: -122.6789,
      passengerCode: "E",
    },
  ],
};

/** Renders the card on a device in New York and returns its "Queried" row. */
function renderQueried() {
  const { container } = render(
    <TimeDisplayProvider deviceTimeZone="America/New_York">
      <LocationInfoPane arrivalData={arrivalData} />
    </TimeDisplayProvider>,
  );
  const label = i18n.t("stops.stop.info.queried");
  const row = Array.from(container.querySelectorAll("li")).find(
    (item) => item.querySelector("strong")?.textContent === label,
  );
  return { container, row };
}

describe("Stop info card", () => {
  beforeEach(() => localStorage.clear());
  afterEach(async () => {
    cleanup();
    await i18n.changeLanguage("en");
  });

  it.each([
    ["en", /^11:50:00\sAM\sPST$/u],
    ["en-Arab", new RegExp(`^11:50:00\\s${ARAB_GMT}-8$`, "u")],
  ])(
    "shows when arrivals were queried as an isolated time in Portland's zone in %s",
    async (language, time) => {
      await i18n.changeLanguage(language);
      const { container, row } = renderQueried();
      const value = row.querySelector("bdi");
      expect(value?.textContent).toMatch(time);
      expect(value.closest('[translate="no"]')).toBeNull();
      expect(container.textContent).not.toMatch(/\d{13}/);
    },
  );
});
