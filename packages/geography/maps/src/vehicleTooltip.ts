import {
  Map as MapboxMap,
  MapLayerMouseEvent,
  MapMouseEvent,
  Popup,
} from "mapbox-gl";
import i18next from "i18next";
import type { VehiclePosition } from "@overworld/trimet-client";
import type { VehicleTooltipOptions } from "./transitTypes";
import { exposePopupCloseButton } from "./popupCloseButton";
import { popupPanOffset } from "./popupFit";

/** How far the popup's tip is from its vehicle, in CSS pixels. */
const POPUP_OFFSET = 18;
/** The height of Mapbox's popup tip, in CSS pixels. */
const POPUP_TIP = 10;
/** The space to keep between pinned details and the map's edges, in CSS pixels. */
const FIT_MARGIN = 8;
/** The shortest the pinned details get on a short map, in CSS pixels. */
const MIN_DETAILS_HEIGHT = 128;

/** A route's name and the description of each direction, keyed by direction. */
interface RouteDetails {
  /** The route's full name. */
  name: string;
  /** The description of each direction, such as its destination. */
  directions: Map<number, string>;
}

/**
 * Adds tooltips to the vehicles on a map layer.
 *
 * Hovering a vehicle shows a tooltip with its route, direction, trip and
 * report time. Clicking pins the tooltip and adds a "Follow trip" button, and
 * pans the map if needed so the pinned tooltip and its vehicle fit.
 * Route names load from TriMet the first time a route's vehicle is shown.
 * Escape or a click elsewhere on the map closes the tooltip. Where the
 * stylesheet fixes the pinned tooltip to the screen, as a phone-width sheet
 * over other controls, moving focus out of it closes it too.
 *
 * Takes the map, the id of the vehicle layer, a function that returns a
 * vehicle and its current position (as longitude and latitude) or `undefined`
 * if the vehicle is no longer shown, a function called with the vehicle when
 * the user picks "Follow trip", and the route names and loader and the
 * report time formatter.
 *
 * @returns Controls for the tooltips:
 * - `openDetails(id, opener)` opens a vehicle's pinned tooltip and moves
 *   focus into it, returning focus to `opener` when it closes.
 * - `refresh()` moves the open tooltip to its vehicle's current position and
 *   updates its content.
 * - `hide()` closes the tooltip.
 * - `dispose()` closes the tooltip and removes the listeners.
 */
