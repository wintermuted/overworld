/** The English text for the bookmarks page and saving bookmarks. */
const bookmarks = {
  storageError:
    "Bookmarks could not be loaded or saved. {{reason}} Check browser storage and try again.",
  stops: {
    title: "Stops",
    emptyTitle: "Uncategorized Bookmarks",
    empty: "Bookmark a stop and see it here.",
  },
  places: {
    title: "Saved places",
    empty: "Save a place from <anchor>Places nearby</anchor> to see it here.",
  },
  routes: {
    title: "Routes",
    empty: "Bookmark a route to see it here.",
    item: "Route <route>{{route}}</route>: <name>{{name}}</name>",
    itemUnnamed: "Route <route>{{route}}</route>: Transit route",
    remove: "Remove",
    removeLabel: "Remove Route {{route}} from bookmarks",
    bookmark: "Bookmark Route {{route}}",
    removeBookmark: "Remove Route {{route}} bookmark",
  },
  shortcuts: {
    title: "Home and Work shortcuts",
    intro:
      "Choose bookmarked stops and optional commute routes. Shortcuts stay in this browser.",
    homeLocation: "Home stop",
    workLocation: "Work stop",
    homeCommute: "Home commute",
    workCommute: "Work commute",
    notSet: "Not set",
    noStops: "No bookmarked stops",
    noRoutes: "No bookmarked routes",
    unavailable: "Bookmark no longer available",
    option: "{{name}} ({{id}})",
    unnamedStop: "Stop ({{id}})",
    unnamedRoute: "Transit route ({{id}})",
  },
  sections: {
    title: "Collections",
    newName: "New collection name",
    create: "Create",
    none: "Add a bookmark section to begin organizing bookmarks.",
    empty: "Add stops or routes using the edit controls.",
    edit: "Edit bookmark section",
    finishEditing: "Finish editing section",
    name: "Bookmark section name",
    stops: "Stops in this bookmark section",
    routes: "Routes in this bookmark section",
    // A route option's text, for typing to filter and for screen readers.
    routeOption: "Route {{route}}: {{name}}",
    // The same option as shown, with <name> around the route's name.
    routeOptionShown: "Route {{route}}: <name>{{name}}</name>",
  },
  // Backing up everything the app saves in this browser to a file, and
  // restoring it, such as in another browser or at a new web address.
  backup: {
    title: "Back up and restore",
    intro:
      "Save your bookmarks, collections, Home and Work shortcuts, saved places, recent trips and settings to a file. Restore the file to bring them back in another browser, on another device or at a new web address. The file stays on your device.",
    backUp: "Back up all data",
    restore: "Restore from backup",
    // <file> is the file's name, such as overworld-backup-2026-12-28.json.
    downloading: "Your backup is downloading as <file>{{file}}</file>.",
    downloadingPartial:
      "Your backup is downloading as <file>{{file}}</file>. Some saved data couldn't be read, so it isn't in the backup.",
    backUpFailed: "Your saved data couldn't be read, so no backup was made.",
    // {{date}} is the date the backup was made, such as Dec 28, 2026.
    restored: "Restored the backup made on {{date}}.",
    review: {
      title: "Replace your saved data?",
      contents: "This backup was made on {{date}}. It has:",
      empty: "This backup was made on {{date}}. It has no saved data.",
      stops_one: "{{count}} bookmarked stop",
      stops_other: "{{count}} bookmarked stops",
      routes_one: "{{count}} bookmarked route",
      routes_other: "{{count}} bookmarked routes",
      collections_one: "{{count}} collection",
      collections_other: "{{count}} collections",
      shortcuts_one: "{{count}} Home or Work shortcut",
      shortcuts_other: "{{count}} Home and Work shortcuts",
      places_one: "{{count}} saved place",
      places_other: "{{count}} saved places",
      journeys_one: "{{count}} recent trip",
      journeys_other: "{{count}} recent trips",
      // {{settings}} lists the settings below, joined like "clock, time zone
      // and theme".
      settings: "Settings: {{settings}}",
      clock: "clock",
      timeZone: "time zone",
      language: "language",
      theme: "theme",
      warning:
        "Restoring replaces everything $t(app.name) has saved in this browser, then reloads the page. You can't undo it.",
      replace: "Replace my data",
      cancel: "Cancel",
    },
    // Why a file wasn't restored. Each says the reader's data is unchanged.
    refused: {
      notBackup:
        "This file isn't a $t(app.name) backup, so nothing was restored. Your data is unchanged.",
      // <app> is the name the other app gives itself in the file.
      otherApp:
        "This backup was made by <app>{{app}}</app>, not $t(app.name), so it can't be restored here. Your data is unchanged.",
      newerVersion:
        "This backup was made by a newer version of $t(app.name), so it can't be restored here. Your data is unchanged.",
      damaged:
        "This backup is damaged, so it can't be restored. Your data is unchanged.",
      readFailed: "The file couldn't be read. Your data is unchanged.",
      saveFailed:
        "Your browser couldn't save the backup's data, so nothing was restored. Your data is unchanged.",
    },
  },
};

export default bookmarks;
