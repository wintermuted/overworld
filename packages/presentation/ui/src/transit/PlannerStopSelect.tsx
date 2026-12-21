import {
  faBus,
  faCableCar,
  faTrain,
  faTrainTram,
} from "@fortawesome/free-solid-svg-icons";
import { Badge } from "@wintermuted/ui-react";
import {
  MultiSelect,
  type MultiSelectProps,
} from "@wintermuted/ui-react/select";
import React, { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { useFormatters } from "@overworld/i18n";
import {
  searchStopCatalog,
  type StopCatalogStop,
  type StopMode,
} from "@overworld/trimet-client";
import type { UiTranslate } from "../timeUtils";
import "./PlannerStopSelect.scss";

/** A stop the user saved, offered first in {@link PlannerStopSelect}. */
export interface SavedPlannerStop {
  /** The stop's location ID. */
  id: number;
  /** The user's name for the stop, shown before the stop's name. */
  label: string;
}

const QUADRANTS = ["N", "NE", "SE", "S", "SW", "NW"];
const OTHER_GROUP = "other";
const GROUPS = [...QUADRANTS, OTHER_GROUP];
const MAX_PER_GROUP = 20;
const MODE_ICONS = {
  Bus: faBus,
  Rail: faTrain,
  Streetcar: faTrainTram,
  "Aerial tram": faCableCar,
};

/** Returns the display name of a travel mode. */
function modeName(mode: StopMode, t: UiTranslate) {
  switch (mode) {
    case "Bus":
      return t("transit.stopSelect.modes.bus");
    case "Rail":
      return t("transit.stopSelect.modes.rail");
    case "Streetcar":
      return t("transit.stopSelect.modes.streetcar");
    case "Aerial tram":
      return t("transit.stopSelect.modes.aerialTram");
  }
}

/** Shows an icon, with screen reader text, for each travel mode at a stop. */
function StopModes({ modes }: { modes: StopMode[] }) {
  const { t } = useTranslation("ui");
  return (
    <span className="transit-planner-stop-modes">
      {modes.map((mode) => {
        const {
          icon: [width, height, , , paths],
        } = MODE_ICONS[mode];
        const name = modeName(mode, t);
        return (
          <span key={mode} title={name}>
            <svg
              viewBox={`0 0 ${width} ${height}`}
              aria-hidden="true"
              focusable="false"
            >
              {[paths].flat().map((path) => (
                <path key={path} d={path} />
              ))}
            </svg>
            <span className="wm-sr-only">{name} </span>
          </span>
        );
      })}
    </span>
  );
}

/**
 * Returns the screen reader announcements for the stop picker, replacing
 * react-select's built-in English ones.
 */
function ariaLiveMessages(
  t: UiTranslate,
  formatList: (items: string[]) => string,
): MultiSelectProps<StopCatalogStop, false>["ariaLiveMessages"] {
  return {
    guidance: ({ context, isInitialFocus, tabSelectsValue }) => {
      switch (context) {
        case "menu":
          return tabSelectsValue
            ? t("transit.stopSelect.aria.guidanceMenuTab")
            : t("transit.stopSelect.aria.guidanceMenu");
        case "input":
          return isInitialFocus
            ? t("transit.stopSelect.aria.guidanceInput")
            : "";
        case "value":
          return t("transit.stopSelect.aria.guidanceValue");
        default:
          return "";
      }
    },
    onChange: ({ action, label = "", labels, isDisabled }) => {
      switch (action) {
        case "deselect-option":
        case "pop-value":
        case "remove-value":
          return t("transit.stopSelect.aria.deselected", { label });
        case "clear":
          return t("transit.stopSelect.aria.cleared");
        case "initial-input-focus":
          return t("transit.stopSelect.aria.selectedInitially", {
            count: labels.length,
            labels: formatList(labels),
          });
        case "select-option":
          return isDisabled
            ? t("transit.stopSelect.aria.disabled", { label })
            : t("transit.stopSelect.aria.selected", { label });
        default:
          return "";
      }
    },
    onFocus: ({
      context,
      focused,
      options,
      label = "",
      selectValue,
      isDisabled,
      isSelected,
      isAppleDevice,
    }) => {
      if (context === "value" && selectValue) {
        return t("transit.stopSelect.aria.focusedValue", {
          label,
          index: selectValue.indexOf(focused) + 1,
          total: selectValue.length,
        });
      }
      if (context === "menu" && isAppleDevice) {
        const position = {
          label,
          index: options.indexOf(focused) + 1,
          total: options.length,
        };
        if (isSelected && isDisabled)
          return t("transit.stopSelect.aria.focusedSelectedDisabled", position);
        if (isSelected)
          return t("transit.stopSelect.aria.focusedSelected", position);
        if (isDisabled)
          return t("transit.stopSelect.aria.focusedDisabled", position);
        return t("transit.stopSelect.aria.focused", position);
      }
      return "";
    },
    onFilter: ({ inputValue, resultsMessage }) =>
      inputValue
        ? t("transit.stopSelect.aria.filtered", {
            results: resultsMessage,
            term: inputValue,
          })
        : t("transit.stopSelect.aria.unfiltered", { results: resultsMessage }),
  };
}

/**
 * A well-known place, such as a landmark, offered as a shortcut to a stop in
 * {@link PlannerStopSelect}.
 */
export interface CommonPlannerPlace {
  /** The location ID of the place's stop. */
  id: number;
  /** The place's name, shown instead of the stop's name. */
  label: string;
  /** Other names the place can be searched by. */
  aliases: readonly string[];
}

const EMPTY_COMMON_PLACES: readonly CommonPlannerPlace[] = [];

/** Returns a name trimmed, lowercased and with single spaces, for matching. */
function normalizePlace(value: string) {
  return value.trim().toLowerCase().replace(/\s+/g, " ");
}

/**
 * Returns the Portland quadrant prefix, such as `"NE"`, found in a stop's
 * names, or `"other"` if they give none or more than one.
 */
function stopGroup(stop: StopCatalogStop) {
  const prefixes = new Set(
    [stop.desc, ...stop.aliases].flatMap((name) =>
      Array.from(
        name.matchAll(
          /(?:^\s*|(?:&|\/|\bat\b)\s*)(NE|SE|SW|NW|N|S)\s+(?=[\w])/gi,
        ),
        (match) => match[1].toUpperCase(),
      ),
    ),
  );
  return prefixes.size === 1 ? Array.from(prefixes)[0] : OTHER_GROUP;
}

/** Props for {@link PlannerStopSelect}. */
export interface PlannerStopSelectProps {
  /** The ID of the search input. */
  id: string;
  /** The stops to choose from. The select is disabled when empty. */
  stops: StopCatalogStop[];
  /** The selected stop. Nothing is selected when left out. */
  selected?: StopCatalogStop;
  /**
   * Called when the user picks a stop, with that stop, or with `null` when
   * they clear the selection.
   */
  onChange: (stop: StopCatalogStop | null) => void;
  /** Whether to show a loading indicator. */
  loading: boolean;
  /** The user's saved stops, listed first. Defaults to none. */
  savedStops?: SavedPlannerStop[];
  /** Well-known places listed after saved stops. Defaults to none. */
  commonPlaces?: readonly CommonPlannerPlace[];
}

/**
 * Lets the user search for and pick a stop by ID, name, route name or common
 * place, with matches grouped by saved stops, common places and quadrant.
 */
export default function PlannerStopSelect({
  id,
  stops,
  selected,
  onChange,
  loading,
  savedStops,
  commonPlaces = EMPTY_COMMON_PLACES,
}: PlannerStopSelectProps) {
  const { t } = useTranslation("ui");
  const { formatList } = useFormatters();
  const [query, setQuery] = useState("");
  const commonPlacesById = useMemo(
    () => new Map(commonPlaces.map((place) => [place.id, place])),
    [commonPlaces],
  );
  const quadrants = useMemo(
    () => new Map(stops.map((stop) => [stop.locid, stopGroup(stop)])),
    [stops],
  );
  const { options, savedLabels } = useMemo(() => {
    const groups = new Map(
      GROUPS.map((group) => [
        group,
        {
          label:
            group === OTHER_GROUP ? t("transit.stopSelect.otherStops") : group,
          options: [] as StopCatalogStop[],
        },
      ]),
    );
    const trimmed = query.trim();
    const matching = trimmed
      ? searchStopCatalog(stops, trimmed, { includeRouteNames: true })
      : stops;
    const placeQuery = normalizePlace(query);
    const savedLabels = new Map<number, string>();
    for (const { id, label } of savedStops ?? []) {
      const previous = savedLabels.get(id);
      savedLabels.set(
        id,
        previous
          ? t("transit.stopSelect.savedLabels", {
              first: previous,
              second: label,
            })
          : label,
      );
    }
    const commonStops = /^\d+$/.test(trimmed)
      ? []
      : Array.from(commonPlacesById).flatMap(([id, place]) => {
          const stop = stops.find((item) => item.locid === id);
          return stop &&
            (!placeQuery ||
              [place.label, ...place.aliases, stop.desc, ...stop.aliases].some(
                (name) => normalizePlace(name).includes(placeQuery),
              ))
            ? [stop]
            : [];
        });
    const commonIds = new Set(commonStops.map((stop) => stop.locid));
    const matchingIds = new Set(matching.map((stop) => stop.locid));
    const savedOptions = Array.from(savedLabels).flatMap(([id, label]) => {
      const stop = stops.find((item) => item.locid === id);
      return stop &&
        (matchingIds.has(id) ||
          commonIds.has(id) ||
          normalizePlace(label).includes(placeQuery))
        ? [stop]
        : [];
    });
    const savedIds = new Set(savedOptions.map((stop) => stop.locid));
    const exact = /^\d+$/.test(trimmed)
      ? matching.find((stop) => String(stop.locid) === trimmed)
      : undefined;
    for (const stop of exact
      ? [exact, ...matching.filter((item) => item !== exact)]
      : matching) {
      if (savedIds.has(stop.locid) || commonIds.has(stop.locid)) continue;
      const group = groups.get(quadrants.get(stop.locid));
      if (group.options.length < MAX_PER_GROUP) group.options.push(stop);
    }
    return {
      options: [
        { label: t("transit.stopSelect.savedStops"), options: savedOptions },
        {
          label: t("transit.stopSelect.commonPlaces"),
          options: commonStops.filter((stop) => !savedIds.has(stop.locid)),
        },
        ...Array.from(groups.values()),
      ].filter((group) => group.options.length > 0),
      savedLabels,
    };
  }, [stops, quadrants, query, savedStops, commonPlacesById, t]);
  const liveMessages = useMemo(
    () =>
      ariaLiveMessages(t, (items) =>
        formatList(items, { type: "unit", style: "short" }),
      ),
    [t, formatList],
  );
  function stopLabel(stop: StopCatalogStop) {
    const saved = savedLabels.get(stop.locid);
    const name = commonPlacesById.get(stop.locid)?.label ?? stop.desc;
    return saved
      ? t("transit.stopSelect.savedStop", { saved, name, id: stop.locid })
      : t("transit.stopSelect.stop", { name, id: stop.locid });
  }

  return (
    <MultiSelect<StopCatalogStop, false>
      inputId={id}
      className="transit-planner-stop-select"
      isMulti={false}
      isClearable
      isLoading={loading}
      isDisabled={stops.length === 0}
      value={selected ?? null}
      options={options}
      inputValue={query}
      onInputChange={(value) => setQuery(value)}
      onChange={onChange}
      getOptionLabel={(stop) => {
        const label = stopLabel(stop);
        return stop.modes?.length
          ? t("transit.stopSelect.withModes", {
              stop: label,
              modes: formatList(
                stop.modes.map((mode) => modeName(mode, t)),
                { type: "unit", style: "short" },
              ),
            })
          : label;
      }}
      formatOptionLabel={(stop, { context }) => (
        <>
          {stop.modes?.length ? <StopModes modes={stop.modes} /> : null}
          <span translate="no">{stopLabel(stop)}</span>
          {context === "menu" && stop.routes?.length ? (
            <span className="transit-planner-stop-routes">
              <span className="wm-sr-only">
                {t("transit.stopSelect.routes")}{" "}
              </span>
              {stop.routes.map(({ id: routeId, label, color }) => (
                <Badge
                  key={routeId}
                  className="transit-planner-stop-route"
                  translate="no"
                  style={
                    color
                      ? {
                          borderColor: color,
                          backgroundColor: `color-mix(in srgb, ${color} 12%, var(--wm-color-surface-solid))`,
                        }
                      : undefined
                  }
                >
                  {label}
                </Badge>
              ))}
            </span>
          ) : null}
        </>
      )}
      formatGroupLabel={(group) =>
        QUADRANTS.includes(group.label ?? "") ? (
          <span translate="no">{group.label}</span>
        ) : (
          group.label
        )
      }
      getOptionValue={(stop) => String(stop.locid)}
      filterOption={null}
      placeholder={t("transit.stopSelect.placeholder")}
      noOptionsMessage={() => t("transit.stopSelect.noMatches")}
      loadingMessage={() => t("transit.stopSelect.loading")}
      screenReaderStatus={({ count }) =>
        t("transit.stopSelect.results", { count })
      }
      ariaLiveMessages={liveMessages}
      menuPortalTarget={document.body}
      menuPosition="fixed"
      menuPlacement="auto"
      maxMenuHeight={400}
      styles={{
        control: (base) => ({ ...base, minHeight: "var(--wm-control-height)" }),
        menu: (base) => ({ ...base, fontSize: "0.875rem" }),
        menuPortal: (base, { rect }) => ({
          ...base,
          width: `max(${rect.width}px, min(30rem, calc(100% - ${rect.left}px - var(--wm-space-3))))`,
          zIndex: 5,
        }),
      }}
    />
  );
}
