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
    newName: "Bookmark Section Name",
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
};

export default bookmarks;