export function createVehicleTooltips(
  map: MapboxMap,
  layer: string,
  find: (
    id: string,
  ) => { vehicle: VehiclePosition; point: [number, number] } | undefined,
  onFollow: (vehicle: VehiclePosition) => void,
  { routeDisplay, getRouteById, formatTime }: VehicleTooltipOptions,
) {
  // Mapbox releases the canvas before notifying remove listeners.
  const canvas = map.getCanvas();
  const popup = new Popup({
    className: "transit-vehicle-popup",
    closeButton: true,
    closeOnClick: false,
    focusAfterOpen: false,
    offset: POPUP_OFFSET,
    maxWidth: "280px",
  });
  const routes = new Map<number, RouteDetails>();
  let active: string | undefined;
  let pinned = false;
  let rendered: VehiclePosition | undefined;
  let controller: AbortController | undefined;
  let routeFailed = false;
  let routePending = false;
  let cursor: string | undefined;
  let popupElement: HTMLElement | undefined;
  let returnFocus: HTMLElement | undefined;
  const closeSelector = ".mapboxgl-popup-close-button";
  const followSelector = ".transit-vehicle-follow";
  const stickyClass = "transit-vehicle-popup-sticky";

  function content(vehicle: VehiclePosition) {
    const t = i18next.getFixedT(null, "maps");
    const root = document.createElement("div");
    root.setAttribute("role", pinned ? "group" : "tooltip");
    if (pinned) root.setAttribute("aria-label", t("vehicle.details"));
    const heading = document.createElement("strong");
    heading.textContent =
      vehicle.type === "bus"
        ? t("vehicle.bus", { id: vehicle.id })
        : t("vehicle.train", { id: vehicle.id });
    root.appendChild(heading);
    const details = vehicle.routeNumber && routes.get(vehicle.routeNumber);
    const rows = document.createElement("dl");
    const row = (label: string, value: string, data = false) => {
      const term = document.createElement("dt");
      const description = document.createElement("dd");
      term.textContent = label;
      if (data) {
        // TriMet's names, such as "15-Belmont/NW 23rd", keep their own
        // direction, so a right-to-left language doesn't reorder them.
        const name = document.createElement("bdi");
        name.textContent = value;
        description.append(name);
        description.setAttribute("translate", "no");
      } else {
        description.textContent = value;
      }
      rows.append(term, description);
    };
    const notReported = t("vehicle.notReported");
    const knownName = vehicle.routeNumber && routeDisplay[vehicle.routeNumber];
    const routeName = details ? details.name : knownName;
    row(
      t("vehicle.route"),
      routeName ||
        (vehicle.routeNumber
          ? t("vehicle.routeNumber", { route: vehicle.routeNumber })
          : notReported),
      Boolean(routeName),
    );
    const direction = details && details.directions.get(vehicle.direction);
    const directionValues = { direction: vehicle.direction };
    row(
      t("vehicle.direction"),
      direction ||
        (vehicle.direction === undefined
          ? notReported
          : routeFailed
            ? t("vehicle.directionRouteUnavailable", directionValues)
            : routePending
              ? t("vehicle.directionLoading", directionValues)
              : t("vehicle.directionNotReported", directionValues)),
      Boolean(direction),
    );
    row(
      t("vehicle.trip"),
      vehicle.tripId || notReported,
      Boolean(vehicle.tripId),
    );
    if (vehicle.destination)
      row(t("vehicle.destinationSign"), vehicle.destination, true);
    row(t("vehicle.positionReported"), formatTime(vehicle.time));
    if (routeFailed)
      row(t("vehicle.routeDetails"), t("vehicle.routeDetailsUnavailable"));
    root.appendChild(rows);
    if (pinned) {
      const follow = document.createElement("button");
      follow.type = "button";
      follow.className =
        "wm-btn wm-btn-primary wm-btn-sm transit-vehicle-follow";
      follow.textContent = t("vehicle.followTrip");
      follow.disabled = !vehicle.tripId || !vehicle.blockId;
      follow.addEventListener("click", () => {
        returnFocus = undefined;
        hide();
        onFollow(vehicle);
      });
      root.appendChild(follow);
      if (follow.disabled) {
        const note = document.createElement("p");
        note.textContent = t("vehicle.trackingUnavailable");
        root.appendChild(note);
      }
    } else {
      const hint = document.createElement("small");
      hint.textContent = t("vehicle.clickHint");
      root.appendChild(hint);
    }
    return root;
  }

  function refresh() {
    if (active === undefined) return;
    const target = find(active);
    if (!target) {
      hide();
      return;
    }
    popup.setLngLat(target.point);
    if (rendered !== target.vehicle) {
      const focused = document.activeElement;
      const focusedControl =
        popupElement?.contains(focused) &&
        (focused.matches(followSelector)
          ? followSelector
          : focused.matches(closeSelector)
            ? closeSelector
            : undefined);
      rendered = target.vehicle;
      const next = content(target.vehicle);
      popup.setDOMContent(next);
      exposePopupCloseButton(next);
      if (focusedControl) {
        const replacement =
          focusedControl === followSelector &&
          next.querySelector<HTMLButtonElement>(`${followSelector}:enabled`);
        focusInDetails(
          replacement || popupElement.querySelector<HTMLElement>(closeSelector),
        );
      }
    }
  }

  // Focus a control in the details without scrolling, so the map doesn't
  // move. Where the stylesheet shows the details as a sheet fixed to the
  // screen, the sheet scrolls instead, so the control and its focus outline
  // are in view.
  function focusInDetails(control: HTMLElement | null | undefined) {
    if (!control) return;
    control.focus({ preventScroll: true });
    if (!popupElement || getComputedStyle(popupElement).position !== "fixed")
      return;
    const sheet = control.closest<HTMLElement>(".mapboxgl-popup-content");
    if (!sheet) return;
    const { outlineStyle, outlineWidth, outlineOffset } =
      getComputedStyle(control);
    const ring =
      outlineStyle === "none"
        ? 0
        : parseFloat(outlineWidth) + Math.max(0, parseFloat(outlineOffset));
    const top = sheet.getBoundingClientRect().top + sheet.clientTop;
    const bottom = Math.min(top + sheet.clientHeight, innerHeight);
    const box = control.getBoundingClientRect();
    if (box.bottom + ring > bottom)
      sheet.scrollTop += box.bottom + ring - bottom;
    else if (box.top - ring < top) sheet.scrollTop -= top - box.top + ring;
  }

  function hide() {
    active = undefined;
    pinned = false;
    rendered = undefined;
    controller?.abort();
    controller = undefined;
    routePending = false;
    popup.remove();
    if (cursor !== undefined) {
      canvas.style.cursor = cursor;
      cursor = undefined;
    }
  }

  // Mapbox rebuilds the popup's class attribute from its own list whenever it
  // moves the popup, so a class added to the element directly doesn't last.
  function markPinned() {
    if (pinned) popup.addClassName(stickyClass);
    else popup.removeClassName(stickyClass);
  }

  // Mapbox opens a popup below its vehicle when it doesn't fit above, without
  // checking the space below, and the map cuts it off. Pan the map so the
  // pinned details and their vehicle fit, and cap the details' height so they
  // scroll on a map shorter than they are. Where the stylesheet shows them as
  // a sheet fixed to the screen, they don't move with the map.
  function keepInView() {
    if (!pinned || active === undefined || !popupElement) return;
    if (getComputedStyle(popupElement).position === "fixed") return;
    const target = find(active);
    const container = map.getContainer();
    const { clientWidth: width, clientHeight: height } = container;
    if (!target || !width || !height) return;
    popupElement.style.setProperty(
      "--transit-vehicle-popup-max-height",
      `${Math.max(MIN_DETAILS_HEIGHT, height - 2 * FIT_MARGIN - POPUP_OFFSET - POPUP_TIP)}px`,
    );
    const frame = container.getBoundingClientRect();
    const box = popupElement.getBoundingClientRect();
    const point = map.project(target.point);
    const [x, y] = popupPanOffset(
      {
        left: Math.min(box.left - frame.left, point.x),
        top: Math.min(box.top - frame.top, point.y),
        right: Math.max(box.right - frame.left, point.x),
        bottom: Math.max(box.bottom - frame.top, point.y),
      },
      { width, height },
      FIT_MARGIN,
    );
    if (!x && !y) return;
    const reduce = window.matchMedia?.(
      "(prefers-reduced-motion: reduce)",
    )?.matches;
    map.panBy([x, y], reduce ? { duration: 0 } : undefined);
  }

  function show(id: string, pin = false, opener?: HTMLElement) {
    if (pinned && !pin) return;
    const target = find(id);
    if (!target) return;
    if (active === id) {
      pinned = pin;
      rendered = undefined;
      markPinned();
      refresh();
      keepInView();
      if (opener) focusDetails(opener);
      return;
    }
    hide();
    active = id;
    pinned = pin;
    cursor = canvas.style.cursor;
    canvas.style.cursor = "pointer";
    routeFailed = false;
    const route = target.vehicle.routeNumber;
    routePending = Boolean(route && !routes.has(route));
    markPinned();
    refresh();
    popup.addTo(map);
    popupElement = popup.getElement();
    popupElement.addEventListener("keydown", escape);
    document.addEventListener("focusin", focusMoved);
    keepInView();
    if (opener) focusDetails(opener);
    if (!routePending) return;
    controller = new AbortController();
    const signal = controller.signal;
    void getRouteById(route, signal)
      .then((result) => {
        if (signal.aborted) return;
        const matched = result?.route?.find((entry) => entry.route === route);
        if (
          result?.errorMessage ||
          !matched ||
          typeof matched.desc !== "string" ||
          !Array.isArray(matched.dir)
        ) {
          throw new Error("Vehicle route details are unavailable.");
        }
        routes.set(route, {
          name: matched.desc,
          directions: new Map(
            matched.dir
              .filter(
                (direction) =>
                  Number.isInteger(direction.dir) &&
                  typeof direction.desc === "string",
              )
              .map((direction) => [direction.dir, direction.desc]),
          ),
        });
        routePending = false;
        rendered = undefined;
        refresh();
        keepInView();
      })
      .catch(() => {
        if (signal.aborted) return;
        routeFailed = true;
        routePending = false;
        rendered = undefined;
        refresh();
        keepInView();
      });
  }

  function focusDetails(opener: HTMLElement) {
    returnFocus = opener;
    focusInDetails(
      popupElement?.querySelector<HTMLElement>(`${followSelector}:enabled`) ||
        popupElement?.querySelector<HTMLElement>(closeSelector),
    );
  }

  function escape(event: KeyboardEvent) {
    if (event.key === "Escape") hide();
  }

  // On a phone the stylesheet shows the pinned details as a sheet fixed to
  // the bottom of the screen, over other controls. Close it when focus moves
  // to one of them, so the sheet can't hide the focused control.
  function focusMoved(event: FocusEvent) {
    if (
      popupElement &&
      !popupElement.contains(event.target as Node) &&
      getComputedStyle(popupElement).position === "fixed"
    )
      hide();
  }

  function showFeature(event: MapLayerMouseEvent, pin: boolean) {
    const id = event.features?.[0]?.id;
    if (id !== undefined) show(String(id), pin);
  }
  function hover(event: MapLayerMouseEvent) {
    showFeature(event, false);
  }
  function pin(event: MapLayerMouseEvent) {
    showFeature(event, true);
  }
  function leave() {
    if (!pinned) hide();
  }
  function backgroundClick(event: MapMouseEvent) {
    if (
      active !== undefined &&
      (!map.getLayer(layer) ||
        !map.queryRenderedFeatures(event.point, { layers: [layer] }).length)
    )
      hide();
  }

  popup.on("close", () => {
    popupElement?.removeEventListener("keydown", escape);
    document.removeEventListener("focusin", focusMoved);
    popupElement = undefined;
    const opener = returnFocus;
    returnFocus = undefined;
    if (opener?.isConnected && document.activeElement === document.body)
      opener.focus({ preventScroll: true });
    active = undefined;
    pinned = false;
    rendered = undefined;
    controller?.abort();
    if (cursor !== undefined) canvas.style.cursor = cursor;
    cursor = undefined;
  });
  map.on("mouseenter", layer, hover);
  map.on("mousemove", layer, hover);
  map.on("mouseleave", layer, leave);
  map.on("click", layer, pin);
  map.on("click", backgroundClick);
  canvas.addEventListener("keydown", escape);

  return {
    openDetails: (id: string, opener: HTMLElement) => show(id, true, opener),
    refresh,
    hide,
    dispose() {
      hide();
      routes.clear();
      map.off("mouseenter", layer, hover);
      map.off("mousemove", layer, hover);
      map.off("mouseleave", layer, leave);
      map.off("click", layer, pin);
      map.off("click", backgroundClick);
      canvas.removeEventListener("keydown", escape);
    },
  };
}
