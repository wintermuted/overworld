# Go By Transit

Go By Transit (`@overworld/go-by-transit`) is one application tenant of
[Overworld](../../../README.md). Explore Portland by transit: find TriMet stops
and arrivals, plan trips, follow reported bus and train positions, and discover
places along the way. Built with TypeScript, React, and Mapbox.

**[Open Go By Transit](https://wintermuted.github.io/overworld/)** ·
**[User guides](../../../docs/README.md#using-go-by-transit)** ·
[Report a bug](https://github.com/wintermuted/overworld/issues/new?template=bug_report.md)

## What you can do

- Find nearby stops using device location, a map-area search, or a dropped pin.
- Compare trips, see boarding and arrival times, and inspect walking/transit legs.
- View reported vehicles and follow a vehicle's current run.
- Explore Portland places, save favorites, share map views, and find places along a trip.
- Keep stop/route bookmarks and switch between light and dark themes.
- Back up everything the app saves to a file, and restore it in another browser or on another device.

## Screenshots

### Discover places on the map

![Desktop Places view showing Portland park destinations, category markers, and a browsable results sidebar.](../../../docs/images/places-desktop.png)

Places on desktop with the **Park day** discovery preset. Categories, search,
and optional reference layers help narrow the map and results.

### Plan a trip on mobile

<img src="../../../docs/images/trip-planner-mobile.png" alt="Mobile trip planner showing three MAX Red Line options from Library/SW 9th Ave to Portland International Airport." width="320">

The mobile planner compares departure times, journey durations, and transfers.
Times and vehicle positions in screenshots are examples captured from the app,
not current travel information.

## Development and ownership

Run these commands from the Overworld repository root:

```powershell
npm ci
npm run watch
```

This tenant owns screens, navigation, React state, map/screen coordination, and
service configuration. It consumes reusable `@overworld/*` libraries through
their public entry points; those libraries do not depend on this tenant.
Vite's HTML entry and `public/` assets currently live at the repository root,
and the deploy workflows deploy this tenant, not a multi-app shell.
See [development](../../../docs/development.md) for setup and deployment and
[architecture](../../../docs/architecture.md) for app/library boundaries.

## Guides

| Guide                                                                 | Focus                                                       |
| --------------------------------------------------------------------- | ----------------------------------------------------------- |
| [Nearby, stops, and arrivals](../../../docs/nearby.md)                | Location, stops, routes, and departures.                    |
| [Trip planning and walking estimates](../../../docs/trip-planning.md) | Itineraries, directions, recent trips, and routing consent. |
| [Vehicles and trip following](../../../docs/vehicles.md)              | Reported positions and following a run.                     |
| [Places and map layers](../../../docs/places.md)                      | Portland discovery, saved places, and shared views.         |
| [Design system](../../../docs/design-system.md)                       | This tenant's shell, theme, and map presentation.           |
| [Place-data maintenance](../../../docs/place-data.md)                 | Snapshots, refreshes, attribution, and licenses.            |

## Back up and restore your data

Go By Transit saves your data only in this browser. To keep it when you change
browser or device, or when the app moves to a new web address, back it up to a
file and restore that file in the new place:

1. Open **Bookmarks** and find **Back up and restore**.
2. Select **Back up all data**. Your browser downloads
   `overworld-backup-YYYY-MM-DD.json`, named with today's date. The file stays
   on your device; nothing is uploaded.
3. Where you want the data back, open **Bookmarks** and select **Restore from
   backup**, then choose the file.
4. Check what the backup has, then select **Replace my data**. The page reloads
   with the backup's data. Select **Cancel** to keep your data as it is.

A backup has your stop and route bookmarks, collections, Home and Work
shortcuts, saved places, recent trips, and your clock, time zone, language and
theme settings. Restoring replaces all of them, including any the backup
doesn't have, and can't be undone. It doesn't merge two sets of data.

Go By Transit won't restore a file that isn't one of its backups, a backup from
another app, a backup from a newer version of Go By Transit, or a damaged
backup. It says why, and your data stays as it was.

The file is JSON in the format every Wintermuted app uses:
`{ "app": "overworld", "schemaVersion": 1, "exportedAt": "<ISO time>", "data": { … } }`,
where `data` holds each saved value under its storage key.

## Data, privacy, and limitations

Arrival predictions and reported vehicle positions can be delayed or unavailable.
Place snapshots are not live hours, verified entrances, or guarantees of public
access. Walking estimates are opt-in and send routing coordinates to Mapbox;
they are not accessibility guidance. See the linked guides for details.

App code is MIT-licensed. Place datasets retain their own attribution and license
terms in the [data notice](../../../public/data/places/NOTICE.txt) and
[maintenance guide](../../../docs/place-data.md#snapshot-locations-attribution-and-licenses).
For vulnerability reporting, see Overworld's [security policy](../../../SECURITY.md).
