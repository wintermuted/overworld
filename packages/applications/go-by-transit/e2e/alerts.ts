import type { Page } from "@playwright/test";

/**
 * Answers TriMet's alerts request with a detour on MAX Blue Line and a
 * system-wide alert. Their headers, descriptions and closed stop's name end in
 * a period, and the detour links to a page whose address ends in a slash, so a
 * right-to-left page moves them if they aren't isolated.
 */
export async function stubAlert(page: Page) {
  await page.route(/developer\.trimet\.org\/ws\/v2\/alerts\//, (route) => {
    const now = Date.now();
    return route.fulfill({
      json: {
        resultSet: {
          queryTime: String(now),
          alert: [
            {
              id: 1,
              header_text: "Detour on MAX Blue Line.",
              desc: "MAX Blue Line trains are detoured between Pioneer Square and Lloyd Center.",
              begin: now - 3_600_000,
              end: now + 3_600_000,
              info_link_url: "https://trimet.org/alerts/",
              system_wide_flag: false,
              route: [
                {
                  route: 100,
                  desc: "MAX Blue Line",
                  type: "R",
                  routeColor: "084C8D",
                  routeSortOrder: 100,
                  id: 100,
                  dir: [],
                },
              ],
              location: [
                {
                  id: 8334,
                  desc: "Pioneer Square South MAX Stn.",
                  dir: "Eastbound",
                  lat: 45.5185,
                  lng: -122.6789,
                  no_service_flag: true,
                  passengerCode: "E",
                },
              ],
            },
            {
              id: 2,
              header_text: "Holiday service today.",
              desc: "All lines run a Sunday schedule today.",
              begin: now - 3_600_000,
              end: now + 3_600_000,
              info_link_url: "",
              system_wide_flag: true,
              route: [],
            },
          ],
        },
      },
    });
  });
}
