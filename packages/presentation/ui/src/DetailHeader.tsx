import React from "react";
import { useTranslation } from "react-i18next";
import FontAwesome from "react-fontawesome";
import { UserText } from "./UserText";
import "./DetailHeader.css";

/** Props that {@link DetailHeader} passes to `renderBack`. */
export interface DetailHeaderBackProps {
  /** The CSS class that styles the back control. */
  className: string;
  /** The accessible label of the back control. */
  "aria-label": string;
  /** The back control's content, a left caret icon. */
  children: React.ReactNode;
}

/** Props for {@link DetailHeader}. */
export interface DetailHeaderProps {
  /**
   * The heading. Pass an element to mark data in it, such as a stop name, with
   * `translate="no"`.
   */
  title: React.ReactNode;
  /**
   * The heading as plain text, shown in full on hover when `truncateTitle` is
   * set. Defaults to `title` when it's a string.
   */
  titleText?: string;
  /**
   * Whether the whole heading is data, such as a stop name, so it's marked
   * `translate="no"` and takes its direction from its own text. Defaults to
   * `false`.
   */
  titleIsData?: boolean;
  /** Text shown under the heading. Nothing is shown when left out. */
  subtitle?: React.ReactNode;
  /**
   * Whether to cut a long title to one line and show the full title on hover.
   * Defaults to `false`.
   */
  truncateTitle?: boolean;
  /** Content shown at the end of the header, such as a bookmark button. */
  action?: React.ReactNode;
  /**
   * The accessible label of the back control. Defaults to "Back" in the
   * current language.
   */
  backLabel?: string;
  /**
   * Called when the user clicks the back button. No back button is shown when
   * both this and `renderBack` are left out.
   */
  onBack?: () => void;
  /**
   * Renders a custom back control, such as a router link, from the props it
   * should spread. Takes precedence over `onBack`.
   */
  renderBack?: (props: DetailHeaderBackProps) => React.ReactNode;
}

/**
 * Shows the header of a detail view, with an optional back control, a title,
 * a subtitle and an action.
 */
export function DetailHeader({
  title,
  titleText = typeof title === "string" ? title : undefined,
  titleIsData = false,
  subtitle,
  truncateTitle = false,
  action,
  backLabel,
  onBack,
  renderBack,
}: DetailHeaderProps) {
  const { t } = useTranslation("ui");
  const backProps: DetailHeaderBackProps = {
    className: "transit-detail-back",
    "aria-label": backLabel ?? t("common.back"),
    children: <FontAwesome name="caret-left" aria-hidden="true" />,
  };

  return (
    <header className="transit-detail-header">
      {renderBack
        ? renderBack(backProps)
        : onBack && <button type="button" {...backProps} onClick={onBack} />}
      <div className="transit-detail-heading">
        <h3
          className={
            truncateTitle ? "transit-detail-title-truncated" : undefined
          }
          title={truncateTitle ? titleText : undefined}
          translate={titleIsData ? "no" : undefined}
        >
          {titleIsData ? <UserText>{title}</UserText> : title}
        </h3>
        {subtitle && <p className="transit-detail-subtitle">{subtitle}</p>}
      </div>
      {action}
    </header>
  );
}
