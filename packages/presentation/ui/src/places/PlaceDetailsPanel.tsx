import React, { useId } from "react";
import "./PlaceDetailsPanel.scss";

/** Props for {@link PlaceDetailsPanel}. */
export interface PlaceDetailsPanelProps {
  /** The place's name, shown as the panel heading. */
  name: string;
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
 * for saving it and planning a trip, and links to its source data.
 */
export function PlaceDetailsPanel({
  name,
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
  sourceLabel = "View source location",
  websiteLabel = "Website",
}: PlaceDetailsPanelProps) {
  const id = useId();
  const titleId = headingId || `${id}-heading`;
  return (
    <section className="transit-place-detail" aria-labelledby={titleId}>
      <div className="transit-place-detail-heading">
        <h2 id={titleId} ref={headingRef} tabIndex={-1}>
          {name}
        </h2>
        {status}
      </div>
      <p>{category}</p>
      {bookmarkAction}
      {address && <p>{address}</p>}
      {children}
      <p>{arrivalNotice}</p>
      {tripAction}
      {(sourceUrl || website || sourceDate) && (
        <p className="transit-place-source">
          {sourceUrl && (
            <a href={sourceUrl} target="_blank" rel="noreferrer">
              {sourceLabel}
            </a>
          )}
          {website && (
            <>
              {sourceUrl && <> · </>}
              <a href={website} target="_blank" rel="noreferrer">
                {websiteLabel}
              </a>
            </>
          )}
          {sourceDate && (
            <>
              {(sourceUrl || website) && <br />}Source data as of {sourceDate}.
            </>
          )}
        </p>
      )}
    </section>
  );
}
