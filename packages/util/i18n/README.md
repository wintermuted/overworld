# @overworld/i18n

Shared internationalization setup for the apps and libraries, following the
wintermuted internationalization standard (`i18n/STANDARD.md` in
wintermuted/corpo). See [docs/internationalization.md](../../../docs/internationalization.md).

- `setupI18n({ resources })` starts i18next with react-i18next and the browser
  language detector. It detects `?lng=`, then the language saved by
  `chooseLanguage`, then the browser's languages, and never saves what it
  detects (`caches: []`).
- `chooseLanguage(i18n, language)` is for a language picker: it saves the
  choice under the `language` storage key and switches to it.
- `syncDocumentLanguage(i18n)` keeps `<html lang>` and `dir` in step with
  `i18n.resolvedLanguage`, and `syncDocumentTitle(i18n, key)` keeps the page
  title translated.
- `useFormatters()` and `createFormatters(language)` format numbers, dates,
  relative times and lists with `Intl` in the active language.
- `isolate(value)` puts a value between U+2068 and U+2069, so it keeps its own
  direction in a message shown as plain text, such as a stop's name before its
  ID in a native `<option>` or the page title.
- `Translation<T>` types another language's catalog from the English one.
- `addPseudoLocales(resources)` adds the `en-XA` and `en-Arab` pseudo-locales,
  and `installPseudoFormats()` makes `Intl` and `toLocaleString()` format them
  unlike US English, such as `20.12.2026`, and `1’234.5` in `en-XA` or
  `1 234.5` in `en-Arab`. Call both outside
  production, `installPseudoFormats()` before anything formats a value.
  `src/pseudo-locale.ts` is copied unchanged from corpo; don't edit it.

From the repository root: `npx nx run @overworld/i18n:test:package`.
