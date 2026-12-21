import React, { useId } from "react";
import { useTranslation } from "react-i18next";
import FontAwesome from "react-fontawesome";
import "./PlaceFilters.scss";

/** A place category the user can turn on or off, such as parks. */
export interface PlaceCategoryOption {
  /** The category's ID, used as its key in the selection. */
  id: string;
  /** The category's display name. */
  label: string;
  /** An icon shown before the label. Without it, no icon is shown. */
  icon?: React.ReactNode;
  /** An extra CSS class for the category's checkbox label. */
  className?: string;
  /** Content shown after the category, such as a loading indicator. */
  status?: React.ReactNode;
}

/** A named group of place categories that can be expanded and toggled. */
export interface PlaceCategoryGroup {
  /** The group's ID, used in the list of expanded groups. */
  id: string;
  /** The group's display name. */
  label: string;
  /** An icon shown before the label. Without it, no icon is shown. */
  icon?: React.ReactNode;
  /** The categories in the group, in display order. */
  categories: readonly PlaceCategoryOption[];
  /** Content shown in the group's header while the group is collapsed. */
  status?: React.ReactNode;
}

/** Props for {@link GroupedPlaceCategoryFilters}. */
export interface GroupedPlaceCategoryFiltersProps {
  /**
   * The accessible name of the filter set. Defaults to "Place categories".
   */
  label?: string;
  /** The category groups, in display order. */
  groups: readonly PlaceCategoryGroup[];
  /** Whether each category is selected, by category ID. */
  selected: Readonly<Record<string, boolean>>;
  /**
   * Called when the user checks or unchecks categories, with the new state of
   * only the categories that changed, by category ID.
   */
  onSelectionChange: (changes: Record<string, boolean>) => void;
  /** The IDs of the groups that are expanded. */
  expandedGroups: readonly string[];
  /**
   * Called when the user expands or collapses a group, with the new list of
   * expanded group IDs.
   */
  onExpandedGroupsChange: (groups: string[]) => void;
  /** Content shown above the groups, such as a loading message. */
  status?: React.ReactNode;
}

/**
 * Lets the user choose which place categories to show, grouped into
 * expandable sections that each have a checkbox to toggle the whole group.
 */
export function GroupedPlaceCategoryFilters({
  label,
  groups,
  selected,
  onSelectionChange,
  expandedGroups,
  onExpandedGroupsChange,
  status,
}: GroupedPlaceCategoryFiltersProps) {
  const { t } = useTranslation("ui");
  const id = useId();
  return (
    <fieldset className="transit-places-filters">
      <legend className="wm-sr-only">{label ?? t("places.categories")}</legend>
      {status}
      {groups.map((group, index) => {
        const all =
          group.categories.length > 0 &&
          group.categories.every((category) => selected[category.id]);
        const some = group.categories.some((category) => selected[category.id]);
        const expanded = expandedGroups.includes(group.id);
        const childrenId = `${id}-categories-${index}`;
        return (
          <fieldset key={group.id} className="transit-places-category-group">
            <legend className="wm-sr-only">{group.label}</legend>
            <div className="transit-places-group-header">
              <label className="transit-places-category transit-places-group-bulk">
                <input
                  type="checkbox"
                  checked={all}
                  disabled={!group.categories.length}
                  aria-label={t("places.toggleGroup", { group: group.label })}
                  ref={(input) => {
                    if (input) input.indeterminate = some && !all;
                  }}
                  onChange={(event) =>
                    onSelectionChange(
                      Object.fromEntries(
                        group.categories.map((category) => [
                          category.id,
                          event.target.checked,
                        ]),
                      ),
                    )
                  }
                />
              </label>
              <button
                type="button"
                className="transit-places-group-toggle"
                aria-expanded={expanded}
                aria-controls={childrenId}
                onClick={() =>
                  onExpandedGroupsChange(
                    expanded
                      ? expandedGroups.filter((groupId) => groupId !== group.id)
                      : [...expandedGroups, group.id],
                  )
                }
              >
                {group.icon}
                <span className="transit-places-group-label">
                  {group.label}
                </span>
                <FontAwesome
                  name={expanded ? "caret-down" : "caret-right"}
                  aria-hidden="true"
                />
              </button>
              {!expanded && group.status}
            </div>
            <div
              id={childrenId}
              className="transit-places-group-children"
              hidden={!expanded}
            >
              {group.categories.map((category) => (
                <div key={category.id} className="transit-places-layer-row">
                  <label
                    className={`transit-places-category${category.className ? ` ${category.className}` : ""}`}
                  >
                    <input
                      type="checkbox"
                      checked={Boolean(selected[category.id])}
                      onChange={(event) =>
                        onSelectionChange({
                          [category.id]: event.target.checked,
                        })
                      }
                    />
                    {category.icon}
                    <span className="transit-places-layer-label">
                      {category.label}
                    </span>
                  </label>
                  {category.status}
                </div>
              ))}
            </div>
          </fieldset>
        );
      })}
    </fieldset>
  );
}
