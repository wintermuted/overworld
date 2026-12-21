# Accessibility

Overworld follows the wintermuted accessibility standard: **WCAG 2.2 Level AA**,
described in `accessibility/STANDARD.md` in
[wintermuted/corpo](https://github.com/wintermuted/corpo). Three automated
checks run in pull-request CI. Each one fails the build on a new problem.

## What's checked

| Check       | What it covers                                                                                                                                                                                            | Where it runs                                                           |
| ----------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------- |
| Static lint | The 27 jsx-a11y rules in the shared `.oxlintrc.a11y.json`, on every TypeScript and TSX file under `packages/`                                                                                             | `npm run lint`, the pre-commit hook, and the Deploy PR Preview workflow |
| Storybook   | Every story in `packages/presentation/storybook` renders in Chromium, runs its play function, and is checked with axe against WCAG 2.2 AA (`parameters.a11y.test: "error"`)                               | `npm run test:storybook`, in the Storybook workflow                     |
| Pages       | Every Go By Transit route, checked with `@axe-core/playwright` against the `wcag2a`, `wcag2aa`, `wcag21a`, `wcag21aa` and `wcag22aa` tags, in light and dark desktop themes and on a phone-sized viewport | `npm run test:a11y`, in the Accessibility workflow                      |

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

There are no rule or element exclusions. The map canvases are checked like the
rest of the page.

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
  focus, open menus and error messages.

The page checks also don't cover:

- states that need interaction: open menus and dialogs, search results,
  selected map features, or trip-planner results,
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
- **Map content.** The map is a canvas. Stops, vehicles and routes drawn on it
  are also listed in the Nearby panels, which is the keyboard and screen-reader
  alternative. Mapbox's own controls come from a third party and are only
  checked as far as axe reaches them.
