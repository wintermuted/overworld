import {
  MultiSelect as BaseMultiSelect,
  type MultiSelectProps,
} from "@wintermuted/ui-react/select";
import React, { useMemo } from "react";
import { useTranslation } from "react-i18next";
import {
  components,
  mergeStyles,
  type CSSObjectWithLabel,
  type GroupBase,
  type MultiValueRemoveProps,
} from "react-select";
import { useFormatters } from "@overworld/i18n";
import type { UiTranslate } from "../timeUtils";

/**
 * Returns the catalog's screen reader announcements for a searchable select,
 * to replace react-select's built-in English ones.
 *
 * @param t - The translate function for the `ui` namespace.
 * @param formatList - Joins the labels of several selected options into one
 *   phrase in the current language.
 * @returns The messages to pass as a select's `ariaLiveMessages`.
 */
export function selectAriaLiveMessages<
  Option,
  IsMulti extends boolean,
  Group extends GroupBase<Option>,
>(
  t: UiTranslate,
  formatList: (items: string[]) => string,
): MultiSelectProps<Option, IsMulti, Group>["ariaLiveMessages"] {
  return {
    guidance: ({ context, isInitialFocus, isMulti, tabSelectsValue }) => {
      switch (context) {
        case "menu":
          return tabSelectsValue
            ? t("select.aria.guidanceMenuTab")
            : t("select.aria.guidanceMenu");
        case "input":
          if (!isInitialFocus) return "";
          return isMulti
            ? t("select.aria.guidanceInputMulti")
            : t("select.aria.guidanceInput");
        case "value":
          return t("select.aria.guidanceValue");
        default:
          return "";
      }
    },
    onChange: ({ action, label = "", labels, isDisabled }) => {
      switch (action) {
        case "deselect-option":
        case "pop-value":
        case "remove-value":
          return t("select.aria.deselected", { label });
        case "clear":
          return t("select.aria.cleared");
        case "initial-input-focus":
          return t("select.aria.selectedInitially", {
            count: labels.length,
            labels: formatList(labels),
          });
        case "select-option":
          return isDisabled
            ? t("select.aria.disabled", { label })
            : t("select.aria.selected", { label });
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
        return t("select.aria.focusedValue", {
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
          return t("select.aria.focusedSelectedDisabled", position);
        if (isSelected) return t("select.aria.focusedSelected", position);
        if (isDisabled) return t("select.aria.focusedDisabled", position);
        return t("select.aria.focused", position);
      }
      return "";
    },
    onFilter: ({ inputValue, resultsMessage }) =>
      inputValue
        ? t("select.aria.filtered", {
            results: resultsMessage,
            term: inputValue,
          })
        : t("select.aria.unfiltered", { results: resultsMessage }),
  };
}

/** Returns `base` in the theme's muted text color. */
function mutedText(base: CSSObjectWithLabel): CSSObjectWithLabel {
  return { ...base, color: "var(--wm-color-text-muted)" };
}

/**
 * The styles that make the menu's group headings and its "No options" and
 * loading notices meet 4.5:1 contrast in every theme. react-select draws them
 * in `#999`, which is too light on the light theme's menu.
 */
const readableMenuText = {
  groupHeading: mutedText,
  noOptionsMessage: mutedText,
  loadingMessage: mutedText,
};

/**
 * Shows the button that removes a selected value, labeled from the catalog
 * instead of with react-select's English "Remove".
 */
function MultiValueRemove<
  Option,
  IsMulti extends boolean,
  Group extends GroupBase<Option>,
>(props: MultiValueRemoveProps<Option, IsMulti, Group>) {
  const { t } = useTranslation("ui");
  return (
    <components.MultiValueRemove
      {...props}
      innerProps={{
        ...props.innerProps,
        "aria-label": t("select.remove", {
          label: props.selectProps.getOptionLabel(props.data),
        }),
      }}
    />
  );
}

/**
 * Lets the user search for and pick one or more options. It's
 * `@wintermuted/ui-react`'s `MultiSelect` with its placeholder, menu notices,
 * remove buttons and screen reader announcements taken from the catalog, and
 * with group headings and notices that meet contrast. Props passed in replace
 * them, and `styles` passed in apply on top. Use it instead of the
 * `@wintermuted/ui-react` one, so react-select's English text never reaches
 * the page.
 */
export function MultiSelect<
  Option = unknown,
  IsMulti extends boolean = true,
  Group extends GroupBase<Option> = GroupBase<Option>,
>(props: MultiSelectProps<Option, IsMulti, Group>) {
  const { t } = useTranslation("ui");
  const { formatList } = useFormatters();
  const ariaLiveMessages = useMemo(
    () =>
      selectAriaLiveMessages<Option, IsMulti, Group>(t, (items) =>
        formatList(items, { type: "unit", style: "short" }),
      ),
    [t, formatList],
  );
  return (
    <BaseMultiSelect<Option, IsMulti, Group>
      placeholder={t("select.placeholder")}
      noOptionsMessage={() => t("select.noOptions")}
      loadingMessage={() => t("select.loading")}
      screenReaderStatus={({ count }) => t("select.results", { count })}
      ariaLiveMessages={ariaLiveMessages}
      {...props}
      styles={mergeStyles(readableMenuText, props.styles)}
      components={{ MultiValueRemove, ...props.components }}
    />
  );
}
