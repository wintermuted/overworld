# Internationalization

Overworld follows the wintermuted internationalization standard, described in
`i18n/STANDARD.md` in [wintermuted/corpo](https://github.com/wintermuted/corpo).
Go By Transit is ready to translate: English is the source language, and adding
a language means adding a catalog. No other language ships yet.

The work is tracked in [#1058](https://github.com/wintermuted/overworld/issues/1058).
Until every area's text is in the catalog, the checks below skip the areas that
aren't converted yet. Each skip links its area's issue; see
[Conversion status](#conversion-status).

## How it works

| Piece                                    | Where                                                                                                   |
| ---------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| i18next setup, document language, title  | `packages/util/i18n` (`@overworld/i18n`): `setupI18n`, `syncDocumentLanguage`, `syncDocumentTitle`      |
| Formatters                               | `@overworld/i18n`: `useFormatters()` and `createFormatters(language)`, which use `Intl`                 |
| The app's catalogs and instance          | `packages/applications/go-by-transit/src/i18n/`: `config.ts`, `locales/en.ts`, `i18next.d.ts`           |
| Pseudo-locales                           | `packages/util/i18n/src/pseudo-locale.ts`, copied unchanged from corpo                                  |
| Catalog check                            | `src/i18n/catalogs.test.ts`, using `tools/i18n/catalog-check.ts`, copied unchanged from corpo           |
| Page check                               | `e2e/pseudo-locale.e2e.ts`, using `tools/i18n/pseudo-locale-page.ts`, copied unchanged from corpo       |
| Lint                                     | `.oxlintrc.i18n.json`, copied unchanged from corpo and extended by `.oxlintrc.json`                     |

The app uses [i18next](https://www.i18next.com/) with
[react-i18next](https://react.i18next.com/) and
[i18next-browser-languagedetector](https://github.com/i18next/i18next-browser-languageDetector).

- **Language.** The app picks the language from `?lng=`, then the language the
  reader picked, saved under the `language` key in `localStorage`, then the
  browser's languages, and falls back to English. The detector never saves
  what it detects (`caches: []`); only `chooseLanguage` saves a language, for a
  future language picker. A `?lng=` link therefore doesn't stick.
- **The document.** `<html lang>` and `dir` follow `i18n.resolvedLanguage`, now
  and whenever the language changes. The page title comes from
  `app.documentTitle`. `index.html` keeps the English title and descriptions
  for link previews and crawlers.
- **Typed keys.** `i18next.d.ts` types `t()` against the English catalog, so
  TypeScript rejects a key that isn't in it.
- **Tests.** Vitest loads the app's i18n config before every test, in English,
  so tests keep using English text.

## Adding text

1. Add the message to `src/i18n/locales/en.ts`, grouped by the screen or
   component that shows it.
2. Render it with `t("group.key")` from `useTranslation()`, or with `<Trans>`
   for a message with markup, such as `"straight-line<hidden> from your shared
location</hidden>"` with `components={{ hidden: <span className="wm-sr-only" /> }}`.
   Don't name a `<Trans>` tag `link`.
3. Use interpolation, never concatenation: `t("nav.timeSettings", { time })`
   with `"Time display settings, current time {{time}}"`. Values can't contain
   braces.
4. Use plural keys with `count`: `showMore_one` and `showMore_other`.
5. Format numbers, dates, times, units and lists with `Intl` in the active
   language, through `useFormatters()`. Never call `toLocale*String()` without a
   locale or hard-code `en-US`. Transit times stay in the agency's time zone
   (`America/Los_Angeles`), formatted for the active locale with the zone
   labelled.
6. Mark text that's never translated with `translate="no"`. That covers TriMet
   and map data, such as stop, route and agency names, place names, and
   anything a user typed.
7. Use CSS logical properties, such as `margin-inline-start`, and mirror
   directional icons when `dir` is `rtl`.
8. APIs return error codes, and the UI turns each one into a catalog message.

## What's checked

| Check     | What it covers                                                                                                                                                                                                                                                   | Where it runs                                                           |
| --------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------- |
| Lint      | oxlint's `react/jsx-no-literals`: text written in JSX, and string literals in `alt`, `aria-*`, `label`, `placeholder` and `title`, in every TSX file under `packages/`. Tests, stories and `e2e/` are exempt.                                                     | `npm run lint`, the pre-commit hook, and the Deploy PR Preview workflow |
| Types     | `t()` and `<Trans i18nKey>` only take keys in the English catalog                                                                                                                                                                                                | `npm run typecheck`, in the Deploy PR Preview workflow                  |
| Catalogs  | Every literal key that the app, `@overworld/ui` and `@overworld/maps` use is in English, and every other language has English's keys, plural forms and variables                                                                                                 | `npm test` (`src/i18n/catalogs.test.ts`), in the Deploy PR Preview workflow |
| Pages     | Every route, in `en-XA` and `en-Arab`: `<html lang>` and `dir`, and, for converted routes, that the title, visible text and user-facing attributes are pseudo-localized and the page doesn't scroll sideways                                                     | `npm run test:pseudo-locale`, in the Internationalization workflow      |
| Build     | The production build doesn't contain the pseudo-locales                                                                                                                                                                                                          | The Internationalization workflow                                       |

The routes are listed once, in `e2e/routes.ts`, for the accessibility and
pseudo-locale page checks. **Add new routes there.**

### Pseudo-locales

Development, test and `--mode e2e` builds load two pseudo-locales generated
from the English catalog. Production builds leave them out.

- `en-XA`: every letter accented, about 40% longer, in brackets, such as
  `[Ƥŀȧƞ ȧ ŧřīƥ]`. It shows text that isn't from the catalog and layouts that
  break with longer text.
- `en-Arab`: accented and right to left. It shows layouts that don't mirror.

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
`node_modules/.cache/pseudo-locale`, serves it on `127.0.0.1:4318` (set
`PSEUDO_LOCALE_PORT` to change it), and stubs the network as the accessibility
check does.

## Exceptions

Every exception is as narrow as possible, says why in a comment, and links an
open issue labeled `i18n`, unless the text is never translated. Prefer
`translate="no"` over the page check's `allow` list. Don't edit the copied
files (`.oxlintrc.i18n.json`, `pseudo-locale.ts`, `catalog-check.ts`,
`pseudo-locale-page.ts`), don't turn rules off to make CI pass, and keep the
copies in `.oxfmtrc.json`'s `ignorePatterns`. The pre-commit hook leaves files
that match those patterns out of its format check.

Current exceptions:

- Temporary `react/jsx-no-literals` overrides in `.oxlintrc.json`, one for each
  area that isn't converted yet, each linking its issue. Each area's pull
  request removes its override.
- The `NOT_CONVERTED` list in `e2e/pseudo-locale.e2e.ts`, which skips the full
  page check for routes whose areas aren't converted yet, linking their issues.
- `src/test/**`: test fixtures render literal English, as tests do.

## Conversion status

| Area                                                          | Routes                                                                                   | Issue                                                     |
| ------------------------------------------------------------- | ---------------------------------------------------------------------------------------- | --------------------------------------------------------- |
| App shell: navigation, footer, dialogs, buttons, page title   | All                                                                                      | Done                                                      |
| Shared UI and maps, time and distance formatting              | All (the header uses the shared search and time display)                                 | [#1059](https://github.com/wintermuted/overworld/issues/1059) |
| Home and search                                               | `./`, `homepage-backup`                                                                  | [#1060](https://github.com/wintermuted/overworld/issues/1060) |
| Stops                                                         | `stops`, `stop/:id`                                                                      | [#1061](https://github.com/wintermuted/overworld/issues/1061) |
| Lines                                                         | `lines`, `lines/all`, `lines/max`, `lines/streetcar`, `lines/bus`, `lines/wes`, `lines/:id` | [#1062](https://github.com/wintermuted/overworld/issues/1062) |
| Trip planner                                                  | `planner`                                                                                | [#1063](https://github.com/wintermuted/overworld/issues/1063) |
| Bookmarks                                                     | `bookmarks`                                                                              | [#1064](https://github.com/wintermuted/overworld/issues/1064) |
| Nearby places                                                 | `nearby`, `nearby/places`, `nearby/places/:placeId`                                      | [#1065](https://github.com/wintermuted/overworld/issues/1065) |
| Nearby stops and routes                                       | `nearby/stops`, `nearby/routes`, `nearby/simple-routes` and their detail routes          | [#1066](https://github.com/wintermuted/overworld/issues/1066) |
| Nearby directions                                             | `nearby/planner`, `nearby/directions`, `nearby/directions/arrivals`, `nearby/directions/trip` | [#1067](https://github.com/wintermuted/overworld/issues/1067) |
| API error codes                                               | None                                                                                     | [#1068](https://github.com/wintermuted/overworld/issues/1068) |
| Logical CSS and mirrored icons                                | None                                                                                     | [#1069](https://github.com/wintermuted/overworld/issues/1069) |

## What isn't covered

- **Text outside JSX.** Lint doesn't see text in constants rendered as
  `{label}`, literals inside larger expressions such as
  `{done ? "Done" : "To do"}`, thrown error messages or other props. The page
  check finds the ones it can reach.
- **Keys built at runtime**, such as `` t(`status.${code}`) ``, aren't checked
  by the catalog check or the types.
- **States the page check doesn't reach:** open menus and dialogs, search
  results, selected map features and trip-planner results.
- **The map canvas.** Labels drawn by Mapbox aren't checked.
- **Real languages.** The pseudo-locales don't show real lengths, fonts, line
  breaking or plural rules.
- **Transit and map data**, such as stop, route and agency names and alerts,
  and anything users type, aren't translated.
- **wintermuted-ui's built-in English.** `@wintermuted/ui-react` 1.2.0's
  `Dialog` close button always says "Close" with the label "Close dialog".
  Label and locale props are planned in wintermuted-ui.

Before a public release, work through the manual checklist in the standard on
the pages the release changes, in both pseudo-locales.
