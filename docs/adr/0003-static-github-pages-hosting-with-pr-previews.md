# 0003: Host the app as a static GitHub Pages site with a preview per pull request

- Status: Superseded
- Status note: Since [#1125](https://github.com/wintermuted/overworld/issues/1125), CI builds and deploys production: [`ci.yml`](../../.github/workflows/ci.yml)'s `pages-build`, `site` and `deploy` jobs replace `deploy-pages.yml`, which the sections below still name, so the deploy follows the page axe checks and publishes the WCAG checks badge with the build it scanned. They publish to the `gh-pages` root with `scripts/publish-gh-pages.mjs`, as the previews do. Pull requests still build the production site without deploying it, and a manual deploy is now a re-run of the latest CI run on `master`. Since [#1242](https://github.com/wintermuted/overworld/issues/1242), the build names no host, so the sections below that tie `PUBLIC_URL` and `og:url` to the repository name no longer describe it. `SITE_URL`, which CI reads from the Pages settings, supplies `og:url` and the link-preview image's URL, and the base path is its path, or `PUBLIC_URL` for a preview. `404.html` keeps the base path's segments, plus one for a `pr-<number>` preview ([development](../development.md#building-for-any-host)). Since [#1246](https://github.com/wintermuted/overworld/issues/1246)'s deploy pull request, this decision no longer describes production: following corpo's [ADR 0007](https://github.com/wintermuted/corpo/blob/main/docs/adr/0007-host-each-app-on-cloudflare-workers.md), CI's `cloudflare` job deploys the site to a Cloudflare Worker at `https://go-by-transit.jnyeholt.io/`, and pull requests get Cloudflare Worker previews instead of `pr-<number>/` on `gh-pages`, so `deploy-pr-preview.yml` is gone. The `deploy` job publishes to GitHub Pages only from a manual CI run with `pages`, for the release that tells readers the app has moved, and `cleanup-pr-preview.yml` stays until then. The old address keeps its last Pages deploy meanwhile. [0006](0006-host-go-by-transit-on-a-cloudflare-worker.md) supersedes this ADR: it adopts corpo's [ADR 0008](https://github.com/wintermuted/corpo/blob/main/docs/adr/0008-host-each-app-on-cloudflare-workers-with-one-shared-deploy-token.md), which superseded ADR 0007, with [ADR 0009](https://github.com/wintermuted/corpo/blob/main/docs/adr/0009-serve-go-by-transit-at-go-by-transit-jnyeholt-io.md)'s address, and keeps the site static and riders' data in the browser ([development](../development.md#cloudflare-workers-configuration)). The `deploy` job then published the old address's last release on December 29, 2026 (CI run [52614680857](https://github.com/wintermuted/overworld/actions/runs/52614680857)), with a moved notice ([#1257](https://github.com/wintermuted/overworld/pull/1257)) that names March 29, 2027 as its last day, and [#1246](https://github.com/wintermuted/overworld/issues/1246) removed it with `cleanup-pr-preview.yml`, `scripts/publish-gh-pages.mjs`, `public/404.html` and `index.html`'s restore script, which the sections below still name. Nothing publishes to Pages now.
- Date: 2026-12-29
- Supersedes: None
- Superseded by: [0006](0006-host-go-by-transit-on-a-cloudflare-worker.md)

## Context

Backfilled from the workflows, configuration and history. [#911](https://github.com/wintermuted/overworld/pull/911) (merged 2025-11-11, when the repository was named `trimet-arrivals`) added the three Pages workflows. Its description says the setup is "based on the game-of-life project setup" and records no other reason for choosing GitHub Pages.

Go By Transit is a browser-only application. [Architecture](../architecture.md#go-by-transit-at-runtime) says that Pages serves the Vite build as a static site, that the React app runs in the browser and calls external services directly, and that there is no application server. The app reads and writes browser storage for bookmarks, journeys and saved places. Its TriMet app ID is committed in `packages/applications/go-by-transit/src/api/trimet/constants.ts`, and the walking estimates use a public Mapbox access token ([trip planning](../trip-planning.md)).

The hosting in force is:

- The Pages source is the root of the `gh-pages` branch, built from the branch rather than by a Pages workflow. This was read from the repository's Pages settings when the ADR was recorded.
- [`deploy-pages.yml`](../../.github/workflows/deploy-pages.yml) runs on pushes to `main` or `master`, or manually with `publish` set. It lints, tests, typechecks and builds with `PUBLIC_URL` set to the repository name, checks the production artifact, adds the coverage report and the Storybook build, and publishes `./build` with `peaceiris/actions-gh-pages@v3` and `keep_files: true`. A `pages` concurrency group serializes its runs.
- [`deploy-pr-preview.yml`](../../.github/workflows/deploy-pr-preview.yml) builds every pull request with `PUBLIC_URL` set to `/<repository>/pr-<number>` and publishes it to the `pr-<number>/` directory of the same branch. It comments the preview, Storybook and coverage links on the pull request.
- [`cleanup-pr-preview.yml`](../../.github/workflows/cleanup-pr-preview.yml) removes that directory when the pull request closes.
- [`vite.config.mts`](../../vite.config.mts) turns `PUBLIC_URL` into the Vite `base`, and the router uses it as its `basename`. Because Pages answers unknown paths with a 404, [`public/404.html`](../../public/404.html) redirects deep links to the root with the route in the query string, and [`index.html`](../../index.html) restores the route before the app starts. The redirect keeps one path segment for production and two for a preview ([#932](https://github.com/wintermuted/overworld/pull/932)).
- Storybook is published under `/storybook/` in production and in each preview ([#1016](https://github.com/wintermuted/overworld/pull/1016), [#1017](https://github.com/wintermuted/overworld/pull/1017)).

[#926](https://github.com/wintermuted/overworld/pull/926) and [#929](https://github.com/wintermuted/overworld/pull/929) (both merged 2025-11-16) record how the shared branch behaves. Wiping it on each production deploy (`force_orphan`) deleted every preview, and `keep_files: true` fixed that. [#980](https://github.com/wintermuted/overworld/pull/980) moved the build to Vite and kept the production and preview base paths.

## Decision

We will serve Go By Transit as a static site from the `gh-pages` branch of this repository through GitHub Pages, and we will not run an application server of our own.

- Production is published from `master`. The site and its Storybook are built with the repository's base path.
- Every pull request gets a preview of the same site and Storybook at `/pr-<number>/` on the same branch, built with its own base path and removed when the pull request closes.
- The application runs in the browser. It calls third-party services directly and keeps its state in browser storage.
- Build-time configuration comes from Vite environment variables such as `PUBLIC_URL`, not from a server.

## Alternatives considered

Not recorded. [#911](https://github.com/wintermuted/overworld/pull/911) follows the setup of another project and does not compare hosts. Reconstructed from the architecture guide: any option with a server would add something to operate and deploy, and the app currently needs no server-side behavior.

## Consequences

- There is no server to operate, and reviewers get a working copy of every change, with its Storybook, from the pull request.
- Everything shipped in the bundle is public. The TriMet app ID and the Mapbox token are visible to every visitor, so any limit on them rests with the providers, for example the URL restrictions described in [trip planning](../trip-planning.md). Server-side secrets, authentication, redirects and response headers are not available. Needing any of them means a new hosting decision that supersedes this one.
- Pages gives no rewrites, so deep links depend on the 404 redirect. The base path is tied to the repository name, and `og:url` in [`index.html`](../../index.html) is fixed to `https://wintermuted.github.io/overworld/` ([development](../development.md#overworld-icon)). Renaming the repository changes every URL.
- Production, previews and cleanup all push to one branch. With `keep_files: true`, a deploy does not remove files that a later build no longer produces. The `pages` concurrency group covers only the production workflow, so concurrent preview deploys can fail to push. [#1084](https://github.com/wintermuted/overworld/issues/1084) tracks that and is open.
- Previews are served from the public production site, so a preview must not contain private data.

## Evidence and references

- [`deploy-pages.yml`](../../.github/workflows/deploy-pages.yml), [`deploy-pr-preview.yml`](../../.github/workflows/deploy-pr-preview.yml), [`cleanup-pr-preview.yml`](../../.github/workflows/cleanup-pr-preview.yml), [`vite.config.mts`](../../vite.config.mts), [`public/404.html`](../../public/404.html) and [`index.html`](../../index.html).
- [Architecture](../architecture.md#go-by-transit-at-runtime), [development](../development.md#focused-ui-tests-and-ci) and [trip planning](../trip-planning.md).
- Pull requests [#911](https://github.com/wintermuted/overworld/pull/911) (merged 2025-11-11), [#926](https://github.com/wintermuted/overworld/pull/926), [#929](https://github.com/wintermuted/overworld/pull/929) and [#932](https://github.com/wintermuted/overworld/pull/932) (all 2025-11-16), [#980](https://github.com/wintermuted/overworld/pull/980) (2026-11-20), and [#1016](https://github.com/wintermuted/overworld/pull/1016) and [#1017](https://github.com/wintermuted/overworld/pull/1017) (both 2026-11-26). Dates are UTC merge dates.
