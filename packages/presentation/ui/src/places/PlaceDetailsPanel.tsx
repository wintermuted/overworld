import React, { useId } from "react";
import { useTranslation } from "react-i18next";
import { UserText } from "../UserText";
import "./PlaceDetailsPanel.scss";

/** Props for {@link PlaceDetailsPanel}. */
export interface PlaceDetailsPanelProps {
  /** The place's name, shown as the panel heading. */
  name: string;
  /**
   * Whether the name is the app's own text from its catalog, such as
   * "Playground with no name", rather than data, so translation tools
   * translate it. Defaults to `false`.
   */
  translatedName?: boolean;
  /** The place's category, shown under the heading. */
  category: React.ReactNode;
  /** The heading's ID. Defaults to a generated ID. */
  headingId?: string;
  /** A ref to the heading, which can receive focus. */
  headingRef?: React.Ref<HTMLHeadingElement>;
  /** Content shown next to the heading, such as a loading indicator. */
  status?: React.ReactNode;
  /** A control for saving the place, shown under the category. */
  bookmarkAction?: React.ReactNode;
  /** The place's street address. Without it, no address is shown. */
  address?: string;
  /** Extra details shown after the address. */
  children?: React.ReactNode;
  /** A note about arrivals near the place, shown after the details. */
  arrivalNotice: React.ReactNode;
  /** A control for planning a trip to the place. */
  tripAction: React.ReactNode;
  /** The URL of the place in its source data, opened in a new tab. */
  sourceUrl?: string;
  /** The place's own website, opened in a new tab. */
  website?: string;
  /** The date of the source data, shown as written. */
  sourceDate?: string;
  /** The text of the source link. Defaults to "View source location". */
  sourceLabel?: string;
  /** The text of the website link. Defaults to "Website". */
  websiteLabel?: string;
}

/**
 * Shows the details of a place, with its address, nearby arrivals, actions
 * for saving it and planning a trip, and links to its source data. The
 * place's name is an h3, under the h2 of the panel it's shown in.
 */
export function PlaceDetailsPanel({
  name,
  translatedName = false,
  category,
  headingId,
  headingRef,
  status,
  bookmarkAction,
  address,
  children,
  arrivalNotice,
  tripAction,
  sourceUrl,
  website,
  sourceDate,
  sourceLabel,
  websiteLabel,
}: PlaceDetailsPanelProps) {
  const { t } = useTranslation("ui");
  const id = useId();
  const titleId = headingId || `${id}-heading`;
  return (
    <section className="transit-place-detail" aria-labelledby={titleId}>
      <div className="transit-place-detail-heading">
        <h3
          id={titleId}
          ref={headingRef}
          className="transit-place-detail-title"
          tabIndex={-1}
          translate={translatedName ? undefined : "no"}
        >
          {name}
        </h3>
        {status}
      </div>
      <p>{category}</p>
      {bookmarkAction}
      {address && (
        <p>
          <UserText>{address}</UserText>
        </p>
      )}
      {children}
      <p>{arrivalNotice}</p>
      {tripAction}
      {(sourceUrl || website || sourceDate) && (
        <p className="transit-place-source">
          {sourceUrl && (
            <a href={sourceUrl} target="_blank" rel="noreferrer">
              {sourceLabel ?? t("places.viewSource")}
            </a>
          )}
          {website && (
            <>
              {sourceUrl && <> · </>}
              <a href={website} target="_blank" rel="noreferrer">
                {websiteLabel ?? t("places.website")}
              </a>
            </>
          )}
          {sourceDate && (
            <>
              {(sourceUrl || website) && <br />}
              {t("places.sourceDataAsOf", { date: sourceDate })}
            </>
          )}
        </p>
      )}
    </section>
  );
}
