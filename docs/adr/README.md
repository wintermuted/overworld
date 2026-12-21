# Architecture decision records

[Documentation](../README.md) / [Project home](../../README.md)

This repository records significant architecture decisions as ADRs, following the [wintermuted ADR standard](https://github.com/wintermuted/corpo/blob/main/adr/STANDARD.md). The standard defines when to write an ADR, how to name and format one, the statuses, and how to supersede a decision. To write one, copy the [corpo ADR template](https://github.com/wintermuted/corpo/blob/main/adr/template.md) to `docs/adr/NNNN-kebab-case-title.md` with the next unused number, and add it to the index below. This repository has no local template.

ADRs explain why a decision was made. For how the system works today, read [architecture](../architecture.md) and [development](../development.md).

ADRs [0002](0002-npm-and-nx-workspaces-with-one-way-package-boundaries.md) and [0003](0003-static-github-pages-hosting-with-pr-previews.md) are backfilled. They record decisions already in force, dated when they were recorded, with the implementation history cited and any reasoning that is not recorded in the repository labeled as reconstructed.

## Index

| ADR                                                                   | Title                                                                      | Status   | Status note                                                                            |
| --------------------------------------------------------------------- | -------------------------------------------------------------------------- | -------- | -------------------------------------------------------------------------------------- |
| [0001](0001-record-architecture-decisions.md)                         | Record architecture decisions                                              | Accepted |                                                                                        |
| [0002](0002-npm-and-nx-workspaces-with-one-way-package-boundaries.md) | Use npm and Nx workspaces with one-way package boundaries                  | Accepted | One application tenant exists, and the root build and deployment wiring serve only it. |
| [0003](0003-static-github-pages-hosting-with-pr-previews.md)          | Host the app as a static GitHub Pages site with a preview per pull request | Accepted |                                                                                        |
