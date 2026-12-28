# Accessibility statement for Go By Transit

[![WCAG 2.2 AA checks](https://img.shields.io/endpoint?url=https%3A%2F%2Fwintermuted.github.io%2Foverworld%2Fbadges%2Faccessibility.json)](https://github.com/wintermuted/overworld/actions/workflows/ci.yml?query=branch%3Amaster)
[![Manual accessibility check: not yet](https://img.shields.io/badge/manual_check-not_yet-6e7781)](#manual-checks)

Go By Transit should be usable by everyone, including people who use a
keyboard, a screen reader, zoom or reduced motion. This statement says what we
check, what we know doesn't work yet and how to tell us about a barrier.

Last updated: December 26, 2026.

## Target

Go By Transit aims to meet the
[Web Content Accessibility Guidelines (WCAG) 2.2](https://www.w3.org/TR/WCAG22/)
at Level AA, following the wintermuted accessibility standard
(`accessibility/STANDARD.md` in
[wintermuted/corpo](https://github.com/wintermuted/corpo)). That means every
Level A and Level AA success criterion, on every page and in every state you
can reach, in the light and dark themes, on a desktop and on a phone.

## Conformance status

Go By Transit hasn't been evaluated against every WCAG 2.2 Level A and AA
success criterion, so we don't claim that it conforms. Its checks are below.
Passing them doesn't mean it conforms.

## Automated checks

These checks run on every pull request and every push to `master`, and any
violation fails the run. The checks badge at the top shows whether the page
checks passed on `master`, and
[the latest results](https://github.com/wintermuted/overworld/actions/workflows/ci.yml?query=branch%3Amaster)
list each check.

| Check       | What it covers                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| ----------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Static lint | The standard's 27 jsx-a11y rules, in the shared `.oxlintrc.a11y.json`, on every TypeScript and TSX file under `packages/`.                                                                                                                                                                                                                                                                                                                                                                                                                        |
| Components  | Every story in the component catalog, `packages/presentation/storybook`, rendered in Chromium, run through its play function and checked with axe against WCAG 2.2 Level AA.                                                                                                                                                                                                                                                                                                                                                                      |
| Pages       | Every Go By Transit route, and the states you reach by opening a menu, dialog, panel or popup: 26 routes and 29 states, 55 in all. Each is checked with axe against WCAG 2.2 Level AA in the light and dark themes on a desktop, and in the light theme on an emulated phone. More page checks cover what axe can't see: headings and page titles, keyboard focus, popups, the contrast of map popups, attribution, field borders and hovered primary buttons, pressed buttons, selected tabs, short and narrow windows, text spacing and motion. |

Automated checks find only some barriers. They don't check:

- keyboard-only use beyond the controls the keyboard checks test, including
  focus order and visible focus on the map controls, popovers and dialogs;
- what a screen reader announces, especially live arrival updates and map
  announcements;
- 200% zoom, 320 CSS pixel reflow, text spacing and reduced motion beyond the
  pages and states their checks load;
- contrast in states axe doesn't reach, such as hover, focus and error
  messages, apart from the map popups, map attribution, pressed buttons and
  hovered primary buttons the checks measure;
- contrast over the page's background gradient. axe reports text over it, in
  the header, navigation, footer and nearby tiles, as incomplete instead of
  passing it. Measured by hand against the gradient's worst point, the lowest
  is 4.81:1, for the nearby tiles' time in the dark theme, so recheck it by hand
  when those colors change;
- whether names, labels and text alternatives make sense, only that they
  exist;
- states the network stubs can't reach: trip planner results and itineraries,
  most map feature popups, and most failed requests;
- a select menu that's still loading. No page shows one: the trip planner's
  stop picker is disabled until its stops load. The `MultiSelect` unit tests
  check that its menu isn't an empty list box;
- live TriMet and Mapbox data. Tiles, map labels and real alerts aren't
  loaded, so the text, lines and markers drawn on the map aren't checked.
  Assistive technology can't read the map either: the Nearby lists are its
  alternative, as [Map content](#map-content) shows;
- Mapbox's own controls, from a third party, beyond what axe reaches;
- browsers other than Chromium.

## Manual checks

In December 2026, a session went through the manual checklist on every page and
state, 67 in all, in the light and dark themes, in Chromium, at desktop width,
at 200% and 400% zoom and with a Pixel 7 phone emulated. It's recorded in
[corpo#264](https://github.com/wintermuted/corpo/issues/264#issuecomment-7993802178),
with the issues it opened. All of them are fixed. It reviewed the browser's
accessibility tree instead of using a screen reader, so it isn't a whole pass
yet: someone still needs to try the main tasks with NVDA and VoiceOver and on a
real phone. It also didn't cover the component catalog, real map tiles, live
TriMet data, the operating system's zoom, reduced motion and high contrast
settings, or the Nearby route details at 200% zoom and 320 CSS pixels wide.

## Known limitations

None known.

## Tested with

- **Browsers:** Chromium, in the automated checks and the session pass.
- **Themes and modes:** light and dark.
- **Viewports:** 1280 by 720 CSS pixels and an emulated Pixel 7 phone, 412 by
  839, in the automated checks, whose layout checks also use 320 by 256, 360 by
  740, 390 by 844 and 640 by 512. The session pass used 1280 by 900, 640 by
  450, 320 by 256 and the Pixel 7 in portrait and landscape.
- **Assistive technology:** none yet; the manual checks will use NVDA with
  Firefox and VoiceOver with Safari.

Go By Transit relies on HTML, CSS, JavaScript, WAI-ARIA and SVG to work with
your browser and assistive technology. Its maps are drawn with WebGL, through
Mapbox GL JS.

## Report a barrier

If something in Go By Transit stops you from using it, please tell us:

- [Open an issue](https://github.com/wintermuted/overworld/issues/new?labels=a11y&title=Accessibility%20barrier%3A%20).
  Say what you were trying to do, on which page, and which browser and
  assistive technology you use.

We'll add it to Known limitations and track the fix there.

## For contributors

| Check       | Command                                     | In CI                                                                                                    |
| ----------- | ------------------------------------------- | -------------------------------------------------------------------------------------------------------- |
| Static lint | `npm run lint`, also in the pre-commit hook | The CI workflow's `checks` job                                                                           |
| Components  | `npm run test:storybook`                    | The CI workflow's Storybook job                                                                          |
| Pages       | `npm run test:a11y`                         | The CI workflow's Page axe checks job, which also writes the [WCAG checks badge](#the-wcag-checks-badge) |

`.oxlintrc.a11y.json` is a byte-for-byte copy of the corpo file. Don't edit it
here. `.oxlintrc.json` extends it, and repository-specific rule options and
`settings.jsx-a11y` belong in `.oxlintrc.json`. The repo config leaves the
`correctness` category off, so no jsx-a11y rules run beyond the shared 27.

Storybook stories set `parameters.a11y.test: "error"`, so an axe violation
fails the story's test.

### Page checks

The Go By Transit app has no sign-in, so every route in
`packages/applications/go-by-transit/src/routes/RootAppRoutes.tsx` is checked.
The list is in `packages/applications/go-by-transit/e2e/routes.ts`, which the
[pseudo-locale page check](internationalization.md) shares.
**Add new routes to it.**

The checks use `@axe-core/playwright` with the `wcag2a`, `wcag2aa`, `wcag21a`,
`wcag21aa` and `wcag22aa` tags, in three Playwright projects: `light` and
`dark`, at the Desktop Chrome size, and `mobile`, an emulated Pixel 7 in the
light theme.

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
  the feature flags dialog, the map preview and alert details on Home, and a
  line's and a stop's alerts,
- the stop catalog's notes, and a stop whose arrivals fail to load,
- the trip planner's stop suggestions, a stop search with no matches, and
  recent trips,
- the Nearby route filters, sorting, route groups, route details, stop
  departures, destination picker, the Board at marker's popup, route arrival
  panels, Places panels, Places help, place sources, map layer lists and the
  search around a stop or place,
- the vehicle details panel and a followed vehicle's trip,
- the bus lines panes,
- a bookmark section in edit mode, with its stop picker open and showing
  "No options",
- the Bookmarks page's backup downloading, a backup's restore review, and a
  backup from another app refused.

**Add new menus, dialogs and expandable panels to it.** A state can add network
stubs in `setup`, as the vehicle and alert states do. Find controls by class,
ID, role or structure rather than by their English text, because the
pseudo-locale check opens each state in `en-XA` and `en-Arab` too (see
[internationalization](internationalization.md#whats-checked)). Run only the
states with `npx playwright test -g "opened"`.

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

### Field borders and primary buttons

`field-borders.spec.ts` loads the pages with text fields and selects: the
home page, the stop catalog, the trip planner, Nearby, Places and Bookmarks.
It checks that the border of every field it can see, including the trip
planner's From and To `MultiSelect` controls, is solid and at least 3:1
against both the surface behind the field and the field's own fill.
`primary-hover.spec.ts` hovers the map's Vehicles toggle and a followed
vehicle's North-up button, both primary buttons, and checks that their label
is at least 4.5:1 against their fill at rest and while hovered. ui-theme 2.3.0
gives the primary hover fill (wintermuted/wintermuted-ui#87). Until a ui-theme
release has wintermuted/wintermuted-ui#188, `App.css` sets the field border
colour that change gives.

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

### Tooltips

`tooltips.e2e.ts` hovers and then focuses each button in the Stop actions
group of a Nearby route's arrivals panel, on desktop and on a 360×740 phone,
in `en`, `en-XA` and `en-Arab`. It checks that each tooltip shows in full:
inside the window, and inside the panel and every other element that clips its
overflow. It runs with the pseudo-locale checks, which build the
pseudo-locales, using `npx nx run @overworld/go-by-transit:pseudo-locale`.
ui-react's tooltips render inside the panel's scroll area, so `index.css`
keeps these tooltips inside the actions row until a ui-react release has
wintermuted/wintermuted-ui#241, which opens them in the top layer.

### Motion

`location-dot-motion.spec.ts` checks the red dot on the stop page's map. It
compares screenshots of the map half a second apart: with reduced motion the
dot doesn't move at all, and without it the dot stops pulsing within the 5
seconds WCAG 2.2.2 allows.

### The WCAG checks badge

In CI, `playwright.config.ts` adds Playwright's JSON reporter, which writes
`a11y-report.json`. After the page checks, the Page axe checks job runs
`scripts/a11y-badge.mjs` on it, which writes a
[Shields.io endpoint](https://shields.io/badges/endpoint-badge) file,
`badge/accessibility.json`: `passing · {N} tests` when every test passed on its
last attempt, or `failing · {failed} of {N} tests`. Every spec that
`npm run test:a11y` runs is an accessibility check, so the badge counts every
test in all three projects, and the step fails the job whenever the badge says
failing. The script is an unchanged copy of
`accessibility/tools/a11y-badge.mjs` in corpo. Don't edit it here; change it in
corpo and copy it again.

The CI workflow's `site` job puts the file at `badges/accessibility.json` in
the built site, on pull requests too, and its `deploy` job publishes the site
from pushes to `master`, so the badge at
<https://wintermuted.github.io/overworld/badges/accessibility.json> always
describes the live site. When the page checks fail, the site still deploys,
with a failing badge. When the page checks didn't run, the badge says
`failing · no scans ran`. See [development](development.md#focused-ui-tests-and-ci)
for the jobs.

### Map content

The map is a canvas, so assistive technology can't read what's drawn on it.
The Nearby lists are the keyboard and screen-reader alternative, and the map's
accessible name says so: Mapbox's "Map" label is replaced with one that names
the Nearby transit or Nearby places list (see `NearbyMapV2`). This is what the
map shows and where the same information and actions are without it:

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
layers says so. Every sidewalk and every PedPDX crossing has the same generic
name, so a list would only repeat it, and an area at the zoom where street
trees show holds thousands of them. Their hover popups have nothing a list
could usefully add.

### Run the checks locally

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
