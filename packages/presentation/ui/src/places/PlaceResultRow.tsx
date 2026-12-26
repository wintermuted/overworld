import React from "react";
import { UserText } from "../UserText";
import "./PlaceResultRow.scss";

/** The props {@link PlaceResultRow} passes to its `renderLink` callback. */
export interface PlaceResultLinkProps {
  /** The CSS class to put on the link. */
  className: string;
  /** The row's icon, name and other content, to show inside the link. */
  children: React.ReactNode;
}

/** Props for {@link PlaceResultRow}. */
export interface PlaceResultRowProps {
  /**
   * The place's name, shown in bold. It's data, so translation tools leave it
   * as it is and it takes its direction from its own text.
   */
  name: React.ReactNode;
  /**
   * Whether the name is the app's own text from its catalog, such as
   * "Playground with no name", rather than data. Translation tools then
   * translate it, and it takes the page's direction. Defaults to `false`.
   */
  translatedName?: boolean;
  /** Smaller text shown under the name, such as the address. */
  secondary?: React.ReactNode;
  /** An icon shown before the name. */
  icon?: React.ReactNode;
  /** Content shown at the end of the link, such as the distance. */
  trailing?: React.ReactNode;
  /** A control shown after the link, such as a remove button. */
  action?: React.ReactNode;
  /**
   * The list the row is in, which sets its styling:
   *
   * - `nearby`: places near the user.
   * - `search`: search results.
   * - `saved`: the user's saved places.
   *
   * Defaults to `nearby`.
   */
  variant?: "nearby" | "search" | "saved";
  /**
   * Called to render the row's link, such as a router link, with the class
   * and content to put in it.
   */
  renderLink: (props: PlaceResultLinkProps) => React.ReactNode;
}

/** Shows a place as a list item with a link to it and an optional action. */
export function PlaceResultRow({
  name,
  translatedName = false,
  secondary,
  icon,
  trailing,
  action,
  variant = "nearby",
  renderLink,
}: PlaceResultRowProps) {
  const labelClass =
    variant === "search"
      ? "transit-global-search-label"
      : variant === "saved"
        ? "bookmark-place-label"
        : "ow-place-result-label";
  return (
    <li className={`ow-place-result-row ow-place-result-row--${variant}`}>
      {renderLink({
        className:
          variant === "nearby"
            ? "transit-place-result"
            : "ow-place-result-link",
        children: (
          <>
            {icon}
            <span className={labelClass}>
              <strong>
                {translatedName ? name : <UserText>{name}</UserText>}
              </strong>
              {secondary && <small>{secondary}</small>}
            </span>
            {trailing}
          </>
        ),
      })}
      {action}
    </li>
  );
}
