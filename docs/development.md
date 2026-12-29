# Development

[Documentation](README.md) / [Project home](../README.md)

This guide covers Overworld's shared development tooling and its current
Go By Transit tenant. Run workspace commands from the repository root.
Root watch/build targets, Vite entry/assets, and deploy workflows currently
serve Go By Transit only; they are not a multi-tenant launcher or deployment system.
See [architecture](architecture.md#repository-and-application-tenants) before
adding another application tenant.

Go By Transit uses TypeScript and React. Vite 8 serves local development and
builds the production site with the compatible `@vitejs/plugin-react` 6 plugin.
Use Sass `@use` rather than deprecated `@import` rules. Refresh stale browser
compatibility data with `npx update-browserslist-db@latest` and commit the lockfile.

## Overworld icon

[`public/overworld-icon.svg`](../public/overworld-icon.svg) is the unmodified
approved mark from [wintermuted/icon-builder#21](https://github.com/wintermuted/icon-builder/pull/21),
pinned to commit `74b2fd6dcd11aec81f88747f89c4fef463c3ceb5`,
path `assets/svg/overworld/overworld-icon.svg`
(Git blob `5b824a76ad7e23ae1654bb7b042cbdb4c13eaf2a`).
It is vendored rather than fetched at runtime or dependent on an icon package release.

The root README and Go By Transit application header display the SVG. The header
keeps its existing tenant name and home link, with the mark as a decorative image.
The current deployment also uses it as its browser favicon,
with `favicon.ico` (16, 32, and 48 px) as a fallback,
`apple-touch-icon.png` (180 px) for Apple home screens, and `icon-192.png` /
`icon-512.png` alongside the SVG in the web manifest. These are shared deployment
assets, not a tenant rename or a branding requirement for future applications.
The icons did not change theme colors or navigation behavior.

Riders see the current deployment as Go By Transit. `index.html` sets the
browser title (`Go By Transit | Explore Portland by bus and MAX`), meta
description, Open Graph and Twitter card tags, and the Apple home-screen title;
`public/manifest.json` uses Go By Transit for install and home-screen names.
`og:url` and the link-preview image's URL name the production site, including on
`pr-<number>` previews. The build takes them from `SITE_URL`; see
[building for any host](#building-for-any-host). Overworld remains the
repository, platform, and URL name.

To refresh the mark, retrieve the approved upstream SVG at a pinned commit and
preserve its bytes. Render it on a transparent square canvas at 180, 192, and
512 px for the PNGs, and at 16, 32, and 48 px for the multi-resolution ICO.
The initial derivatives were rendered with Chromium's SVG engine via Python
Playwright; Pillow packed the ICO from the three rendered sizes. No hand-drawn
or maskable variant is included. Update this provenance when changing the source.

Vite rewrites the HTML icon URLs for the build's base path; manifest
icon paths stay relative so production and `pr-<number>` previews resolve their
own assets. Deployment still requires merging the consumer PR and a successful
CI deploy. Existing browser/home-screen caches may need a refresh or
reinstallation; these icon assets do not add offline support or guarantee an
install prompt.

## Link-preview image

Shared links show `public/link-preview.png`, a 1200×630 PNG served at
`link-preview.png` under the site's address, now
`https://go-by-transit.jnyeholt.io/link-preview.png`. `index.html` names
it in `og:image` and `twitter:image` with an absolute URL that the build makes
from `SITE_URL`, and leaves both tags out without it. It gives its size in
`og:image:width` and `og:image:height`, describes it in `og:image:alt` and
`twitter:image:alt`, and sets `twitter:card` to `summary_large_image`.

The source is
[`packages/applications/go-by-transit/assets/link-preview.svg`](../packages/applications/go-by-transit/assets/link-preview.svg).
It shows the name and preview title from corpo's
[messaging kit](https://github.com/wintermuted/corpo/blob/main/docs/product/messaging.md)
beside the Overworld mark's map, in the mark's colors. The text uses the
Wintermuted UI sans stack (`--wm-font-sans`) and is cream (`#F4F1E8`, 8.2:1)
and park green (`#B8D5A0`, 5.8:1) on the mark's green (`#254E46`), large enough
to read in a 240 px wide thumbnail. Icon Builder only exports square images
([wintermuted/corpo#226](https://github.com/wintermuted/corpo/issues/226)), so
the image is made here.

After editing the SVG, regenerate the PNG and commit both:

```sh
npm run link-preview:render
```

The script renders the SVG at its own `width` and `height` with Playwright's
Chromium at 1× and prints the fonts it used. The text isn't outlined, so the
face follows the fonts installed where it runs, as it does in the app: the
committed image used Segoe UI Bold and Semibold. `page-metadata.test.ts` checks
the tags and that the PNG and SVG are 1200×630, and CI's site build fails
if the built site is missing the file the tags name. Previews point at the
production image, like `og:url`. Link-preview services cache images by URL, so
after changing it, refresh the root URL in
[LinkedIn's Post Inspector](https://www.linkedin.com/post-inspector/).

## Setup and local development

Use Node.js 26, the major line in [`.nvmrc`](../.nvmrc), and npm. `.nvmrc` is
the only Node pin, following the wintermuted
[Node version policy](https://github.com/wintermuted/corpo/blob/main/docs/adr/0002-node-version-policy.md):
every workflow reads it with `actions/setup-node`'s `node-version-file`, and
`engines.node` in `package.json` starts at the same line (`>=26`), and so does
the `@types/node` major. Don't add a Volta pin, a `.node-version` file or a
hard-coded `node-version`. Node version managers such as nvm and fnm read
`.nvmrc`; they are installed separately, not through the deprecated npm `nvm`
package. Each year, move `.nvmrc`, `engines.node` and the `@types/node` major
to the new line together. corpo's
[Node 26 upgrade notes](https://github.com/wintermuted/corpo/blob/main/docs/engineering/build-engineering.md#node-26-upgrade-notes)
cover what repositories hit on the move: install scripts, Web Storage in tests,
`@types/node` and Playwright.

[`.npmrc`](../.npmrc) sets `strict-allow-scripts=true`, so `npm ci` fails with
`ESTRICTALLOWSCRIPTS` when a dependency has an install script that
`allowScripts` in the root `package.json` doesn't approve or deny. The
repository approves the build tools `esbuild`, `nx` and `@parcel/watcher`, and
denies `fsevents`, which only installs on macOS and ships a prebuilt binary.
Approve a build tool by name with
`npm install-scripts approve --no-allow-scripts-pin <name>`, deny a script the
build doesn't need with `npm install-scripts deny <name>`, and list what's left
with `npm install-scripts ls`. `npm install-scripts` only sees installed
packages, so the `fsevents` entry was added by hand: don't run
`npm install-scripts prune` except on macOS, because elsewhere it drops that
entry.

Use npm for workspace dependencies and commit changes to `package-lock.json`.
All package manifests and the lockfile use normal npm dependencies. If your
registry cannot serve the locked Wintermuted UI packages and GitHub Release
dependencies are approved for your environment, bootstrap npm's cache first:

```powershell
npm run install:tarballs
npm ci
```

The opt-in bootstrap requires GitHub release-download access and verifies the
tarballs against the unchanged lockfile. It needs no installed dependencies and
does not switch registries or create an alternate lockfile. Regular npm users
can skip it. See [design-system package distribution](design-system.md#layout-and-theme-tokens)
for the approved-source requirements and upgrade procedure.
Repository agent guidance lives in `.github/copilot-instructions.md`; the
`npm-mirror-install` skill covers diagnosis, approval boundaries, cache reuse,
and verification. CI's site build runs the
bootstrap's focused tests without activating alternate-source downloads.

```powershell
npm ci
npx nx run-many -t watch
```

Open the local URL printed by Vite. The repository's runtime floor in
[`package.json`](../package.json) is Node.js 26, but use the pinned version for
consistent development. Nx wraps the existing npm scripts.

The Commitlint parser pins `argue-cli` to `3.2.0` because the npm mirror used
by the VS Code setup task does not serve `3.2.1`.

## Building for any host

The source names no host, so the same code builds for a domain root, a path
such as `/overworld/` or a pull request preview. Two environment settings,
read by [`scripts/hosting.mjs`](../scripts/hosting.mjs), say where a build is
served:

- **`SITE_URL`** is the address the site is published at, such as
  `https://example.org/` or `https://wintermuted.github.io/overworld/`. It must
  be an `https` URL with no user name, password, query or fragment; the build
  adds the trailing slash. `index.html`'s `og:url`, `og:image` and
  `twitter:image` come from it, because link previews need absolute URLs.
  Without it, as in local and test builds, those three tags are left out. The
  app has no canonical link or sitemap that would also need it.
- **`PUBLIC_URL`** is the path the build is served under, such as
  `/overworld/pr-123`. Without it, the build uses `SITE_URL`'s path, and
  without either, the domain root `/`. It must start with `/`.

A mistyped setting fails the build rather than publishing a wrong address. The
same base path becomes Vite's `base` and the router's `basename`.

GitHub Pages answers a path it doesn't have with the site root's `404.html`,
which sends a deep link to the app with the route in the query string. The
build sets how many path segments it keeps before the route: 0 at a domain
root and 1 under `/overworld/`. It keeps one more when the next segment starts
with `pr-`, because the production site's `404.html` also serves the previews.

CI sets `SITE_URL` to `https://go-by-transit.jnyeholt.io/` for every build, pull
requests included, and sets no `PUBLIC_URL`, so a pull request's preview is the
build production would get, link previews included. Only a manual CI run with
`pages` builds for the old GitHub Pages address, which it reads from the
repository's Pages settings with
`gh api repos/<owner>/<repo>/pages --jq .html_url` rather than building it from
the owner and repository names. Hosting overworld somewhere else changes these
settings, not the code. The public Mapbox token has no URL restrictions, so a
new address needs no change there either.

Run the focused tests, which build the real Vite config at a root and under a
path and check each `404.html` case, without building the app:

```powershell
npm run test:hosting
```

To build for an address locally, set it first:

```powershell
$env:SITE_URL='https://example.org/apps/transit/'; npm run build
```

### The moved notice

Two more settings, also read by `scripts/hosting.mjs`, make a build show a
notice above every page that the app has moved:

- **`MOVED_TO`** is the new address, an `https` URL checked like `SITE_URL`.
- **`MOVED_UNTIL`** is the day, as `YYYY-MM-DD`, that the old address stops
  serving the app. The notice shows it in the reader's language as a UTC date.

Set both or neither. One without the other, or a date that isn't a real day,
fails the build. Without them, as in every build for pull requests and pushes,
the notice is left out. The notice links to the new address and asks readers to
back up their bookmarks, saved places and settings there first, because saved
data belongs to each address. Its link opens Back up and restore in Bookmarks,
at `/bookmarks#backup`, and moves focus there. It doesn't redirect anyone.

Only the old GitHub Pages address shows it. A manual CI run with `pages` sets
`MOVED_TO` to `https://go-by-transit.jnyeholt.io/` and `MOVED_UNTIL` to 90 days
after the run, for its build and for its page axe and pseudo-locale checks, and
publishes that build to Pages ([CI](#focused-ui-tests-and-ci)):

```powershell
gh workflow run ci.yml --repo wintermuted/overworld --ref master -f pages=true
```

The run needs nothing from other runs and no approval. Its `deploy` job waits
only for that run's `checks` and `site` jobs, and the `cloudflare` job, whose
environment needs approval, runs only on pushes. Merge nothing else until it
finishes, because the deploy skips itself once its commit is no longer
`master`'s head.

To see the notice locally:

```powershell
$env:MOVED_TO='https://go-by-transit.jnyeholt.io/'; $env:MOVED_UNTIL='2027-03-29'; npm run build
```

### Cloudflare Workers configuration

Go By Transit is served by a Cloudflare Worker at
`https://go-by-transit.jnyeholt.io/`
([#1246](https://github.com/wintermuted/overworld/issues/1246)), following
corpo's [hosting template](https://github.com/wintermuted/corpo/tree/main/hosting).
The Worker and the repository keep the name `overworld`. GitHub Pages keeps
serving the last build it deployed before the move. The Worker's configuration
is in the repository:

- [`wrangler.jsonc`](../wrangler.jsonc) names the Worker `overworld` and serves
  `build/` as static assets, with no Worker script. `build/` has to hold the
  whole site as CI's `site` job assembles it: `npm run build` makes only the
  app and its `data/`, and CI adds `coverage/`, `storybook/`, `badges/` and
  `app-size/`. Unknown paths get `index.html` with a 200
  (`single-page-application`), and the app's router shows "Page not found".
- [`public/_headers`](../public/_headers) sets the security headers. It allows
  geolocation for the site itself, so Nearby can find stops, and lets
  wintermuted-ui's Storybook frame `storybook/` and read its story index.
- [`public/.assetsignore`](../public/.assetsignore) leaves `404.html` out of
  the Worker. GitHub Pages still needs its redirect, but on the Worker it would
  run at `/404`.

The app first went live at `https://overworld.jnyeholt.io/`, which now only
redirects: a Redirect Rule on the `jnyeholt.io` zone answers every request
there with a 301 to the same path and query on `go-by-transit.jnyeholt.io`,
before the Worker runs. Nothing saved at the old subdomain moves with it,
because saved data belongs to each address. `wrangler.jsonc` keeps
`overworld.jnyeholt.io` as a second custom domain only so that its DNS record
stays proxied for the rule. Wrangler replaces the Worker's custom domains with
the configured list on each deploy, so taking it out of the list detaches it
and deletes its DNS record. The Worker can't redirect it without a script:
`_redirects` in static assets doesn't support redirects between domains.

CI's `cloudflare` job deploys the `site` artifact on each push to `master`
([CI](#focused-ui-tests-and-ci)). Pull requests from this repository's
branches get a preview of the same artifact at
`https://pr-<number>-overworld.wintermuted.workers.dev/`:

- [`cloudflare-preview.yml`](../.github/workflows/cloudflare-preview.yml) runs
  after each pull request's CI run. While the pull request is open and still at
  that commit, it publishes the run's `site` artifact and comments the link.
- [`cloudflare-preview-cleanup.yml`](../.github/workflows/cloudflare-preview-cleanup.yml)
  deletes the preview when the pull request closes. GitHub blocks
  `pull_request_target` in public repositories by default, so a repository
  Actions policy allows it for this workflow only.
- A pull request's previews and its cleanup share the concurrency group
  `cloudflare-preview-<number>`, so they run one at a time, in order. Forks and
  Dependabot get no preview.

The deploy and both preview workflows use the Cloudflare token in the
repository's `cloudflare` environment, which only `master` can read. They run
`master`'s copy on `push`, `workflow_run` and `pull_request_target`, check out
only `wrangler.jsonc`, `package-lock.json` and `.nvmrc`, and run only the
Wrangler version the lockfile pins: never `npm ci`, the repository's scripts or
a pull request's code. `tools/cloudflare-workflows.test.mjs` checks these rules.

Wrangler checks the configuration and serves the built site locally without a
Cloudflare account:

```powershell
$env:SITE_URL='https://go-by-transit.jnyeholt.io/'; npm run build
npx wrangler deploy --dry-run
npx wrangler dev
```

## Browser download size

The root README's **initial app (gzip)** badge is generated from each production
build and published at `app-size/badge.svg` with the site. It represents the
current Go By Transit tenant, not all monorepo packages. The badge first becomes
available after this change is deployed; previews publish their own copy.

`scripts/report-app-size.mjs` follows the Vite manifest's `index.html` entry and
its static imports, counting the built HTML, JavaScript and CSS once per file.
It sums each file's gzip-compressed size and uses decimal KB/MB/GB. This is a
reproducible cold-load application-code estimate, not an actual browser transfer
measurement: server compression, HTTP overhead and browser caches can differ.
Lazy chunks, images/fonts, public datasets, API responses, map tiles and
third-party resources (including the external Mapbox stylesheet) are excluded.
Coverage and Storybook are separate downloads and are also excluded.

CI's site build generates the badge after building,
append the result
to the job summary, and publish `app-size/report.json` with per-file compressed
and uncompressed measurements. The README always references production, not a
PR preview. Run the focused reporter tests without building:

```powershell
node --test scripts/report-app-size.test.mjs
```

## Focused UI tests and CI

The **CI** workflow (`.github/workflows/ci.yml`) runs on every pull request, with
no `paths` filter, and on pushes to `master`. Its jobs check the lockfile
registry URLs and run `npm run lint`, `npm run format:check`,
`npm run typecheck`, `npm test` and `npm run build`; run the page axe checks and
write the WCAG checks badge from them; run the pseudo-locale page checks; and
build and test Storybook. Five more jobs build and deploy the site:

- **`pages-build`** tests with coverage and builds the app with `SITE_URL`
  `https://go-by-transit.jnyeholt.io/`, or the old Pages address in a manual run
  with `pages`. It checks the production artifact, including its link-preview
  URLs, the segments `404.html` keeps and the Worker's `_headers` and
  `.assetsignore`, and adds the coverage report and the download size badge.
- **`site`** adds the Storybook build and the WCAG checks badge, and keeps the
  result as the `site` artifact. It runs on pull requests too, and whenever the
  build succeeded, so a site whose page checks failed deploys with a failing
  badge. See [accessibility](accessibility.md#for-contributors). A pull
  request's [Cloudflare preview](#cloudflare-workers-configuration) publishes
  its `site` artifact.
- **`cloudflare`** deploys the `site` artifact to
  `https://go-by-transit.jnyeholt.io/`, on pushes to `master` only and once
  `checks` has passed. Deploys queue in order, and one skips itself when its
  commit is no longer `master`'s head or its run has a later attempt. To deploy
  again, re-run the latest CI run on `master`.
- **`cloudflare-health`** then checks, with no token, that the address serves
  the home page, Storybook's story index and the badges. It tries each address
  up to five times, 10 seconds apart, and a connection error, such as one before
  the custom domain's certificate is ready, counts as a failed try.
- **`deploy`** publishes the `site` artifact to the root of `gh-pages`, only
  from a manual run on `master` with `pages`, for the release that tells
  readers the app has moved ([the moved notice](#the-moved-notice)). Pushes to
  `master` no longer deploy to Pages, so the old address keeps its last Pages
  deploy until then. Each deploy replaces the site, so files an earlier build
  left behind don't stay published, and removes the previews of pull requests
  that aren't open. It then fails if `gh-pages` still has a preview folder, and
  waits up to 10 minutes for the old address to serve this build's
  `index.html`.

The three jobs that start Chromium, the page axe checks, the pseudo-locale page
checks and Storybook, run in the
[Playwright image](https://playwright.dev/docs/docker) for the lockfile's
`@playwright/test` version, such as `mcr.microsoft.com/playwright:v1.66.0-noble`,
following the wintermuted accessibility standard. The image already has
Chromium and its system libraries, so no workflow runs
`npx playwright install --with-deps`, which installs them through apt and has
stalled until the job limit. Each job has a `timeout-minutes`, so a step that
stalls still ends. Change the three image tags in the pull request that updates
Playwright: `scripts/playwright-image.mjs` fails each job before its first
browser starts, and `tools/playwright-image.test.mjs` fails `npm test`, until
they match the lockfile. The image doesn't have the theme's fonts either, and
its fallback font is narrower than the one on a Windows machine or a GitHub
runner, so a test that needs text to overflow its box should first make the
box narrower than the text, as `e2e/truncated-names.e2e.ts` does with
`overflow`.

Its last job,
`CI`, needs every other job and fails unless each one succeeded or was skipped,
following the wintermuted
[green builds standard](https://github.com/wintermuted/corpo/blob/main/docs/adr/0003-keep-pull-requests-and-default-branches-green.md).
`CI` is the one check the default branch's "Green builds" ruleset requires, so
add every new PR job to its `needs`; select only extra jobs, such as previews,
by path. Workflows that run on both push and pull request put the event in
their concurrency group and cancel in progress only for pull requests, so a new
commit cancels its PR's superseded run while runs on `master` finish. The
Cloudflare preview workflows and the Pages preview cleanup aren't part of `CI`.

The product component catalog is a separate npm/Nx workspace. Start it with:

```powershell
npm run storybook
```

Open `http://localhost:6006`. The CI workflow's Storybook job runs
`npm run typecheck:storybook` and `npm run build:storybook`, retains its static
output as an artifact, and runs every story as a Chromium test with
`npm run test:storybook`, failing on WCAG 2.2 AA axe violations. See
[accessibility](accessibility.md) for that and the page-level axe checks. Each
pull request's preview publishes the component library at
`https://pr-<number>-overworld.wintermuted.workers.dev/storybook/` with the
test app, and its cleanup removes both.
Production deployments also publish the catalog, from the Storybook job's
build, at
[go-by-transit.jnyeholt.io/storybook/](https://go-by-transit.jnyeholt.io/storybook/).
Pull request CI runs keep it in the `site` artifact without publishing.
See the [catalog contributor guide](../packages/presentation/storybook/README.md)
for story conventions, provider setup, sample data, and interaction examples.

Run the React component and DOM integration suite for navigation, bookmarks,
dialogs, and theme preferences:

```powershell
npx nx run-many -t test:ui
```

CI's site build runs the app component and unit
tests, place-data tests and shared-package tests before the Vite build; CI's
`checks` job runs the TypeScript checks. To run the app test
targets they use:

```powershell
npx nx run-many -t test:ui,test:unit --outputStyle=stream
```

Vitest 5 runs TypeScript and React tests through the app's Vite configuration,
with JSDOM for DOM tests and Node for the core TriMet client tests. Keep Vitest
and `@vitest/coverage-v8` on matching versions. `npm test` runs once; use
`npx vitest` for interactive watch mode.
Import `vi` and mock types from `vitest`; suite, assertion, and lifecycle globals
are enabled in `vitest.config.mts`. Mock factories return an export object,
including `default` for default exports, and use asynchronous `vi.importActual`
for partial mocks. Constructor mocks must use constructable functions, not
arrows. Modern fake timers use `vi.useFakeTimers()`.
Nx caches the place-data tests locally. UI tests still
run every time, and builds are uncached because each Pages deployment needs its
own base path baked into the `build` output. The original `npm run test:ui`,
`npm run test:places-data`, and `npm run build` commands remain available.
Build/type validation stays in CI.

When removing dead code, trace application entry points, registered routes,
workspace package exports, test/setup files, and script/configuration consumers.
An unreferenced application wrapper can be retired without removing its shared
package's public export. Preserve routed legacy screens, dynamically loaded
assets, import-time side effects, and uncertain or test-only candidates until
their retirement is explicitly established.

Oxlint checks all workspace TypeScript and TSX files using native rules in
`.oxlintrc.json`, migrated from the previous ESLint TypeScript/React configuration.
Oxfmt handles formatting. Existing `any` types, TypeScript
suppression comments, unused declarations, and the automatic JSX runtime remain
supported. Vitest globals are enabled only in test files;
React props use TypeScript rather than runtime PropTypes.

Bookmark consumers use `useBookmarks` and `useBookmarkCommands` beneath the
app-owned `BookmarksProvider`, not Redux selectors or actions. Wrap isolated
bookmark, navigation, homepage, and connected-planner tests in the provider and
seed the existing `@overworld/bookmarks` storage keys before rendering. Keep
shared storage APIs React-free. The focused provider tests exercise persistence,
independent load failures, write failures, partial group cleanup, shortcuts, and
cross-consumer/remount behavior. Wrap legacy saved-stop cards and navigation
refresh status in `ArrivalsProvider`; they no longer need Redux or dispatch
arrival actions. Its focused tests cover per-stop request deduplication,
out-of-order results, stale-response guards, explicit empty/error/retry states,
30-second polling and countdown reset, and unsubscribe/StrictMode cleanup.
Requests still use the configured shared client and a 45-minute horizon.
Legacy arrival tables render from the parent response without a Redux provider
or cached route metadata. Their focused link tests cover route filtering and
response updates as well as existing route/stop/direction navigation.
The Redux store, provider, reducers, middleware, and dependencies have been
removed. Line-list dictionary helpers live alongside the line views.
Line-detail tests need router and bookmark context when applicable, but no
Redux provider.

The native-only configuration enables 78 rules, including
`react/require-render-return` from Oxlint's nursery rules. It intentionally drops
interface naming conventions and `react/no-deprecated`, which have no equivalent
in this non-type-aware configuration. No additional type-aware backend is
enabled.

`.oxlintrc.json` extends `.oxlintrc.jsdoc.json`, so `npm run lint` and the
staged-file hook also require doc comments as described in the
[wintermuted JSDoc standard](https://github.com/wintermuted/corpo/blob/main/jsdoc/STANDARD.md).
Those rules run through Oxlint's JavaScript plugin bridge with
`eslint-plugin-jsdoc` and the local `tools/jsdoc-scope-plugin.mjs`. Run
`node --test tools/*.test.mjs` after upgrading either plugin; PR CI runs it to
catch rules that stop reporting.

`.oxlintrc.json` also extends the shared `.oxlintrc.a11y.json`, which adds 27
jsx-a11y rules; see [accessibility](accessibility.md). It extends
`.oxlintrc.i18n.json` last, which flags hard-coded text in JSX and dates and
numbers formatted without the active locale, through the local
`tools/i18n-plugin.mjs`. `npm run lint` then runs Stylelint with
`.stylelintrc.json`, which flags physical `left` and `right` CSS in `.css` and
`.scss` files; see [internationalization](internationalization.md).

Use `npm run lint` (or the Nx `lint` target) for checks and `npm run lint:fix`
for fixes. CI's `checks` job runs lint, and the
production deploy waits for `checks`. Agent-run local
lint/typecheck/build validation remains CI-owned.

### File length

Workspace TypeScript and TSX files must stay at or below **500 total lines**.
Oxlint's `max-lines` rule counts blank lines but not comment lines, and is
enforced by the existing CI lint target and staged-file hook.

All workspace source and test files meet this limit; there are no per-file
exceptions. Do not raise the limit or add broad exceptions.
Split code by responsibility into focused components, hooks, helpers, or test
suites rather than compressing formatting or removing useful comments.
The rule covers application and library source and tests under `packages/`;
JavaScript maintenance scripts, generated assets, and documentation remain
outside the current workspace lint scope.

Nearby map ownership stays in `NearbyViewComponent`, with routed views in
`NearbyOutletViews`, place discovery state in `useNearbyPlacesDiscovery`, and
place sidebar/layers in `NearbyPlacesDiscovery`. Route grouping/sorting lives
in `nearbyRouteArrivals`, separate from `SimpleRouteGroups` rendering.
Trip planning separates request/selection state (`useTripPlannerState`),
endpoint fields, the search form, and itinerary/journey results.
Related tests are grouped by scenario, with test-only fixtures under
`src/test` rather than production modules. Mock-heavy `.fixture.tsx` helpers
share the production TypeScript configuration's existing test exclusions;
Vitest still loads and exercises them through their importing test suites.

Husky 9 installs hooks through `npm install`/`npm ci` via the `prepare` script.
The pre-commit hook runs Oxfmt checks followed by Oxlint on staged TypeScript/TSX
contents in a temporary snapshot, without changing the index or working files.
The snapshot includes `.oxlintrc.a11y.json` and `.oxlintrc.i18n.json`, which
`.oxlintrc.json` extends, and the local plugins `tools/jsdoc-scope-plugin.mjs`
and `tools/i18n-plugin.mjs` that they load. The hook doesn't run Stylelint;
`npm run lint` and CI do. Staged files that match `.oxfmtrc.json`'s
`ignorePatterns`, such as the files copied unchanged from corpo, are linted but
left out of the format check, because naming a file on the command line
bypasses the formatter's ignore list.
Partially staged files retain their unstaged edits. Formatting or lint failures
block the commit; fix the files and stage the intended changes before retrying.
The commit-msg hook validates the message with Commitlint. lint-staged is no
longer used. Run `npm run test:hooks` for the isolated hook-runner tests, which
use stub format/lint tools rather than invoking local lint.

Use `npm run format:check` to check formatting and `npm run format` to write
fixes. Oxfmt covers the whole repository except the paths in `.oxfmtrc.json`'s
`ignorePatterns`: generated place and route data, lint fixtures, and files kept
identical to their corpo copies. `index.html`'s theme bootstrap script is
marked `<!-- oxfmt-ignore -->`, because a test checks that it matches
`@wintermuted/ui-react`'s `getThemeScript()` byte for byte.
`.oxfmtrc.json` keeps the previous 80-column print width rather than Oxfmt's
100-column default. Oxfmt writes LF line endings, and `.gitattributes` checks
text files out with LF so the check also passes on Windows.

Type checking uses TypeScript 7 with bundler
module resolution, an ES2020 language target, and explicit Node/React ambient
types. The `typecheck` npm/Nx target invokes `tsc --noEmit`. Vite controls
production JavaScript output. Oxlint does not require the old compiler API, so
TypeScript 5 and the `typescript-native` alias are no longer needed. Vitest uses
an ESM configuration and does not need Babel presets or ts-node.
Commitlint 21 uses Jiti for TypeScript configuration and no longer depends on
`cosmiconfig-typescript-loader`; this repository keeps its JavaScript config.

The app uses React 19 and `createRoot`. Write component tests with React Testing
Library: query accessible roles and labels, exercise interactions with
`@testing-library/user-event`, and assert visible behavior with
`@testing-library/jest-dom`. Do not inspect component instances, internal state,
or child component names. `fireEvent` is available for focused DOM events in
existing integration tests; React's removed `Simulate` APIs are not used.
jest-dom 7 requires Node 22 or newer and Testing Library DOM 10, both covered by
the repository's Node 26 target and React Testing Library dependencies. Node
ambient types likewise track Node 26.

All app `*.test.tsx` files run in the `ui` Vitest project, including the migrated
Enzyme coverage, so CI runs them. Non-React app tests run
in the `unit` project through `npm run test:unit`; both app projects run in CI.
Shared package tests keep their existing projects.
The routing package also runs its React hook tests in JSDOM. TriMet's optional
React hooks run in a separate `trimet-client-react-package` JSDOM project, leaving
the main client tests in Node; both run through its `test:package` target.
The maps package tests injected theme lifecycle and current-location layers.
Enzyme, its adapter and matchers, and the unused React test renderer have been
removed. Old files containing only commented-out assertions or empty test bodies
were retired rather than retained as passing coverage.

## Coverage reports and badge

CI's site build runs all Vitest projects once with
V8 coverage, instead of
running separate app and shared-package test commands. Place-data tests and the
coverage-report script tests still run separately through Nx. Typecheck and
build steps remain unchanged.

```powershell
npm run test:coverage -- --maxWorkers=1
npm run coverage:report
```

Reports in ignored `coverage/` include HTML (`index.html`), LCOV, JSON summary,
Cobertura XML, and a generated line-coverage percentage badge (`badge.svg`).
CI retains the report as the `coverage-report` artifact, including when Vitest
fails, and appends all four coverage metrics to the job summary after successful
tests. Coverage measures the app and workspace packages, not place-data scripts.
V8 instrumentation differs from Jest's previous instrumentation, so percentages
can change even when the tests and source coverage scope stay the same.

Production publishes the report at
[coverage/](https://go-by-transit.jnyeholt.io/coverage/) alongside the
app; the README badge links there. The badge represents the latest successful
production deployment, not an individual PR. PR previews publish their own
report at `coverage/` on the preview's address, without overwriting production
coverage.
The production badge becomes available after the first deployment with this
configuration. Pull request CI runs retain artifacts but do not publish.

GitHub's [official coverage setup guide](https://docs.github.com/en/code-security/how-tos/maintain-quality-code/set-up-code-coverage)
requires Code Quality, which GitHub's API reports is unavailable for this
repository. Coverage is therefore captured with official
`actions/upload-artifact`, not `actions/upload-code-coverage`; there are no
native Code Quality PR comparisons or third-party coverage uploads.
The Cobertura report is ready for the official uploader if Code Quality becomes
available later.

To check a production build without publishing it, download the `site` artifact
from any pull request's CI run, or run CI manually from your branch. It holds
the production build, coverage, Storybook and the WCAG checks badge, as the
`cloudflare` job would deploy them. Only pushes to `master` deploy.

Pull requests now get [Cloudflare previews](#cloudflare-workers-configuration),
so nothing publishes new previews to the `gh-pages` branch. Until the old
address becomes a notice ([#1246](https://github.com/wintermuted/overworld/issues/1246)),
the Pages preview cleanup removes the `pr-<number>/` previews of pull requests
that published one before the move, and a manual CI run with `pages` can still
deploy to Pages. Both push to `gh-pages` through `scripts/publish-gh-pages.mjs`.
When another workflow pushed first, the script fetches the new tip, applies its
change again and retries. One concurrency group for all of them wouldn't work:
GitHub keeps one pending run per group and cancels the others. A PR's Pages
preview and its cleanup share a group, `pages-pr-<number>`, so a cleanup waits
for a preview of the same PR that's still running, and the preview can't come
back after it.

A preview replaced its `pr-<number>/` directory and cleanup removes it. The
Pages deploy replaces the rest of the site and keeps the previews. Both the
cleanup and the deploy also remove the preview of any pull request that isn't
in GitHub's list of open pull requests, so a preview whose cleanup didn't run
goes at the next cleanup or deploy. That happens when Dependabot closes its own
pull request, because its cleanup gets a read-only token, and when a pull
request closes with merge conflicts, because GitHub doesn't run `pull_request`
workflows for it. `pull_request_target` would run for those, but GitHub blocks
it in public repositories unless an Actions policy allows it.

The cleanup and the deploy read the whole list, rather than asking about each
preview's pull request, because GitHub answers 404 for some closed Dependabot
pull requests it hides from the workflow's token. An open pull request hidden
from the token would lose its preview the same way; the only hidden ones seen so
far were closed. When the list can't be read to the end, every preview is kept.
The cleanup checks out only the default branch, never the pull request's code.
`npm run test:gh-pages` publishes five previews at once to a local repository
and checks the deploy and the pruning.

GitHub Pages publishes sites up to 1 GB. The site is about 130 MB, and each
preview adds about as much, most of it the place and route data. The script
logs the branch's size after each push and warns in the job when it's over
1 GB, which takes about seven open pull requests with previews.

## Route geometry export

Route geometry is generated from `scripts/tm_routes.json` using `npm run trimet`
and served from `public/data/trimet/geoJSON`. The exporter groups every feature
for a route/direction, joins touching segments, and retains disconnected parts as
MultiLineStrings rather than overwriting earlier segments or inventing connections.
The map loader also accepts the existing line-based GeometryCollection assets.

## GitHub Copilot app

Review and accept `.github/github-app.yml` in the app to enable the repository
scripts. Node.js 26 (see `.nvmrc`) and npm must be available on your PATH.

- **Setup** runs `npm ci` automatically when a new session is created. Wait for
  setup to finish before starting the dev server; it can also be rerun manually.
- **Run** starts the Vite dev server with `npm run watch`. The app detects its
  local URL and opens it in the integrated browser.
- **Run with Nx** starts the same server through Nx. Both run options use the
  repository root; the app source lives in `packages/applications/go-by-transit/src`.

Merge the configuration into the default branch to make it available to new
sessions created from that branch.

## Workspace commands

See [architecture](architecture.md#workspace-packages) for the package index
and each workspace's responsibilities.

npm discovers workspace manifests with `packages/*/*`; Nx uses those same
manifests and the app's `project.json` at its nested root. Workspace projects use
`@overworld/*` names, with `@overworld/go-by-transit` for the app and `overworld`
for root tooling. They retain their targets and carry `domain:<folder>` and `type:application`
or `type:library` tags for graph filtering. These tags describe organization;
they do not impose new dependency restrictions. New libraries belong under a
domain folder within `packages`, and new apps under `packages/applications`.

Each leaf package declares its own direct runtime dependencies and the types
and test helpers it uses. React, Mapbox, `@wintermuted/ui-react` and
`@wintermuted/ui-react-select` remain peer contracts
where shared libraries require a host-provided instance; hook libraries also
declare React as a development dependency for their own tests. The app supplies
the concrete runtime versions and declares the shared workspaces it consumes.
Select consumers also require `react-select`, the `ui-react-select` peer, which
must be declared explicitly rather than relying on an existing installation.
The repository root owns only shared build, test, lint, and release tooling as
development dependencies. npm may hoist installations, but hoisting is not a
substitute for declaring a dependency in its consuming workspace.

Wintermuted 2 separates CSS (`@wintermuted/ui-theme`), React controls and
theme runtime helpers (`@wintermuted/ui-react`), and the searchable select
(`@wintermuted/ui-react-select`). The app declares all three; the shared
presentation library peers on the two React packages. Keep CSS imports on
`ui-theme` and keep `initTheme` before rendering.
Vite/Vitest need no package aliases or ESM transform allowlists for this split.
See [design-system package versions](design-system.md#layout-and-theme-tokens)
for public-registry resolution and lockfile conventions.

```powershell
npx nx run-many -t test:package
npx nx run '@overworld/bookmarks:test:package'
npx nx run '@overworld/journeys:test:package'
npx nx run '@overworld/ui:test:package'
npx nx run '@overworld/routing:test:package'
npx nx run '@overworld/trimet-client:test:package'
npx nx show projects --affected --base=origin/master --head=HEAD
```

Changing a shared package affects that package, the app, and the root project
that runs the app's tasks, not the other shared packages. CI still runs the
full deployment checks.

## Place-data tests

The existing ingestion tests do not query external services:

```powershell
npx nx run-many -t test:places-data
```

See [place-data maintenance](place-data.md) before running refresh commands,
which fetch upstream sources and replace checked-in snapshots.

## Updating README screenshots

Keep the README images in `docs/images/`:

- `places-desktop.png`: Nearby Places at 1440 x 960, using the **Park day**
  discovery preset with a successfully rendered Portland map and loaded results.
- `trip-planner-mobile.png`: the standalone planner at 390 x 844, showing
  successfully loaded itinerary options for public stop endpoints. The current
  capture uses `/planner?from=8333&to=10579` (Library/SW 9th Ave MAX Station to
  Portland International Airport).

Capture the current app, not an illustration or a modified UI. Use an isolated
browser profile with no saved places, bookmarks, recent trips, or personal
location. If geolocation is needed, use an explicitly configured public Portland
location rather than the device's actual location. Do not mask service errors
or use fabricated results. Wait for maps and data to finish loading.

Keep map/data attribution visible. Size images for readable text without
unnecessarily large files, inspect both captures, and update the README's alt
text and captions when changing what they show.

See [design-system conventions](design-system.md) for shared UI and theming.
