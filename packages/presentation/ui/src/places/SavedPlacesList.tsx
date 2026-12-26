import { Button, Card, CardBody, CardHeader } from "@wintermuted/ui-react";
import React from "react";
import { useTranslation } from "react-i18next";
import { PlaceResultRow, type PlaceResultLinkProps } from "./PlaceResultRow";
import "./SavedPlacesList.scss";

/** A saved place shown in {@link SavedPlacesList}. */
export interface SavedPlaceItem {
  /** The place's ID, passed to `onRemove`. */
  id: string;
  /** The place's name. */
  name: string;
  /**
   * Whether the name is the app's own text from its catalog rather than
   * data. See {@link PlaceResultRow}. Defaults to `false`.
   */
  translatedName?: boolean;
  /** Smaller text shown under the name, such as the address. */
  secondary?: React.ReactNode;
  /** An icon shown before the name. */
  icon?: React.ReactNode;
  /**
   * Called to render the link to the place, with the class and content to
   * put in it.
   */
  renderLink: (props: PlaceResultLinkProps) => React.ReactNode;
}

/** Props for {@link SavedPlacesList}. */
export interface SavedPlacesListProps {
  /** The saved places, in display order. */
  places: readonly SavedPlaceItem[];
  /** Called when the user removes a place, with the place's ID. */
  onRemove: (id: string) => void;
  /** Content shown next to the title, such as a sync status. */
  status?: React.ReactNode;
  /**
   * Content shown when there are no saved places. Without it, the card body
   * is empty.
   */
  emptyContent?: React.ReactNode;
  /** The card title and list name. Defaults to "Saved places". */
  title?: string;
  /**
   * Returns the accessible name of a place's remove button. Defaults to
   * "Remove", then the place's name, then "from saved places".
   */
  removeLabel?: (place: SavedPlaceItem) => string;
  /** The visible text of each remove button. Defaults to "Remove". */
  removeText?: string;
}

/** Shows the user's saved places and lets them remove places from the list. */
export function SavedPlacesList({
  places,
  onRemove,
  status,
  emptyContent,
  title,
  removeLabel,
  removeText,
}: SavedPlacesListProps) {
  const { t } = useTranslation("ui");
  const heading = title ?? t("places.savedPlaces");
  return (
    <Card>
      <CardHeader>
        <div className="bookmark-places-heading">
          <span>{heading}</span>
          {status}
        </div>
      </CardHeader>
      <CardBody>
        {!places.length ? (
          emptyContent
        ) : (
          <ul className="bookmark-places-list" aria-label={heading}>
            {places.map((place) => (
              <PlaceResultRow
                key={place.id}
                variant="saved"
                name={place.name}
                translatedName={place.translatedName}
                secondary={place.secondary}
                icon={place.icon}
                renderLink={place.renderLink}
                action={
                  <Button
                    size="sm"
                    variant="ghost"
                    aria-label={
                      removeLabel?.(place) ??
                      t("places.removeSaved", { name: place.name })
                    }
                    onClick={() => onRemove(place.id)}
                  >
                    {removeText ?? t("places.remove")}
                  </Button>
                }
              />
            ))}
          </ul>
        )}
      </CardBody>
    </Card>
  );
}
