# Architecture decision records

[Documentation](../README.md) / [Project home](../../README.md)

This repository records significant architecture decisions as ADRs, following the [wintermuted ADR standard](https://github.com/wintermuted/corpo/blob/main/adr/STANDARD.md). The standard defines when to write an ADR, how to name and format one, the statuses, and how to supersede a decision.

The standard is kept in a private repository. In short: each ADR is a file `docs/adr/NNNN-kebab-case-title.md`, numbered in order and never renumbered. It starts with the title `# NNNN: Title` and the metadata `Status` (`Proposed`, `Accepted`, `Superseded` or `Deprecated`), `Date`, `Supersedes`, `Superseded by` and an optional `Status note`, followed by the sections Context, Decision, Alternatives considered (optional) and Consequences. An accepted ADR isn't rewritten: a new ADR supersedes it.

To write one, copy the [corpo ADR template](https://github.com/wintermuted/corpo/blob/main/adr/template.md) to `docs/adr/NNNN-kebab-case-title.md` with the next unused number, and add it to the index below. This repository has no local template.

ADRs explain why a decision was made. For how the system works today, read [architecture](../architecture.md) and [development](../development.md).

ADRs [0002](0002-npm-and-nx-workspaces-with-one-way-package-boundaries.md), [0003](0003-static-github-pages-hosting-with-pr-previews.md), [0004](0004-adopt-i18next-with-a-shared-i18n-package.md) and [0005](0005-show-transit-times-in-the-agency-time-zone.md) are backfilled. They record decisions already in force, dated when they were recorded, with the implementation history cited and any reasoning that is not recorded in the repository labeled as reconstructed.

## Index

| ADR                                                                   | Title                                                                                 | Status   | Status note                                                                                                                                |
| --------------------------------------------------------------------- | ------------------------------------------------------------------------------------- | -------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| [0001](0001-record-architecture-decisions.md)                         | Record architecture decisions                                                         | Accepted |                                                                                                                                            |
| [0002](0002-npm-and-nx-workspaces-with-one-way-package-boundaries.md) | Use npm and Nx workspaces with one-way package boundaries                             | Accepted | One application tenant exists, and the root build and deployment wiring serve only it.                                                     |
| [0003](0003-static-github-pages-hosting-with-pr-previews.md)          | Host the app as a static GitHub Pages site with a preview per pull request            | Accepted | Since #1125, CI's `pages-build`, `site` and `deploy` jobs build and deploy production in place of `deploy-pages.yml`.                      |
| [0004](0004-adopt-i18next-with-a-shared-i18n-package.md)              | Adopt i18next with a shared @overworld/i18n package                                   | Accepted |                                                                                                                                            |
| [0005](0005-show-transit-times-in-the-agency-time-zone.md)            | Show transit times in the agency time zone, labelled when the device's offset differs | Accepted | Since #1090, the map's vehicle report times follow the time display settings. Since #1129, formatted times aren't marked `translate="no"`. |
