import { Button } from "@wintermuted/ui-react";
import React, { useEffect, useId, useRef } from "react";
import { useTranslation } from "react-i18next";
import FontAwesome from "react-fontawesome";
import "./GlobalPlaceSearch.scss";

/** Props for {@link GlobalPlaceSearch}. */
export interface GlobalPlaceSearchProps {
  /** The text in the search box. */
  query: string;
  /** Called when the user types in the search box, with the new text. */
  onQueryChange: (query: string) => void;
  /** Whether the results popover is open. */
  open: boolean;
  /**
   * Called with `true` when the search box is focused, clicked, typed in or
   * submitted, and with `false` when the user closes the popover, presses
   * Escape, or moves focus or clicks outside the search.
   */
  onOpenChange: (open: boolean) => void;
  /** Instructions read by screen readers as the search box's description. */
  hint: React.ReactNode;
  /** Text shown above the results saying what the search covers. */
  scope: React.ReactNode;
  /** The result count or search status, announced as a live region. */
  status: React.ReactNode;
  /** Content shown next to the popover title, such as a loading indicator. */
  loadStatus?: React.ReactNode;
  /**
   * The results, shown in the popover. Links inside an element with the
   * `transit-global-search-results` class can be reached with the arrow keys.
   */
  children?: React.ReactNode;
  /** Content shown after the results, such as a "Show more" button. */
  moreAction?: React.ReactNode;
  /** The popover heading. Defaults to "All places". */
  title?: string;
  /**
   * The search box's label and placeholder. Defaults to "Search all places".
   */
  inputLabel?: string;
  /** The accessible name of the search form. Defaults to "All places". */
  searchLabel?: string;
  /**
   * The accessible name of the results popover. Defaults to "Global Places
   * search results".
   */
  resultsLabel?: string;
  /**
   * The accessible name of the close button. Defaults to "Close Places
   * search".
   */
  closeLabel?: string;
}

/**
 * Lets the user search all places from a search box that opens a popover of
 * results, which they can move through with the arrow keys.
 */
export function GlobalPlaceSearch({
  query,
  onQueryChange,
  open,
  onOpenChange,
  hint,
  scope,
  status,
  loadStatus,
  children,
  moreAction,
  title,
  inputLabel,
  searchLabel,
  resultsLabel,
  closeLabel,
}: GlobalPlaceSearchProps) {
  const { t } = useTranslation("ui");
  const heading = title ?? t("places.allPlaces");
  const inputText = inputLabel ?? t("places.searchAllPlaces");
  const root = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const id = useId();
  useEffect(() => {
    if (!open) return;
    function dismiss(event: PointerEvent) {
      if (event.target instanceof Node && !root.current?.contains(event.target))
        onOpenChange(false);
    }
    document.addEventListener("pointerdown", dismiss);
    return () => document.removeEventListener("pointerdown", dismiss);
  }, [open, onOpenChange]);
  function close() {
    input.current?.focus();
    onOpenChange(false);
  }
  function handleKeyDown(event: React.KeyboardEvent<HTMLDivElement>) {
    if (event.key === "Escape" && open) {
      event.preventDefault();
      event.stopPropagation();
      close();
      return;
    }
    if (!open || !["ArrowDown", "ArrowUp"].includes(event.key)) return;
    const links = Array.from(
      root.current?.querySelectorAll<HTMLAnchorElement>(
        ".transit-global-search-results a",
      ) || [],
    );
    const index =
      event.target instanceof HTMLAnchorElement
        ? links.indexOf(event.target)
        : -1;
    if (event.target !== input.current && index < 0) return;
    const next =
      event.key === "ArrowDown"
        ? links[Math.min(index + 1, links.length - 1)]
        : links[index - 1] || input.current;
    if (next) {
      event.preventDefault();
      next.focus();
    }
  }
  return (
    <div
      ref={root}
      className="transit-global-place-search"
      onKeyDownCapture={handleKeyDown}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget))
          onOpenChange(false);
      }}
    >
      <form
        role="search"
        aria-label={searchLabel ?? t("places.allPlaces")}
        onSubmit={(event) => {
          event.preventDefault();
          onOpenChange(true);
        }}
      >
        <label htmlFor={`${id}-input`} className="wm-sr-only">
          {inputText}
        </label>
        <FontAwesome
          name="search"
          className="transit-global-search-icon"
          aria-hidden="true"
        />
        <input
          ref={input}
          id={`${id}-input`}
          type="search"
          className="wm-input"
          autoComplete="off"
          placeholder={inputText}
          value={query}
          aria-controls={open ? `${id}-results` : undefined}
          aria-describedby={`${id}-hint`}
          onFocus={() => onOpenChange(true)}
          onClick={() => onOpenChange(true)}
          onChange={(event) => {
            onQueryChange(event.target.value);
            onOpenChange(true);
          }}
        />
        <span id={`${id}-hint`} className="wm-sr-only">
          {hint}
        </span>
      </form>
      {open && (
        <section
          id={`${id}-results`}
          className="transit-global-search-popover"
          aria-label={resultsLabel ?? t("places.searchResults")}
        >
          <div className="transit-global-search-heading">
            <h2>{heading}</h2>
            {loadStatus}
            <Button
              size="sm"
              variant="ghost"
              aria-label={closeLabel ?? t("places.closeSearch")}
              onClick={close}
            >
              <FontAwesome name="times" aria-hidden="true" />
            </Button>
          </div>
          <p className="transit-global-search-scope">{scope}</p>
          <p role="status" className="transit-global-search-count">
            {status}
          </p>
          {children}
          {moreAction}
        </section>
      )}
    </div>
  );
}
