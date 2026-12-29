# 0006: Host Go By Transit on a Cloudflare Worker at go-by-transit.jnyeholt.io

- Status: Accepted
- Date: 2026-12-29
- Supersedes: [0003](0003-static-github-pages-hosting-with-pr-previews.md)
- Superseded by: None
- Status note: Go By Transit has been served at `https://go-by-transit.jnyeholt.io/` since [#1250](https://github.com/wintermuted/overworld/pull/1250) deployed on December 29, 2026 (CI run [52586568431](https://github.com/wintermuted/overworld/actions/runs/52586568431)). The old address's moved notice and the removal of the Pages workflows and `404.html`, under "The old address serves the app with a notice for 90 days", are still to come in [#1246](https://github.com/wintermuted/overworld/issues/1246). Until then, the old address serves the last build Pages deployed before the move.

## Context

[0003](0003-static-github-pages-hosting-with-pr-previews.md) recorded Go By Transit as a static site with no application server, served by GitHub Pages from the `gh-pages` branch at `https://wintermuted.github.io/overworld/`, with each pull request's preview in `pr-<number>/` on the same branch.

Google Safe Browsing flagged `wintermuted.github.io` as phishing ([wintermuted/corpo#403](https://github.com/wintermuted/corpo/issues/403)). Every app on that host shares its origin, so they share the flag. The owner decided to move every app off it ([wintermuted/corpo#407](https://github.com/wintermuted/corpo/issues/407)). corpo's [ADR 0008](https://github.com/wintermuted/corpo/blob/main/docs/adr/0008-host-each-app-on-cloudflare-workers-with-one-shared-deploy-token.md) hosts each app as its own Cloudflare Worker at a subdomain of `jnyeholt.io`, deployed from GitHub Actions with one Cloudflare token that the app repositories share. corpo's [ADR 0009](https://github.com/wintermuted/corpo/blob/main/docs/adr/0009-serve-go-by-transit-at-go-by-transit-jnyeholt-io.md) makes Go By Transit the one exception to ADR 0008's `<repo>.jnyeholt.io`: riders know the app as Go By Transit, not by the repository's name. corpo's [hosting runbook](https://github.com/wintermuted/corpo/blob/main/hosting/README.md) gives the steps.

overworld moved in [#1246](https://github.com/wintermuted/overworld/issues/1246), under Feature [#1241](https://github.com/wintermuted/overworld/issues/1241):

- [#1244](https://github.com/wintermuted/overworld/pull/1244) added **Back up and restore** on the Bookmarks page ([#1243](https://github.com/wintermuted/overworld/issues/1243)), because browser storage belongs to an origin and a rider's data doesn't follow the app to a new address.
- [#1245](https://github.com/wintermuted/overworld/pull/1245) made the build take its address from one setting, `SITE_URL` ([#1242](https://github.com/wintermuted/overworld/issues/1242)).
- [#1247](https://github.com/wintermuted/overworld/pull/1247) added the Worker's configuration from corpo's template.
- [#1248](https://github.com/wintermuted/overworld/pull/1248) and [#1249](https://github.com/wintermuted/overworld/pull/1249) deployed it from CI, moved previews to Cloudflare and stopped deploying to Pages on each push.
- [#1250](https://github.com/wintermuted/overworld/pull/1250) moved it from `overworld.jnyeholt.io`, where it first went live, to `go-by-transit.jnyeholt.io`, following ADR 0009.

The runbook's checks passed at the new address on December 29, 2026, including a backup made at the old address restoring at the new one.

## Decision

We will keep shipping Go By Transit as a static site, with no application server of our own, and host it as a static Cloudflare Worker named `overworld` at `https://go-by-transit.jnyeholt.io/`, adopting corpo's ADR 0008 with ADR 0009's address. Riders' data stays in the browser.

- **What's served.** CI's `pages-build` and `site` jobs in [`ci.yml`](../../.github/workflows/ci.yml) assemble the site: the app and its `data/` from Vite, with `coverage/`, `storybook/`, `badges/` and `app-size/`. [`wrangler.jsonc`](../../wrangler.jsonc) serves that folder with no Worker script, at its custom domains only (`"workers_dev": false`). The app routes by path, so any path the site doesn't have gets `index.html` with a 200 (`"not_found_handling": "single-page-application"`), and the app's router shows the page, or "Page not found". [`public/_headers`](../../public/_headers) sets ADR 0008's baseline security headers, allows geolocation for the site itself so Nearby can find stops, and lets wintermuted-ui's Storybook frame `storybook/` and read its story index.
- **One address for every build.** CI sets `SITE_URL=https://go-by-transit.jnyeholt.io/` for every build, pull requests included, so CI checks the build production gets, and `og:url` and the link-preview image's URL name production.
- **The first address redirects.** `overworld.jnyeholt.io` answers every request with a 301 to the same path and query on `go-by-transit.jnyeholt.io`, through a Redirect Rule on the `jnyeholt.io` zone, as ADR 0009 decides. `wrangler.jsonc` keeps it as a second custom domain only so that its DNS record stays proxied for the rule, because each deploy replaces the Worker's custom domains with that list.
- **Production deploys from CI.** On a push to `master`, the `cloudflare` job deploys the `site` artifact with Wrangler once `checks` has passed. It skips itself when its commit is no longer `master`'s head or its run has a later attempt, so an older run never replaces a newer deploy. The `cloudflare-health` job then checks the home page, Storybook's story index and the badges without the token. A failed deploy fails `master`'s CI.
- **Previews on `workers.dev`.** Each pull request from this repository's branches gets a preview of its own `site` artifact at `https://pr-<number>-overworld.wintermuted.workers.dev/`, published from `master`'s copy of [`cloudflare-preview.yml`](../../.github/workflows/cloudflare-preview.yml) after the pull request's CI run. [`cloudflare-preview-cleanup.yml`](../../.github/workflows/cloudflare-preview-cleanup.yml) deletes it when the pull request closes, under a repository Actions policy that allows its `pull_request_target`. Forks and Dependabot get no preview.
- **The token stays away from untrusted code.** The Cloudflare token and account ID are in the `cloudflare` environment, which only `master` can use and whose runs the owner approves. Only the deploy and the two preview workflows use it, and they run only Wrangler, at the version the lockfile pins, on a site CI built: no `npm ci`, no repository scripts, no pull request code, and never on `pull_request`. [`tools/cloudflare-workflows.test.mjs`](../../tools/cloudflare-workflows.test.mjs) checks these rules.
- **Riders' data stays in the browser.** As in 0003, bookmarks, journeys, saved places and settings stay in browser storage, and the app calls TriMet, Mapbox and the other services it uses directly. They leave the device only when a rider backs them up: one file in the shared `{app, schemaVersion, exportedAt, data}` format, which restores in another browser or at another address.
- **The old address serves the app with a notice for 90 days,** as ADR 0008's decision 6 says for apps with saved data. The last release at `https://wintermuted.github.io/overworld/` is built once for that address, by a manual CI run with `pages`. It shows a notice that links to the new address and asks riders to back up there and restore here. It's a link the rider chooses, with no automatic redirect. Nothing else deploys to Pages. After the 90 days, the old address becomes a notice page.

## Alternatives considered

corpo's ADR 0008 weighs the alternatives for every app: Workers Builds, a separate Cloudflare account, a token per repository, `jnyeholt.dev`, GitHub Pages with a custom domain, Netlify, one host with a path per app, Cloudflare Pages, and previews on a `jnyeholt.io` subdomain. ADR 0009 weighs `overworld.jnyeholt.io`, renaming the repository and the Worker, serving both hosts, and removing `overworld.jnyeholt.io` without a redirect.

- **Moving riders' data automatically.** The old and new addresses are different origins, so the new one can't read the old one's storage. Sending data between them would need a server or a link that carries it, which the browser-only model rules out. A backup file the rider moves keeps the data on their device.

## Consequences

- Go By Transit no longer shares `wintermuted.github.io`'s origin or its Safe Browsing flag. A flag on `go-by-transit.jnyeholt.io` would block it, and ADR 0008's decision 7 says what to do then, starting with removing the Worker's custom domain. If the report also names `overworld.jnyeholt.io`, turn off its Redirect Rule too.
- There's now a hosting account and a long-lived, account-wide token shared with the other app repositories. Review any change to a job that uses the `cloudflare` environment against the token rules above. Rolling back a bad deploy happens in Cloudflare (the Worker's **Deployments** tab, or `npx wrangler rollback`), followed by a fix on `master` ([runbook](https://github.com/wintermuted/corpo/blob/main/hosting/README.md#rollback)).
- Deep links return 200 with the site's link-preview tags, so they no longer depend on `404.html`'s redirect, and the base path no longer depends on the repository's name. Every path gets the home page's title and `og:url` until the pages get metadata of their own ([#1253](https://github.com/wintermuted/overworld/issues/1253)), and a path the app doesn't have also returns 200.
- Response headers are now ours to set, which 0003 ruled out. A full `script-src` policy is a later change, because it needs allowances such as Mapbox.
- Data saved at the old address stays there. Each rider has to back it up and restore it at the new address, and data that isn't moved before the old address retires is lost.
- Previews are no longer part of the public production site. They're on `wintermuted.workers.dev`, a different registrable domain that Cloudflare marks `noindex`, and the 1 GB Pages limit and the shared `gh-pages` branch no longer constrain them.
- The badges are published with the site they describe, so the README and the [accessibility statement](../accessibility.md) read them from `https://go-by-transit.jnyeholt.io/`.
- 0003's other consequences still apply. There's no server to operate. Everything shipped in the bundle is public, including the TriMet app ID and the Mapbox token, so any limit on them rests with the providers. Server-side secrets and authentication aren't available, and needing them means a new ADR that supersedes this one.

## Evidence and references

- [`wrangler.jsonc`](../../wrangler.jsonc), [`public/_headers`](../../public/_headers), [`ci.yml`](../../.github/workflows/ci.yml), [`cloudflare-preview.yml`](../../.github/workflows/cloudflare-preview.yml), [`cloudflare-preview-cleanup.yml`](../../.github/workflows/cloudflare-preview-cleanup.yml) and [`tools/cloudflare-workflows.test.mjs`](../../tools/cloudflare-workflows.test.mjs).
- [Development: Cloudflare Workers configuration](../development.md#cloudflare-workers-configuration) and [Building for any host](../development.md#building-for-any-host).
- corpo's [ADR 0008](https://github.com/wintermuted/corpo/blob/main/docs/adr/0008-host-each-app-on-cloudflare-workers-with-one-shared-deploy-token.md), [ADR 0009](https://github.com/wintermuted/corpo/blob/main/docs/adr/0009-serve-go-by-transit-at-go-by-transit-jnyeholt-io.md) and [hosting runbook](https://github.com/wintermuted/corpo/blob/main/hosting/README.md).
- Pull requests [#1244](https://github.com/wintermuted/overworld/pull/1244), [#1245](https://github.com/wintermuted/overworld/pull/1245), [#1247](https://github.com/wintermuted/overworld/pull/1247), [#1248](https://github.com/wintermuted/overworld/pull/1248), [#1249](https://github.com/wintermuted/overworld/pull/1249) and [#1250](https://github.com/wintermuted/overworld/pull/1250).
