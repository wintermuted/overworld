# 0002: Use npm and Nx workspaces with one-way package boundaries

- Status: Accepted
- Date: 2026-12-21
- Supersedes: None
- Superseded by: None
- Status note: Accepted; one application tenant exists, and the root build and deployment wiring serve only it.

## Context

Backfilled from the repository's code, documentation and history. This repository began as a single Create React App application, then named `trimet-arrivals` ([#911](https://github.com/wintermuted/overworld/pull/911) still describes a `react-scripts` build and yarn). Between 2026-11-20 and 2026-11-26 it became the Overworld monorepo:

- [#980](https://github.com/wintermuted/overworld/pull/980) adopted Nx and Vite.
- [#984](https://github.com/wintermuted/overworld/pull/984), [#988](https://github.com/wintermuted/overworld/pull/988) and [#992](https://github.com/wintermuted/overworld/pull/992) extracted the places, bookmarks, journeys, TriMet client, geolocation, maps, routing and shared UI code into private workspace packages, grouped them by capability, and moved each runtime dependency into the package that imports it.
- [#999](https://github.com/wintermuted/overworld/pull/999) renamed the packages from `@trimet-arrivals/*` to `@overworld/*` and the application to `go-by-transit`.
- [#1013](https://github.com/wintermuted/overworld/pull/1013) and [#1015](https://github.com/wintermuted/overworld/pull/1015) staged context-free UI components and added a Storybook catalog.

The structure in force is:

- `package.json` declares `"workspaces": ["packages/*/*"]`, and `nx.json` sets `appsDir` to `packages/applications` and `libsDir` to `packages`.
- Workspaces live in five domain folders: `packages/applications` (`go-by-transit`), `packages/api` (`trimet-client`, `geolocation`, `places`), `packages/util` (`bookmarks`, `journeys`, `routing`), `packages/geography` (`maps`) and `packages/presentation` (`ui`, `storybook`). Every workspace is `private`.
- Each library's `package.json` declares `domain:*` and `type:library` Nx tags and its own runtime dependencies. Host-provided libraries such as `react` and `mapbox-gl` are peer dependencies. The root `package.json` keeps shared build, test and release tooling in `devDependencies`.
- `@overworld/ui` is the shared presentation package. It does not import a router, and the application supplies its links and the data it displays. `@overworld/storybook` is a separate workspace that documents `@overworld/ui` through its public entry points.
- [Architecture](../architecture.md#app-and-library-boundaries) and the [root README](../../README.md#reusable-libraries) state the rules this ADR records.

What the pull requests record as their reasons is narrow. [#984](https://github.com/wintermuted/overworld/pull/984) says to keep the Vite app, Pages paths and deployment checks in place and to add independent Nx test targets with verified affected selection. [#992](https://github.com/wintermuted/overworld/pull/992) says to keep Redux, navigation, configured providers, tokens and application policy app-owned. Why Nx was chosen over other tools, and why the extraction was done at all, is not recorded in the repository.

## Decision

We will keep Overworld as one npm workspace monorepo orchestrated by Nx, with every workspace a private `@overworld/*` package at `packages/<domain>/<name>`.

- Applications live in `packages/applications/<name>`. They own their screens, navigation, state orchestration and service configuration (the TriMet URL and app ID, and the Mapbox token), and they consume libraries only through public package entry points, not through `src/` paths.
- Libraries do not import application code. Domain folders are organizational only: they are not packages and add no dependency rules. A library that is specific to a domain, such as `trimet-client`, stays specific to it.
- Each runtime dependency is declared in the workspace that imports it. The root holds shared tooling only, plus the Nx dependency on the application.
- Shared presentation lives in `@overworld/ui`, and its interactive catalog lives in `@overworld/storybook`. The catalog uses the public `@overworld/ui` entry points and is not a dependency of the application.
- Packages are not published. Their public entry points and subpaths, such as `maps/planner` and `trimet-client/react`, are contracts within the repository.

## Alternatives considered

Reconstructed, because the pull requests do not record the options weighed. The only alternative the history shows is the previous single-package application layout, which #984, #988 and #992 replaced. No other monorepo tool, and no publication of the libraries to a registry, is discussed in the repository.

## Consequences

- Library tests and builds run as independent Nx targets, and Nx can select the projects affected by a change ([#984](https://github.com/wintermuted/overworld/pull/984)). A new application can reuse the libraries without copying them.
- The one-way rule is enforced only by convention and review. The repository has no `enforce-module-boundaries` or `no-restricted-imports` rule, and nothing reads the `domain:*` and `type:*` tags. A search of the library workspaces found no reference to `go-by-transit` at the time of recording.
- A change that spans layers touches several manifests and entry points, and a public subpath is hard to rename once the application and other libraries import it.
- Only Go By Transit exists. The root Vite entry, `public/` and the Pages workflows still build and deploy that application only, so adding another needs its own build and deployment wiring ([architecture](../architecture.md#repository-and-application-tenants)).
- [Architecture](../architecture.md) remains the current-state reference for the packages and their dependencies. This ADR records only the rules and the reasons behind them.

## Evidence and references

- [`package.json`](../../package.json), [`nx.json`](../../nx.json) and the workspace `package.json` and `project.json` files.
- [Architecture](../architecture.md), [development](../development.md#workspace-commands) and the [root README](../../README.md#reusable-libraries).
- [`@overworld/ui` README](../../packages/presentation/ui/README.md) and [`@overworld/storybook` README](../../packages/presentation/storybook/README.md).
- Pull requests [#980](https://github.com/wintermuted/overworld/pull/980) (merged 2026-11-20), [#984](https://github.com/wintermuted/overworld/pull/984) (2026-11-21), [#988](https://github.com/wintermuted/overworld/pull/988) (2026-11-21), [#992](https://github.com/wintermuted/overworld/pull/992) (2026-11-22), [#999](https://github.com/wintermuted/overworld/pull/999) (2026-11-22), [#1013](https://github.com/wintermuted/overworld/pull/1013) (2026-11-25) and [#1015](https://github.com/wintermuted/overworld/pull/1015) (2026-11-26). Dates are UTC merge dates.
