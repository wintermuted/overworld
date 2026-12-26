# Accessibility

Overworld follows the wintermuted accessibility standard: **WCAG 2.2 Level AA**,
described in `accessibility/STANDARD.md` in
[wintermuted/corpo](https://github.com/wintermuted/corpo). Three automated
checks run in pull-request CI. Each one fails the build on a new problem.

## What's checked

| Check       | What it covers                                                                                                                                                                                            | Where it runs                                                 |
| ----------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------- |
| Static lint | The 27 jsx-a11y rules in the shared `.oxlintrc.a11y.json`, on every TypeScript and TSX file under `packages/`                                                                                             | `npm run lint`, the pre-commit hook, and the CI workflow      |
| Storybook   | Every story in `packages/presentation/storybook` renders in Chromium, runs its play function, and is checked with axe against WCAG 2.2 AA (`parameters.a11y.test: "error"`)                               | `npm run test:storybook`, in the CI workflow's Storybook job  |
| Pages       | Every Go By Transit route, checked with `@axe-core/playwright` against the `wcag2a`, `wcag2aa`, `wcag21a`, `wcag21aa` and `wcag22aa` tags, in light and dark desktop themes and on a phone-sized viewport | `npm run test:a11y`, in the CI workflow's Page axe checks job |

`.oxlintrc.a11y.json` is a byte-for-byte copy of the corpo file. Don't edit it
here. `.oxlintrc.json` extends it, and repository-specific rule options and
`settings.jsx-a11y` belong in `.oxlintrc.json`. The repo config leaves the
`correctness` category off, so no jsx-a11y rules run beyond the shared 27.

### Page checks

The Go By Transit app has no sign-in, so every route in
`packages/applications/go-by-transit/src/routes/RootAppRoutes.tsx` is checked.
The list is in `packages/applications/go-by-transit/e2e/routes.ts`, which the
[pseudo-locale page check](internationalization.md) shares.
**Add new routes to it.**

Playwright builds the app and serves it with `vite preview` on
`127.0.0.1:4317`. To make the pages deterministic, `e2e/network.ts`:

- puts the device at Pioneer Courthouse Square and grants geolocation,
- answers TriMet API requests with sample stops, routes and arrivals,
- gives Mapbox a background-only style and the installed `mapbox-gl.css`,
  and refuses tiles, fonts and telemetry,
- refuses every other request that leaves the app's origin.

Each check confirms that the page is Go By Transit with its `main` region
visible, waits for CSS transitions to finish, and then runs axe. axe's
"incomplete" results (checks it couldn't decide) don't fail the test, but are
recorded as `axe-incomplete` annotations in the report.

### Interactive states

Each route is checked as it first loads. The states that show only after the
user opens something are listed in
`packages/applications/go-by-transit/e2e/states.ts`, and each is checked in
the same three projects. A state loads its route, opens or closes the control,
waits until the content shows, and then runs the same axe check. The list
covers:

- the header menu on a phone, the time display menu, Places search results,
  the feature flags dialog, the map preview and alert details on Home,
- the stop catalog's notes,
- the trip planner's stop suggestions, a stop search with no matches, and
  recent trips,
- the Nearby route filters, sorting, route groups, route details, stop
  departures, destination picker, the Board at marker's popup, route arrival
  panels, Places panels, Places help, place sources, map layer lists and the
  search around a stop or place,
- the vehicle details panel and a followed vehicle's trip,
- the bus lines panes,
- a bookmark section in edit mode, with its stop picker open and showing
  "No options".

**Add new menus, dialogs and expandable panels to it.** A state can add network
stubs in `setup`, as the vehicle and alert states do. Run only the states with
`npx playwright test -g "opened"`.

A state may list a violation that's filed and can't be fixed yet in `known`,
with the rule, the element's selector and the issue. The check allows that rule
on that element only, and records it as an `axe-known` annotation. Remove the
entry when the issue is fixed. There are none at the moment.

There are no other rule or element exclusions. The map canvases are checked
like the rest of the page.

### Headings

Each page has one level-one heading, its name, which is also the first part of
its title. `PageTitle.tsx` renders it at the start of `main`, visually hidden,
because each page's visible layout starts with its panels and cards. The app's
name in the header isn't a heading. The page's other headings start at level 2
and go down one level at a time. A component shown at different depths, such as
`RouteListItem` or `SystemAlertsCard`, takes a `headingLevel`. ui-theme styles
headings by level, and makes an `h2` a small capitalized label, so a heading
keeps the look it was designed with through a class instead, such as
`transit-h5-style` in `index.css`.

`headings.spec.ts` loads every page and state on desktop and on a phone. It
checks that there's one level-one heading, that it matches the title, and that
the app's name isn't a heading. It also runs axe's `page-has-heading-one`,
`heading-order`, `empty-heading` and `landmark-unique` rules, which are best
practices outside the WCAG tags above.

### Keyboard checks

The other `*.spec.ts` files in `packages/applications/go-by-transit/e2e/`
check keyboard behaviour and phone layouts that axe can't see, such as where
Tab moves focus from an open popover, whether the popover closes, and whether
another control covers one at 360 px wide. They use the same network stubs,
run in the same three projects, skipping the projects a check doesn't apply
to, and run with `npm run test:a11y`.

### Map attribution

`map-attribution.spec.ts` checks the attribution Mapbox shows over the Nearby
map, with the Places map layers on so it lists the app's own sources. The
stubs don't load map tiles, so it lays the attribution's box over black and
over white and checks that its text, and its links before and while hovered,
are at least 4.5:1 against both, and that the links are underlined.

### Selected and focused tabs

`selected-cues.spec.ts` checks the tab bars outside ui-theme's Tabs, on the
Lines page, Nearby and the stop page, and the route filters on a Nearby stop.
The selected tab has a bar along its bottom edge, at least 3:1 against its
fill at rest and while hovered, and the other tabs have none. A tab with
keyboard focus has a solid outline at least 2 px wide and 3:1 against the
tab, drawn inside the tab bar, which clips anything outside it, and focus
thickens the selected tab's bar. A picked route filter has a check mark at
least 3:1 against its fill.

### Short windows

`short-viewport.spec.ts` loads every page at 320×256 CSS pixels, a 1280×1024
screen at 400% zoom. It checks that the content gets the window rather than a
strip between the header and footer: the whole page scrolls, so the header and
footer scroll away, nothing spills out over the footer, the page doesn't
scroll sideways, and the Nearby map is at least half the window tall. The
pseudo-locale check runs the same test on the stop page and Nearby in `en-XA`
and `en-Arab`, whose longer text makes the header taller.

### Map popups

`map-popups.spec.ts` opens the vehicle details, the Board at popup and a stop
popup. The stubs don't load map tiles, so it lays each popup's background over
black and over white, and checks that all of its text, apart from text on a
background of its own such as a button's, is at least 4.5:1 against both.

### Narrow windows

`narrow-map.spec.ts` loads each Nearby view on 360×740 and 390×844 phones and
at 640×512 CSS pixels, a 1280×1024 screen at 200% zoom, with Vehicles on. It
checks that the map is at least 40% of the window tall, that the list, map,
map controls and vehicle status don't overlap, that the controls and vehicle
status can be scrolled to, and that the page doesn't scroll sideways.

### Motion

`location-dot-motion.spec.ts` checks the red dot on the stop page's map. It
compares screenshots of the map half a second apart: with reduced motion the
dot doesn't move at all, and without it the dot stops pulsing within the 5
seconds WCAG 2.2.2 allows.

## Run the checks locally

```powershell
npm ci
npx playwright install chromium
npm run lint
npm run test:storybook
npm run test:a11y
```

`npm run test:a11y` builds the app first, so it takes a few minutes. If port
4317 is in use, set `A11Y_PORT` to another port. The run refuses to reuse a
server that's already listening, so it can't check some other app by mistake.
Run one route or project with, for example,
`npx playwright test --project=dark -g "Stop catalog"`.

## What isn't covered

Automated checks find only part of WCAG. They don't prove a page is
accessible. Before a public release, still check by hand:

- keyboard-only use, including focus order and visible focus on the map
  controls, popovers and dialogs,
- a screen reader, especially live arrival updates and map announcements,
- 200% zoom and 320 px reflow,
- reduced motion,
- contrast in every theme, including states axe doesn't reach, such as hover,
  focus and error messages.

The page checks also don't cover:

- states the network stubs can't reach: trip-planner results and itineraries,
  selected map features and their popups, and failed requests,
- a select menu that's still loading. No page shows one: the trip planner's
  stop picker is disabled until its stops load. The `MultiSelect` unit tests
  check that its menu isn't an empty list box,
- live TriMet and Mapbox data. Tiles, map labels and real alerts aren't loaded,
  so text drawn on the map canvas isn't checked,
- other browsers than Chromium.

## Known gaps

- **Contrast over the page gradient.** axe reports text over the body's
  background gradient as "incomplete" rather than passing it. This covers the
  header, navigation, footer and nearby tiles. Measured against the worst point
  of the gradient, the lowest ratio is 4.81:1, for the nearby tiles' time in
  the dark theme. The checks don't catch a regression here, so recheck
  contrast by hand when you change those colors.
- **Map content.** The map is a canvas, so assistive technology can't read
  what's drawn on it. The Nearby lists are the keyboard and screen-reader
  alternative, and the map's accessible name says so: Mapbox's "Map" label is
  replaced with one that names the Nearby transit or Nearby places list (see
  `NearbyMapV2`). This is what the map shows and where the same information
  and actions are without it:

  | On the map                                                                                                                                        | Without the map                                                                                                                                                                                                                                                                           |
  | ------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
  | Nearby stops. Hover shows the stop ID and routes; click opens the stop.                                                                           | The stops list: each stop's name, ID badge and route directions, linked to the stop. Focusing a stop highlights it on the map.                                                                                                                                                            |
  | A route's line and stops. Hover shows the stop name, ID and route; click opens the stop.                                                          | The route's stop list, with each stop's name and ID linked to the stop.                                                                                                                                                                                                                   |
  | Directions: the boarding and destination stops, and candidate destinations with "Set as destination".                                             | The directions panel and its destination picker, which lists, searches and selects the same stops.                                                                                                                                                                                        |
  | Vehicles. Hover shows the route, direction, trip, destination sign and report time; click adds "Follow trip".                                     | The Vehicle picker under the map. "Vehicle details" opens the same details with "Follow trip" and moves focus into them.                                                                                                                                                                  |
  | Trip planner paths and stops.                                                                                                                     | The itinerary list. The stops on the map are buttons that open their actions.                                                                                                                                                                                                             |
  | Places and clusters. Hover shows the name, category, address and notes; click selects a place or lists overlapping places.                        | The places list (name, and address or category) with its count. Each place links to its details, which have the address, notes and actions. Overlapping places are listed as links.                                                                                                       |
  | Current location, search radius, map center and dropped pin.                                                                                      | The location status beside the map, which names the stop nearest the map center or pin, and the radius, search, pin and location buttons. "Search around a stop or place", at the top of the Nearby list, searches around a stop found by name or ID or a place found by name or address. |
  | Places map layers: neighborhoods, trails, bike lines and crossing deficiencies. Hover shows a crossing deficiency's streets and the layer's note. | Under each shown layer in Map layers, "… in this map area" lists its neighborhoods, trails, routes (noting difficult connections) or crossing deficiencies by their streets, with the layer's note.                                                                                       |

  Three Places map layers are visual context only, and their help text in Map
  layers says so. Every sidewalk and every PedPDX crossing has the same
  generic name, so a list would only repeat it, and an area at the zoom where
  street trees show holds thousands of them. Their hover popups have nothing a
  list could usefully add.

  Mapbox's own controls come from a third party and are only checked as far as
  axe reaches them.
