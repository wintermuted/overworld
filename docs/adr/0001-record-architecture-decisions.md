# 0001: Record architecture decisions

- Status: Accepted
- Date: 2026-12-21
- Supersedes: None
- Superseded by: None

## Context

Overworld's guides describe the system as it is today. [Architecture](../architecture.md) covers the workspace packages and their boundaries, [development](../development.md) covers tooling, CI and the current deployment, and [design system](../design-system.md) covers the shared UI. These guides explain what the current design is, and they are rewritten as it changes. The reasons for a design, and the alternatives that were weighed, live mostly in pull request descriptions and commit messages. Contributors who want to know why a boundary exists have to search the history for it, and some reasons were never written down.

Wintermuted projects are adopting one shared standard for recording architecture decisions: [wintermuted/corpo#1](https://github.com/wintermuted/corpo/issues/1) tracks the rollout, and this repository's part is [#1023](https://github.com/wintermuted/overworld/issues/1023).

## Decision

We will record significant architecture decisions as Architecture Decision Records in `docs/adr/`, following the [wintermuted ADR standard](https://github.com/wintermuted/corpo/blob/main/adr/STANDARD.md). The standard defines the file naming, the [template](https://github.com/wintermuted/corpo/blob/main/adr/template.md), the statuses, when to write an ADR, how an accepted ADR is superseded rather than rewritten, and the index. This repository does not keep a local template.

We will keep `docs/adr/README.md` as the index of every ADR, and update it in the same pull request that adds an ADR or changes its status. We will tell agents to read the ADRs before an architectural change and to propose a new one when a change meets the standard's criteria, using the ADR section of `.github/copilot-instructions.md`.

This ADR is `Accepted` from the start: the repository owner opens and merges the adoption pull request, so merging it is the decision.

## Alternatives considered

Reconstructed from the repository's own documents, because the adoption issue does not discuss alternatives.

- Keep the rationale in pull request descriptions and commit messages. This preserves detail, but it is scattered across history and is not reviewed as a design record.
- Put the rationale in the architecture guide. [Architecture](../architecture.md) is written as a current-state reference, and the [documentation index](../README.md) already treats the [token search plan](../token-search-adaptation-plan.md) as historical context rather than a reference. Mixing rationale into the guide would blur that line.

## Consequences

- A contributor can find why a decision was made, and an agent can check it before changing the design. The guides stay the current-state reference.
- Each ADR adds a file to maintain in the index, and a change of direction needs a new superseding ADR rather than an edit.
- Two decisions already in force are backfilled with this change: [0002](0002-npm-and-nx-workspaces-with-one-way-package-boundaries.md) and [0003](0003-static-github-pages-hosting-with-pr-previews.md). The backfill is selective, not an exhaustive history. Other decisions, such as the TriMet data integration, can be recorded later.
- Changes that meet the standard's criteria, such as new hosting, persistence or package boundaries, should now include an ADR in the same pull request.
