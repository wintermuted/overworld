import {
  Card,
  CardBody,
  CardHeader,
  FieldGroup,
  Select,
} from "@wintermuted/ui-react";
import React from "react";
import type { TFunction } from "i18next";
import { useTranslation } from "react-i18next";
import { isolate } from "@overworld/i18n";
import { useBookmarkShortcuts } from "@overworld/bookmarks/react";
import {
  SHORTCUTS,
  type ShortcutKey,
} from "../../../api/localstorage/bookmarkShortcuts";
import { bookmarkShortcutsErrorText } from "../../../i18n/errorText";
import { useBookmarks } from "../../../state/bookmarks/BookmarksProvider";

/** The app's translate function. */
type Translate = TFunction;

/** Returns the label of a Home or Work shortcut slot. */
function shortcutLabel(t: Translate, key: ShortcutKey) {
  switch (key) {
    case "home_location":
      return t("bookmarks.shortcuts.homeLocation");
    case "work_location":
      return t("bookmarks.shortcuts.workLocation");
    case "home_commute":
      return t("bookmarks.shortcuts.homeCommute");
    case "work_commute":
      return t("bookmarks.shortcuts.workCommute");
  }
}

/**
 * Returns the text of a bookmark's option: its name and ID, or a generic
 * name for its kind when it has none.
 */
function optionText(
  t: Translate,
  kind: "stop" | "route",
  id: string,
  name?: string,
) {
  if (name) return t("bookmarks.shortcuts.option", { name: isolate(name), id });
  return kind === "stop"
    ? t("bookmarks.shortcuts.unnamedStop", { id })
    : t("bookmarks.shortcuts.unnamedRoute", { id });
}

/**
 * Lets the user pick a bookmarked stop or route for each Home and Work
 * shortcut. Choices are saved in this browser.
 */
export default function BookmarkShortcutsEditor() {
  const { t } = useTranslation();
  const { stops, routes } = useBookmarks();
  const { shortcuts, errorCode, setShortcut } = useBookmarkShortcuts(
    stops,
    routes,
  );

  return (
    <Card>
      <CardHeader as="h2">{t("bookmarks.shortcuts.title")}</CardHeader>
      <CardBody>
        <p>{t("bookmarks.shortcuts.intro")}</p>
        {errorCode && (
          <p role="alert">{bookmarkShortcutsErrorText(t, errorCode)}</p>
        )}
        <div className="bookmark-shortcut-fields">
          {SHORTCUTS.map(({ key, kind }) => {
            const bookmarks = kind === "stop" ? stops : routes;
            const id = shortcuts[key];
            const options = Object.entries(bookmarks);
            let emptyText = t("bookmarks.shortcuts.notSet");
            if (!options.length && id === undefined) {
              emptyText =
                kind === "stop"
                  ? t("bookmarks.shortcuts.noStops")
                  : t("bookmarks.shortcuts.noRoutes");
            }
            return (
              <FieldGroup
                key={key}
                label={shortcutLabel(t, key)}
                htmlFor={`shortcut-${key}`}
              >
                <Select
                  id={`shortcut-${key}`}
                  value={id ?? ""}
                  disabled={options.length === 0 && id === undefined}
                  onChange={(event) => {
                    const nextId = event.target.value
                      ? Number(event.target.value)
                      : undefined;
                    setShortcut(key, nextId);
                  }}
                >
                  <option value="">{emptyText}</option>
                  {id !== undefined && !bookmarks[id] && (
                    <option value={id} disabled>
                      {t("bookmarks.shortcuts.unavailable")}
                    </option>
                  )}
                  {options.map(([bookmarkId, bookmark]) => (
                    <option key={bookmarkId} value={bookmarkId}>
                      {optionText(t, kind, bookmarkId, bookmark.desc)}
                    </option>
                  ))}
                </Select>
              </FieldGroup>
            );
          })}
        </div>
      </CardBody>
    </Card>
  );
}
