# @overworld/maps

Mapbox map lifecycle, theme synchronization, current-location layers, and
nearby radius-to-zoom mapping.

`createThemedMap(options, theme)` creates a Standard basemap and synchronizes its
day/night preset without recreating the map. The injected `MapTheme` provides
the current preset and a subscription with cleanup. Removal releases theme and
style listeners. The package does not assume a DOM theme attribute.

Current-location helpers retain the existing layer/source IDs, search-radius
circle in feet, and load-event initialization.

The `@overworld/maps/transit` entry owns stop markers, route and directions
overlays, vehicle symbols/camera following, and vehicle tooltips. Route geometry
loaders, route names, route-detail requests, tooltip factories, and the vehicle
report time formatter are injected.
Nearby inputs are structural stop/route records, not Redux state.
Request failures retain usable routes and report errors; rendering failures
clean up resources and propagate instead of returning an empty success.
Route layer IDs use the requested route and direction, not optional provider properties.

The app owns access-token setup, theme observation, initial camera options,
configured requests, route display names, navigation, and screen orchestration.

Marker, popup, tooltip and attribution text comes from the `maps` i18next
namespace, exported as `mapsEn` from `@overworld/maps/i18n`. The package reads
it from the global i18next instance when it builds the map content, so apps
register `mapsEn` as `maps` on that instance. Vehicle report times come from the
injected `formatTime`, so they follow the app's time display settings.

The optional React `@overworld/maps/places` entry exports `PlacesMap`,
`NeighborhoodsMap`, `ContextOverlayMap`, and `LineOverlayMap`, plus place icon
helpers. They consume published `places` snapshots and preserve attribution,
layer ordering, clustering, hover previews, and style-reload/unmount cleanup.
`PlacesMap` accepts an optional `createIconImage` provider, and optional
`categoryName` and `clusterTitle` functions for the hover previews' category
names and cluster titles, such as "3 parks", in the app's language. Without
`clusterTitle`, a cluster is titled with the `maps` catalog's "3 places".
Selection,
coincident-place choices, viewport bounds, and rendering errors are callbacks;
snapshot loading, filters, and navigation remain app-owned. The main maps
entry does not load React.

The optional React `@overworld/maps/planner` entry exports `PlannerPaths`.
It owns itinerary stop markers/popups, selected/alternative path layers,
hover highlighting, camera fitting, and suspension/resume cleanup. Inject a
stable `loadPaths(itineraries, signal, walkingEnabled)` callback returning
`{ data }`; the app supplies configured path providers and route colors.
The required `renderStatus` callback receives rendering/request errors,
selected paths, and incomplete-coverage status. Place-discovery controls and
screen navigation remain app-owned. Superseded loads are canceled and ignored.

From the repository root: `npx nx run @overworld/maps:test:package`.
