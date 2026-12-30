# Internationalization

Overworld follows the wintermuted internationalization standard, described in
`i18n/STANDARD.md` in [wintermuted/corpo](https://github.com/wintermuted/corpo).
Go By Transit is ready to translate: English is the source language, and adding
a language means adding a catalog. No other language ships yet.

The work is tracked in [#1058](https://github.com/wintermuted/overworld/issues/1058).
Every view is converted; see [Conversion status](#conversion-status).
[ADR 0004](adr/0004-adopt-i18next-with-a-shared-i18n-package.md) records why
the setup is organized this way, and
[ADR 0005](adr/0005-show-transit-times-in-the-agency-time-zone.md) records the
rule for labelling transit times.

## How it works

| Piece                                   | Where                                                                                                                                   |
| --------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| i18next setup, document language, title | `packages/util/i18n` (`@overworld/i18n`): `setupI18n`, `syncDocumentLanguage`, `syncDocumentTitle`                                      |
| Formatters                              | `@overworld/i18n`: `useFormatters()` and `createFormatters(language)`, which use `Intl`, plus `formatDistance` and `needsTimeZoneLabel` |
| The app's catalogs and instance         | `packages/applications/go-by-transit/src/i18n/`: `config.ts`, `locales/en.ts`, `i18next.d.ts`                                           |
| Shared packages' catalogs               | `@overworld/ui/i18n` (namespace `ui`) and `@overworld/maps/i18n` (namespace `maps`), which the app adds to its resources                |
| Times                                   | `@overworld/ui`: `useTimeDisplay()` and `AGENCY_TIME_ZONE`                                                                              |
| Storybook                               | `packages/presentation/storybook/.storybook/i18n.ts`, with a locale menu in the toolbar                                                 |
| Pseudo-locales                          | `packages/util/i18n/src/pseudo-locale.ts`, copied unchanged from corpo                                                                  |
| Value isolation                         | `isolate()` in `@overworld/i18n`, `packages/util/i18n/src/isolate.ts`, copied unchanged from corpo                                      |
| Catalog check                           | `src/i18n/catalogs.test.ts`, using `tools/i18n/catalog-check.ts`, copied unchanged from corpo                                           |
| Page check                              | `e2e/pseudo-locale.e2e.ts`, using `tools/i18n/pseudo-locale-page.ts`, copied unchanged from corpo                                       |
| Lint                                    | `.oxlintrc.i18n.json` and `tools/i18n-plugin.mjs`, copied unchanged from corpo and extended by `.oxlintrc.json`                         |
| Stylelint                               | `.stylelintrc.i18n.json`, copied unchanged from corpo and extended by `.stylelintrc.json`, which reads `.scss` with `postcss-scss`      |

The app uses [i18next](https://www.i18next.com/) with
[react-i18next](https://react.i18next.com/) and
[i18next-browser-languagedetector](https://github.com/i18next/i18next-browser-languageDetector).

- **Language.** The app picks the language from `?lng=`, then the language the
  reader picked, saved under the `language` key in `localStorage`, then the
  browser's languages, and falls back to English. The detector never saves
  what it detects (`caches: []`); only `chooseLanguage` saves a language, for a
  future language picker. A `?lng=` link therefore doesn't stick.
- **The document.** `<html lang>` and `dir` follow `i18n.resolvedLanguage`, now
  and whenever the language changes. Each page sets its title from
  `pageTitle` in the catalog: the page's name, then the app's, such as
  "Plan a trip | Go By Transit". `RootAppRoutes.tsx` maps each route to its
  title, and a page that shows a stop, line or place passes its name with
  `usePageName`. Each value in a title, such as a stop's name and ID or a line's
  name, is isolated with `isolate()`, because the browser draws the title as
  plain text. `index.html` keeps the English title, descriptions and
  link-preview image, whose text is English, for link previews and crawlers.
- **Typed keys.** `i18next.d.ts` types `t()` against the English catalog, so
  TypeScript rejects a key that isn't in it.
- **Tests.** Vitest loads the app's i18n config before every test, in English,
  so tests keep using English text. `vitest.config.mts` sets `TZ` to
  `America/Los_Angeles`, so times render the same on every machine; tests of
  the zone label pass a device time zone explicitly.

## Adding text

1. Add the message to `src/i18n/locales/en.ts`, grouped by the screen or
   component that shows it. Text in `@overworld/ui` goes in its `ui` catalog,
   `packages/presentation/ui/src/i18n/en/`, and is read with
   `useTranslation("ui")`. Text that `@overworld/maps` writes into the map goes
   in `packages/geography/maps/src/i18n/en.ts` and is read from the `maps`
   namespace when the element is built. Mapbox GL's own control text, such as
   the map's "Map" label, comes from its `controls` group.
2. Render it with `t("group.key")` from `useTranslation()`, or with `<Trans>`
   for a message with markup, such as `"straight-line<hidden> from your shared
   location</hidden>"` with `components={{ hidden: <span className="wm-sr-only" /> }}`.
   Don't name a `<Trans>` tag `link`.
3. Use interpolation, never concatenation: `t("nav.timeSettings", { time })`
   with `"Time display settings, current time {{time}}"`. Values can't contain
   braces.
4. Use plural keys with `count`: `showMore_one` and `showMore_other`.
5. Format numbers, dates, times, units and lists with `Intl` in the active
   language, through `useFormatters()`, and times through `useTimeDisplay()`.
   Never call `toLocale*String()` without a locale or hard-code `en-US`. A
   formatted value isn't data, so don't mark it `translate="no"`. See
   [Times and distances](#times-and-distances).
6. Mark text that's never translated with `translate="no"`. That covers TriMet
   and map data, such as stop, route and agency names, place names, and
   anything a user typed. TriMet's service brands, MAX, WES and Streetcar, are
   agency names, so they're data too; generic words such as "Bus" and "All
   lines" are catalog text. So are the trip planner's travel modes, such as
   TriMet's `Light Rail`, which `modeName` in
   `packages/presentation/ui/src/journeys/travelModes.tsx` maps to
   `journeys.modes`; a mode it doesn't know is shown as data. TriMet's
   direction values, such as `west` or `in`, are catalog text too:
   `headingName` in `packages/presentation/ui/src/journeys/headings.ts` maps
   them, and their codes, to `journeys.headings`, leaves out `dest` and
   `name`, which have no phrase of their own, and shows a value it doesn't
   know as data. A detail header
   whose title is data, such as a
   stop name, passes `idIsData` to `TopNavBar` or `titleIsData` to
   `DetailHeader`; a title that mixes data and text passes a `<Trans>` element.
   Data cut off with an ellipsis, such as a long stop, route or place name,
   goes in
   `UserText` from `@overworld/ui`, a span with `translate="no"` and
   `dir="auto"`, and the span itself carries the ellipsis. An ellipsis follows
   its element's direction, so a Latin name in a right-to-left language then
   keeps its start and loses its end, as in English. `titleIsData` does this
   for a detail header, and `PlaceResultRow` for a place's name. Data that
   ends a line of catalog text, such as the address after a place search
   result's category, also carries its own ellipsis: the line is a flex row
   and the data shrinks, so the line's ellipsis, which lands on the left in a
   right-to-left language, doesn't cut the data's start.
   `e2e/truncated-names.e2e.ts` checks this in English and both
   pseudo-locales.
   Place category names, such as "Parks", are catalog text: use
   `placeCategoryName(t, category)` from `view/nearby/util/placeLabels.ts`. The
   English labels in `@overworld/places` are only used for search, which also
   matches the text a place shows in the current language: pass
   `placeSearchWords(t, formatList)` from `view/nearby/util/placeDataLabels.ts`
   to `searchPlaces` and `filterPlaces`. Don't
   lowercase a name to fit it into a sentence, which isn't right in every
   language. Give the sentence its own message instead: map cluster titles,
   such as "3 parks", use `placeClusterTitle(t, category, count)`, which has a
   plural message for each category, and zoom warnings use
   `contextOverlayZoomWarning(t, category, zoom)`. Short names built from a
   label, such as "Retry {{name}}" or "About {{name}}", take the label as it
   is in the catalog.
   The place data holds only what its sources say. Text the app writes about
   it is catalog text from `view/nearby/util/placeDataLabels.ts`:
   `placeName(t, place)` names a place its source doesn't name, such as
   "Playground with no name (OSM node 123)", `placeSiteType` names known
   OpenStreetMap type values and shows others as data, `dataCoverage` gives
   each data set's coverage note, and `contextFeatureName` and
   `contextFeatureNote` title and note the context layers' features. A
   sidewalk's popup names the PortlandMaps codes it knows, such as `CONC`,
   with `places.sidewalk` in the `maps` catalog and shows others as data:
   see `sidewalkDetails` in `packages/geography/maps/src/places/sidewalkPopup.ts`.
   Mark a
   place's name as data only when the source gave it: pass `translatedName` to
   `PlaceResultRow`, `SavedPlacesList` and `PlaceDetailsPanel` for a name from
   the catalog.
7. Use CSS logical properties, such as `margin-inline-start`, and mirror
   directional icons when `dir` is `rtl`. See
   [Right-to-left layouts](#right-to-left-layouts).
8. APIs return error codes, and the UI turns each one into a catalog message.
   See [Error codes](#error-codes).
9. Use `MultiSelect` from `@overworld/ui/select` for searchable selects. It
   takes react-select's placeholder, "No options" and "Loading..." notices,
   remove buttons and screen reader announcements from the `ui` catalog's
   `select` group; pass your own to replace them. Lint stops imports of
   `@wintermuted/ui-react-select`'s `MultiSelect`, which uses react-select's
   English. When an option mixes text and data, such as "Route 100 — MAX Blue
   Line", keep its `label` or `getOptionLabel` a plain `t()` string, which
   react-select filters on and reads to screen readers, and show it with
   `formatOptionLabel` and a `<Trans>` message that puts the name in
   `<bdi translate="no">`. The shown message has its own key beside the plain
   one, such as `nearbyStops.routes.optionShown`, with the same text.
10. Give every responsive `Table` an `aria-label` from the catalog. Without
    one, `@wintermuted/ui-react` names its scroll region "Scrollable table" in
    English, and the test setup fails any test that renders it.
11. Use `Dialog` from `src/component/modal/Dialog` for dialogs. It passes
    `@wintermuted/ui-react`'s `Dialog` a close button whose text and name come
    from the catalog's `dialog` group. Lint stops imports of
    `@wintermuted/ui-react`'s `Dialog`, which writes them in English.

## Times and distances

**Times.** Transit times are shown in the agency's time zone,
`America/Los_Angeles` (`AGENCY_TIME_ZONE` in `@overworld/ui`), formatted for the
active language. The reader can switch to the device's time zone or UTC in the
time display settings. A time gets its zone's short name, such as
`3:05 PM PST`, when the zone it's shown in has a different UTC offset from the
device's at that instant. The rule compares offsets, not zone names, so:

- a reader in Portland sees `3:05 PM`;
- a reader in Vancouver, on the same offset, sees `3:05 PM`;
- a reader in New York sees `3:05 PM PST`;
- a reader in Phoenix sees no label in summer, when Arizona's offset matches
  Pacific daylight time, and `PST` in winter;
- a reader who picks UTC sees `UTC` unless the device's offset is zero at that
  instant, so a device in London sees it in summer but not in winter.

`needsTimeZoneLabel(timeZone, at)` in `@overworld/i18n` decides this, and
`useTimeDisplay().formatTime` applies it, so views don't add their own labels.
The map's vehicle tooltips get their report times from the same formatter,
which the app passes to `@overworld/maps`.
TriMet's trip planner writes its planned times as English text on its own
clock, such as `1:39 PM`. `plannedTimes` in `@overworld/ui` reads them as times
in `AGENCY_TIME_ZONE` on the itinerary's date, or on the day nearest the current
time when TriMet gives none, and moves a time that passes midnight to the next
day, so the planner formats them like every other time. Text it can't read is
shown as TriMet wrote it, marked `translate="no"`.
The clock follows the language (12-hour for English, 24-hour for most others)
until the reader picks one.

**Distances.** `useFormatters().formatDistance(meters)` picks the units from the
language's region: feet and miles for the United States, Liberia and Myanmar,
and meters and kilometers everywhere else. A language without a region uses
its likely one, so `en` gets feet and miles. Distances under 1,000 feet or
meters are whole feet or meters, and longer ones are miles or kilometers to one
decimal place. Selects that offer a distance, such as Nearby's search radius
and the distance from a mapped trip in Places, offer round values in the same
units, from `RADIUS_CHOICES` and `TRIP_DISTANCE_CHOICES` in
`src/view/nearby/util/distanceChoices.ts`. When the language changes units, a
chosen distance becomes the nearest one offered. `e2e/distance-units.e2e.ts`
checks that the radius and the stop distances use the same units in English
and both pseudo-locales.

**In the pseudo-locales**, `installPseudoFormats()` makes `Intl` and
`toLocaleString()` format `en-XA` and `en-Arab` like Swiss English with
accented letters, so a value formatted for the active language looks different
from one hard-coded to `en-US`:

| Value       | `en-US`       | `en-XA`       | `en-Arab`     |
| ----------- | ------------- | ------------- | ------------- |
| Date        | `12/20/2026`  | `20.12.2026`  | `20.12.2026`  |
| Time of day | `3:05 PM PST` | `15:05 ƓḾŦ-8` | `15:05 ƓḾŦ-8` |
| Number      | `1,234.5`     | `1’234.5`     | `1 234.5`     |
| Distance    | `850 ft`      | `850 ƒŧ`      | `850 ƒŧ`      |

`en-Arab` also formats as a right-to-left language with Latin digits does, so a
formatted value stays together in a right-to-left message: it writes each word,
such as `ƒŧ`, right to left, groups digits with a narrow no-break space
(U+202F), puts left-to-right marks (U+200E) before a minus or plus sign and
on both sides of `%`, and starts a price, such as a trip's fare, with a
right-to-left mark (U+200F), as Arabic and Hebrew do, so its currency symbol
stays before the number.

The clock follows the language, so the pseudo-locales show a 24-hour clock
until the reader picks one. Formatted times, dates, numbers and distances don't
need `translate="no"`; the page check fails a value that's still in an
`en-US` format.

## Right-to-left layouts

Stylesheets use logical properties, such as `padding-inline-start`,
`inset-inline-end` and `text-align: start`, so layouts mirror when `<html dir>`
is `rtl`. Stylelint fails on physical `left` and `right` CSS in `.css` and
`.scss` files. Two kinds of physical positioning stay on purpose:

- **Mapbox's controls and popups**, because the map itself doesn't mirror.
  Mapbox anchors popups by their physical side and draws the tip with that
  side's border, so the tip colors in `index.css`, `NearbyPlaces.scss` and
  `NearbyViewComponent.scss` recolor the same border. Mapbox keeps its logo
  bottom-left, so the space `App.css` keeps beside it uses `left`. Each of
  these lines has a Stylelint exception that says so.
- **Popovers placed from measured positions**, such as the places help panel
  and the route control popover, which set `left` and `top` from
  `getBoundingClientRect()` in viewport coordinates. Stylelint doesn't check
  styles set from script.

Icons that point along the reading direction, such as back and disclosure
carets, mirror in right-to-left languages through
`@overworld/ui/directional-icons.css`, which the app and Storybook load. It
lists Font Awesome's left and right carets, chevrons, angles and arrows, so a
new directional icon from that set mirrors without extra work. The rule reads
the `dir` attribute rather than `:dir(rtl)`, because the build rewrites
`:dir(rtl)` as a list of right-to-left languages that leaves out `en-Arab`.
Its zero specificity lets a component's own transform, such as an open
disclosure's rotated caret, still apply. Icons that don't point, such as a
clock or a bus, don't mirror. A `›` in a message, such as "View arrivals ›",
mirrors on its own, because Unicode mirrors that character in right-to-left
text.

Data shown on its own, such as a TriMet route or direction name, goes in
`UserText` even when it isn't cut off, in an element with `dir="auto"`, such as
the trip planner's route badges, or in a `<bdi>` in code that builds DOM
itself, such as the map's vehicle details. Without its own direction, a name
that starts with a number reorders in a right-to-left page: "15-Belmont/NW
23rd" reads "Belmont/NW 23rd-15", because the hyphen takes the page's
direction. Data that always reads left to right, such as a stop's coordinates,
gets `dir="ltr"`. `e2e/name-order.e2e.ts` checks the vehicle details, the
Nearby directions header, the trip planner's stop suggestions and the stop
page's coordinates in English and both pseudo-locales.

Isolate a value inside a message the same way: in a `<bdi>` or `UserText`, with
`translate="no"` for data, including in a `<Trans>` message, or with `isolate()`
from `@overworld/i18n`, which puts it between U+2068 and U+2069, in a string the
browser draws as plain text, such as a native `<option>`, a select's label, a
native `title` or `document.title`. A stop's name before its ID in brackets
needs this: without it, a right-to-left message draws the ID before the name.
`e2e/name-order.e2e.ts` checks this in the trip planner's stop suggestions and
a chosen trip. A value in an `aria-label`, and one formatted with `Intl` for the
active language, needs nothing. A list of data joined with `Intl.ListFormat`,
such as a stop popup's route numbers, still does, because its items are data:
the stop popup puts it in a `<bdi translate="no">`. `en-Arab` lays out a value
as an Arabic message would, so a value that isn't isolated moves there: a bare
`#C084FC` reads `C084FC#`. The page check fails it, naming the element and how
the value reads isolated, such as `text "205 NE Russell Street" in p moves "205
NE Russell Street" to "NERussellStreet205"; isolated, it reads
"205NERussellStreet"`.

`isolate()` is corpo's copy and takes a string, so pass a number as
`String(value)`, as the route ID in a Nearby route's details link does. Don't
isolate values with an i18next hook: it would put the isolates into every
English value too, where they stay in copied text and in an accessible name,
and it can't reach a value rendered outside a message.

## Error codes

Packages don't produce text for the reader. A package whose errors reach the
UI exports a union of string codes, and its errors and hook state carry a code:

| Package                    | Codes                                                                       |
| -------------------------- | --------------------------------------------------------------------------- |
| `@overworld/routing`       | `WalkingErrorCode`, on `WalkingError` and `useWalkingEstimates().errorCode` |
| `@overworld/trimet-client` | `VehicleErrorCode`, `VehicleFeedMessageCode`, `VehicleTripErrorCode`        |
| `@overworld/bookmarks`     | `BookmarkErrorCode`, on `BookmarkError`; `BookmarkShortcutsErrorCode`       |
| `@overworld/places`        | `SavedPlacesErrorCode`, `PlacesViewErrorCode`                               |

The app turns each code into catalog text in `src/i18n/errorText.ts`, and
`@overworld/ui` does the same for the codes it shows. Each function is a
`switch` with a literal key per code, so the catalog check sees every key and
TypeScript flags a new code that has no text:

```ts
export function walkingErrorText(t: TFunction, code: WalkingErrorCode) {
  switch (code) {
    case "rateLimited":
      return t("errors.walking.rateLimited");
    // one case per code
  }
}
```

A message that explains an error takes the mapped text as a `{{reason}}`
variable, such as `nearbyStops.walkingAccess.failed`. A code is kept as a
boolean where the screen already shows one fixed message.

Error messages stay in English for logs and the console; the UI doesn't show
them. Text that comes from the agency, such as a TriMet trip planner error, is
transit data: it isn't translated and is shown in an element with
`translate="no"`.

## What's checked

| Check      | What it covers                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               | Where it runs                                                                    |
| ---------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------- |
| Lint       | oxlint's `react/jsx-no-literals`: text written in JSX, and string literals in `alt`, `aria-*`, `label`, `placeholder` and `title`, in every TSX file under `packages/`. Tests, stories and `e2e/` are exempt.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                | `npm run lint`, the pre-commit hook, and the CI workflow                         |
| Formatting | `wintermuted-i18n/active-locale`: `toLocaleString()`, `toLocaleDateString()`, `toLocaleTimeString()` and `Intl` constructors, such as `Intl.DateTimeFormat` and `Intl.Collator`, with no locale, with `undefined` or `[]`, or with a hard-coded `en-US` or `en`, in every JavaScript and TypeScript file under `packages/`. Tests, stories and `e2e/` are exempt.                                                                                                                                                                                                                                                                                                                                                                                                            | `npm run lint`, the pre-commit hook, and the CI workflow                         |
| CSS        | Stylelint: physical `left` and `right` CSS in every `.css` and `.scss` file, such as `margin-left`, `border-right-color`, `text-align: right`, `float: left`, and four-value shorthands such as `padding: 0 1rem 0 0` whose left and right differ                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            | `npm run lint`, in the CI workflow                                               |
| Types      | `t()` and `<Trans i18nKey>` only take keys in the English catalog                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            | `npm run typecheck`, in the CI workflow                                          |
| Catalogs   | Every literal key that the app, `@overworld/ui` and `@overworld/maps` use is in English, and every other language has English's keys, plural forms and variables                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             | `npm test` (`src/i18n/catalogs.test.ts`), in the CI workflow                     |
| Pages      | Every route, in `en-XA` and `en-Arab`: `<html lang>` and `dir`, that the title, visible text and user-facing attributes are pseudo-localized, that no text has a number or date only `en-US` formats that way, such as `1,234.5` or `12/20/2026`, that the page doesn't scroll sideways, and that no container holding the main content scrolls sideways or cuts content off with `overflow-x: hidden` or `clip`. It only logs, for review, a tab strip or toolbar that scrolls, two-dimensional content such as a table, and text cut off with an ellipsis. In `en-Arab`, it fails a value that moves because it isn't isolated (`findReorderedValues`). A value a message interpolates into an attribute or the title, such as a stop name in an `aria-label`, is skipped. | `npm run test:pseudo-locale`, in the CI workflow's Pseudo-locale page checks job |
| States     | Each menu, dialog and panel in `e2e/states.ts`, opened in `en-XA` and `en-Arab`, gets the same checks as a page. A value that react-select's live region announces, such as a typed query, is skipped as one in an attribute is.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             | `npm run test:pseudo-locale`, in the CI workflow's Pseudo-locale page checks job |
| Mirroring  | The back caret mirrors in `en-Arab` and not in `en-XA`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       | `npm run test:pseudo-locale`, in the CI workflow's Pseudo-locale page checks job |
| Build      | The production build doesn't contain the pseudo-locales or `installPseudoFormats()`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          | The CI workflow's Pseudo-locale page checks job                                  |

Use the active language, such as `i18n.language` or `useFormatters()`, for
anything the reader sees. For a value that isn't shown, such as an offset or a
sort key, read numbers rather than formatted text, as `timeZoneOffset` does.

The routes are listed once, in `e2e/routes.ts`, for the accessibility and
pseudo-locale page checks. **Add new routes there.**

### Pseudo-locales

Development, test and `--mode e2e` builds load two pseudo-locales generated
from the English catalog, and call `installPseudoFormats()` in
`src/i18n/config.ts` before anything formats a value. Production builds leave
both out. Storybook's preview (`.storybook/i18n.ts`) always has them.

- `en-XA`: every letter accented, about 40% longer, in brackets, such as
  `[Ƥŀȧƞ ȧ ŧřīƥ]`. It shows text that isn't from the catalog and layouts that
  break with longer text. When a message ends in a value, such as
  `{{count}}` or a `<Trans>` tag the app fills in, the filler follows it as a
  word of its own.
- `en-Arab`: accented, with each word written right to left between Arabic
  letter marks (U+061C), so spaces, digits, punctuation and values lay out
  around the words as they would in Arabic. It shows layouts that don't mirror
  and values that aren't isolated.

Both mark each interpolated value with invisible tag characters, U+E007B before
it and U+E007D after it, which tell the page check which text is a value. They
don't change how the value lays out, so it moves as it would in a real catalog.
`normalizePlaceSearch` in `@overworld/places` removes them, with the other
formatting characters, before matching what the reader types.

Open any page in development with `?lng=en-XA` or `?lng=en-Arab` to look at it.

## Run the checks locally

```powershell
npm ci
npx playwright install chromium
npm run lint
npx vitest run --project unit packages/applications/go-by-transit/src/i18n
npm run test:pseudo-locale
```

`npm run test:pseudo-locale` runs the Nx `pseudo-locale` target of
`@overworld/go-by-transit`. It builds the app with `vite build --mode e2e` into
`node_modules/.cache/pseudo-locale-<port>`, serves it on `127.0.0.1:4318` (set
`PSEUDO_LOCALE_PORT` to change it), and stubs the network as the accessibility
check does.

## Exceptions

Every exception is as narrow as possible, says why in a comment, and links an
open issue labeled `i18n`, unless there's nothing to fix: text that's never
translated, or layout that mustn't mirror. Prefer `translate="no"` over the
page check's `allow` list. Don't edit the copied files (`.oxlintrc.i18n.json`,
`tools/i18n-plugin.mjs`, `.stylelintrc.i18n.json`, `pseudo-locale.ts`,
`isolate.ts`, `catalog-check.ts`, `pseudo-locale-page.ts`), don't turn rules
off to make CI pass, and keep the copies in `.oxfmtrc.json`'s `ignorePatterns`. The
pre-commit hook leaves files that match those patterns out of its format check.

An exception to a lint rule or a Stylelint rule covers the next line only:

```ts
// oxlint-disable-next-line wintermuted-i18n/active-locale -- <why> <issue>
```

```css
/* stylelint-disable-next-line property-disallowed-list -- <why> <issue> */
```

In `.scss` files, the Stylelint comment can also start with `//`.

Current exceptions:

- `src/test/**`: test fixtures render literal English, as tests do.
- The typed search check names react-select's live region
  (`#aria-selection, #aria-focused, #aria-results, #aria-guidance`) in the page
  helper's `liveRegions`. react-select renders the announcements `MultiSelect`
  builds with `t()` as plain strings, so a typed query or an option's name in
  them can't be marked `translate="no"`. The helper skips only the values the
  messages interpolate there, so English in the messages themselves still
  fails.
- Stylelint allows the physical sides of Mapbox's controls and popups on seven
  lines, in `App.css`, `index.css`, `NearbyPlaces.scss` and
  `NearbyViewComponent.scss`, because the map doesn't mirror. See
  [Right-to-left layouts](#right-to-left-layouts).

## Conversion status

| Area                                                        | Routes                                                                                        | Issue |
| ----------------------------------------------------------- | --------------------------------------------------------------------------------------------- | ----- |
| App shell: navigation, footer, dialogs, buttons, page title | All                                                                                           | Done  |
| Shared UI and maps, time and distance formatting            | All (the header uses the shared search and time display)                                      | Done  |
| Home and search                                             | `./`, `homepage-backup`                                                                       | Done  |
| Stops                                                       | `stops`, `stop/:id`                                                                           | Done  |
| Lines                                                       | `lines`, `lines/all`, `lines/max`, `lines/streetcar`, `lines/bus`, `lines/wes`, `lines/:id`   | Done  |
| Trip planner                                                | `planner`                                                                                     | Done  |
| Bookmarks                                                   | `bookmarks`                                                                                   | Done  |
| Nearby places                                               | `nearby`, `nearby/places`, `nearby/places/:placeId`                                           | Done  |
| Nearby stops and routes                                     | `nearby/stops`, `nearby/routes`, `nearby/simple-routes` and their detail routes               | Done  |
| Nearby directions                                           | `nearby/planner`, `nearby/directions`, `nearby/directions/arrivals`, `nearby/directions/trip` | Done  |
| API error codes                                             | None                                                                                          | Done  |
| Logical CSS and mirrored icons                              | None                                                                                          | Done  |

## What isn't covered

- **Text outside JSX.** Lint doesn't see text in constants rendered as
  `{label}`, literals inside larger expressions such as
  `{done ? "Done" : "To do"}`, thrown error messages or other props. The page
  check finds the ones it can reach.
- **Formatting the rules can't see.** The formatting lint doesn't check a
  locale held in a variable, other hard-coded locales, such as `en-GB`,
  `localeCompare()` or `toLocaleUpperCase()`, or whether a format looks right.
- **Physical CSS outside stylesheets.** Stylelint doesn't check `style` props,
  styles set from script, `translateX()`, property names built with Sass
  interpolation, such as `margin-#{$side}`, or a direction held in a Sass
  variable.
- **Keys built at runtime**, such as ``t(`status.${code}`)``, aren't checked
  by the catalog check or the types.
- **States the page check doesn't reach.** The page check also opens each
  menu, dialog and panel in `e2e/states.ts`, the list the accessibility check
  uses. `pseudo-locale.e2e.ts` opens a few more: a search typed into a route
  filter, a bookmark section's routes, planned trips, an unnamed place and a
  Nearby stop's popup with its route list. `sidewalk-popup.e2e.ts` hovers a
  sidewalk. Other selected map features aren't checked.
- **The map canvas.** Labels drawn by Mapbox aren't checked.
- **Real languages.** The pseudo-locales don't show real lengths, fonts, line
  breaking or plural rules.
- **Formats the page check can't tell apart.** A hard-coded `en-US` number
  such as `12.5`, or a date without a year such as `12/20`, looks the same in
  both, so `@overworld/i18n`'s distance tests also use a real second locale,
  `de`. `Temporal`'s own `toLocaleString()` isn't covered.
- **Transit and map data**, such as stop, route and agency names and alerts,
  and anything users type, aren't translated.
- **wintermuted-ui's built-in English.** A responsive `Table` labels its
  scroll region "Scrollable table" unless it's given an `aria-label`, so views
  pass their own, and the test setup (`src/test/setupDOMTests.js`) fails any
  test that renders one without. `Dialog`'s English close button is replaced
  by the app's (rule 11).

Before a public release, work through the manual checklist in the standard on
the pages the release changes, in both pseudo-locales.
