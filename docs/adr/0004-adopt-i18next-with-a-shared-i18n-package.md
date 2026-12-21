# 0004: Adopt i18next with a shared @overworld/i18n package

- Status: Accepted
- Date: 2026-12-21
- Supersedes: None
- Superseded by: None

## Context

Recorded after the implementation merged. Until 2026-12-21, Go By Transit had no internationalization library. Its text was written in JSX, `<html lang="en">` was static, `TimeDisplay` formatted with `Intl.DateTimeFormat("en-US")`, and English error messages from the packages, such as "Could not reach Mapbox walking routing", reached the UI ([#1058](https://github.com/wintermuted/overworld/issues/1058)).

wintermuted's [internationalization standard](https://github.com/wintermuted/corpo/blob/main/i18n/STANDARD.md) ([wintermuted/corpo#266](https://github.com/wintermuted/corpo/issues/266) and [wintermuted/corpo#268](https://github.com/wintermuted/corpo/pull/268)) settles the choices every wintermuted web app shares. It's kept in a private repository. In short, it requires:

- i18next with react-i18next and i18next-browser-languagedetector, keys typed through `CustomTypeOptions`, plural keys and interpolation;
- detecting `?lng=`, then the reader's saved pick, then the browser's languages, with `caches: []`, and setting `<html lang>` and `dir` from i18next's `resolvedLanguage`;
- formatting with `Intl` in the active language, CSS logical properties and mirrored directional icons, and APIs that return error codes rather than English messages;
- the `en-XA` and `en-Arab` pseudo-locales outside production, and its lint configuration, catalog check, pseudo-locale generator and Playwright page helper, copied unchanged.

This ADR doesn't restate those choices. It records how this repository applies them. The standard leaves that open for a workspace like this one, where user-facing text lives in the application and in two libraries: `@overworld/ui` renders React components, and `@overworld/maps` builds map markers, popups and tooltips outside React. Under [ADR 0002](0002-npm-and-nx-workspaces-with-one-way-package-boundaries.md), libraries can't import application code.

The setup and the conversion landed in pull requests [#1070](https://github.com/wintermuted/overworld/pull/1070) to [#1082](https://github.com/wintermuted/overworld/pull/1082), one per area, under [#1058](https://github.com/wintermuted/overworld/issues/1058). They describe what each piece does. Why the setup lives in its own workspace package, and why each library owns a namespace, is not recorded. Reconstructed from [wintermuted/game-of-life#214](https://github.com/wintermuted/game-of-life/pull/214): game-of-life, another Nx workspace, adopted the standard the same day with the same layout. It keeps its setup in a shared `packages/i18n` with the same modules (`setupI18n`, the document's language and title, formatters, the language choice and the pseudo-locale copy), and starts i18next in each application's `src/i18n/config.ts`.

## Decision

We will make Go By Transit and the shared libraries ready to translate with i18next, as corpo's internationalization standard requires, and organize it in this repository as follows:

- **`@overworld/i18n`** (`packages/util/i18n`) owns the i18next setup and the formatting that isn't text. It exports `setupI18n`, `chooseLanguage`, `syncDocumentLanguage`, `syncDocumentTitle`, `useFormatters`, `createFormatters`, `formatDistance`, the time zone helpers that [ADR 0005](0005-show-transit-times-in-the-agency-time-zone.md) uses, `Translation<T>` and `addPseudoLocales`. It holds no catalog text. `setupI18n` starts the global i18next instance unless it's given another one.
- **Each application owns its instance and its catalog.** Go By Transit's `src/i18n/config.ts` builds its resources, adds the pseudo-locales unless the Vite mode is `production`, and keeps the document's language, direction and title in step. Its English catalog is the default `translation` namespace in `src/i18n/locales/en.ts`, and `src/i18n/i18next.d.ts` types the keys. Storybook starts its own instance in `.storybook/i18n.ts`.
- **A library that shows text owns it as a namespace.** It exports its English catalog from an `i18n` subpath: `@overworld/ui/i18n` (namespace `ui`) and `@overworld/maps/i18n` (namespace `maps`). Applications add these catalogs to their resources. `@overworld/ui` reads its catalog with `useTranslation("ui")`. `@overworld/maps` reads the global instance when it builds map elements. Libraries never start an i18next instance.
- **Libraries declare i18next as a peer dependency**, and `@overworld/ui` and `@overworld/i18n` declare react-i18next too. Applications, including Storybook, declare both as dependencies, so every package uses the application's instance. `@overworld/i18n` depends on the language detector itself.
- **Packages without a UI return error codes.** A package whose errors reach the UI exports a union of string codes. The application maps each code to catalog text in `src/i18n/errorText.ts`, and `@overworld/ui` does the same for the codes it shows.
- **Views get text and formatting from three hooks:** messages from `useTranslation()`, numbers, dates, units and lists from `useFormatters()`, and transit times from `useTimeDisplay()` in `@overworld/ui`.
- **Transit, map and user data isn't translated.** Stop, route and agency names, alerts, place names and anything a user typed are marked `translate="no"`.
- **The files copied from corpo stay unchanged.** `.oxlintrc.i18n.json` is at the root, extended last by `.oxlintrc.json`. The pseudo-locale generator is `packages/util/i18n/src/pseudo-locale.ts`. The catalog check and the Playwright helper are in `tools/i18n/`, which is type-checked with its own Node `tsconfig.json`. All of them are in `.oxfmtrc.json`'s `ignorePatterns`.
- **CI checks it.** Lint flags text written in JSX, and the type check rejects keys that aren't in the English catalog. The catalog check, `src/i18n/catalogs.test.ts`, runs with the unit tests over the application, `@overworld/ui` and `@overworld/maps`. The Internationalization workflow runs the pseudo-locale page check, `npm run test:pseudo-locale` (the application's Nx `pseudo-locale` target), and fails if the production build contains a pseudo-locale.

## Alternatives considered

Not recorded. The pull requests don't discuss other layouts.

- Reconstructed: setting up i18next only in the application. `@overworld/ui` and `@overworld/maps` show text and format values too, and under ADR 0002 they can't import from the application, so they would have kept English text or needed their own setup.
- Reconstructed: keeping every library's text in the application's catalog. The libraries would depend on keys the application defines, which reverses ADR 0002's one-way boundaries, and Storybook would need the application's catalog to show a component.
- Reconstructed: a separate i18next instance in each library. The libraries could show a different language from the application, and the document's language and direction would be set in more than one place. The peer dependencies avoid that.

## Consequences

- Shipping a language means adding a catalog for each namespace, `translation`, `ui` and `maps`, to the application's resources. The typed keys and the catalog check report a key that's missing from English, and a language that lacks English's keys, plural forms or variables.
- A new application reuses `@overworld/i18n` and adds the `ui` and `maps` catalogs for the libraries it renders.
- CI fails on text written in JSX, on a key that isn't in the English catalog, and on a page that shows unlocalized text or doesn't mirror in a pseudo-locale.
- A new library that shows text needs a namespace, an `i18n` export, an entry in each application's resources, a place in the catalog check's file list, and Storybook's setup if Storybook shows it. A library that runs outside React, as `@overworld/maps` does, depends on the global instance being started first.
- The copied files are replaced with a newer copy from corpo, never edited. Exceptions to their rules need a reason and a link to an issue labeled `i18n`.
- Some gaps remain. Lint doesn't see text outside JSX, keys built at runtime aren't checked, and `@wintermuted/ui-react` 1.2.0's `Dialog` close text is English ([wintermuted/wintermuted-ui#166](https://github.com/wintermuted/wintermuted-ui/issues/166)). [Internationalization](../internationalization.md#what-isnt-covered) lists them all.
- Only English ships, and there's no language picker yet. `chooseLanguage` is there for one.
- [Internationalization](../internationalization.md) remains the guide to how this works today. This ADR records only the decisions and the reasons behind them.

## Evidence and references

- [Internationalization](../internationalization.md), the [`@overworld/i18n` README](../../packages/util/i18n/README.md) and [architecture](../architecture.md#workspace-packages).
- [`config.ts`](../../packages/applications/go-by-transit/src/i18n/config.ts), [`i18next.d.ts`](../../packages/applications/go-by-transit/src/i18n/i18next.d.ts), [`errorText.ts`](../../packages/applications/go-by-transit/src/i18n/errorText.ts) and [`catalogs.test.ts`](../../packages/applications/go-by-transit/src/i18n/catalogs.test.ts) in the application.
- [`.oxlintrc.json`](../../.oxlintrc.json), [`.oxlintrc.i18n.json`](../../.oxlintrc.i18n.json), [`tools/i18n/`](../../tools/i18n/), [`pseudo-locale.e2e.ts`](../../packages/applications/go-by-transit/e2e/pseudo-locale.e2e.ts) and [`internationalization.yml`](../../.github/workflows/internationalization.yml).
- Issue [#1058](https://github.com/wintermuted/overworld/issues/1058) and its area issues, [#1059](https://github.com/wintermuted/overworld/issues/1059) to [#1069](https://github.com/wintermuted/overworld/issues/1069).
- Pull requests [#1070](https://github.com/wintermuted/overworld/pull/1070), [#1071](https://github.com/wintermuted/overworld/pull/1071) and [#1073](https://github.com/wintermuted/overworld/pull/1073) to [#1082](https://github.com/wintermuted/overworld/pull/1082), all merged 2026-12-21 UTC. They reached `master` through #1070 and #1074; the others were merged into the branch of the pull request below them.
