import { SavedPlacesList, type SavedPlaceItem } from "@overworld/ui";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import React from "react";
import { Trans, useTranslation } from "react-i18next";
import { Link } from "react-router";
import { placeCategoryForId, placeDetailLink } from "@overworld/places/catalog";
import { useSavedPlaces } from "@overworld/places/savedPlaces";
import { savedPlacesErrorText } from "../../../i18n/errorText";
import PlacesLoadStatus from "../../nearby/components/PlacesLoadStatus";
import { placeIconDefinition } from "../../nearby/util/mapbox/placeIcons";
import { placeCategoryName } from "../../nearby/util/placeLabels";
import { placeName } from "../../nearby/util/placeDataLabels";

/**
 * Shows the places the user has saved, sorted by name, with links to their
 * details and buttons to remove them.
 */
export default function BookmarkedPlaces() {
  const { t } = useTranslation();
  const { saved, errorCode, remove, retry } = useSavedPlaces();
  const places = Object.entries(saved)
    .map(([id, place]) => ({
      id,
      name: placeName(t, { id, name: place.name }),
      translatedName: !place.name,
    }))
    .sort((a, b) => a.name.localeCompare(b.name) || a.id.localeCompare(b.id));
  const label = t("bookmarks.places.title");

  return (
    <SavedPlacesList
      onRemove={remove}
      status={
        <PlacesLoadStatus
          label={label}
          issues={
            errorCode
              ? [
                  {
                    label,
                    message: savedPlacesErrorText(t, errorCode),
                    retry,
                  },
                ]
              : []
          }
        />
      }
      emptyContent={
        !errorCode && (
          <p>
            <Trans
              i18nKey="bookmarks.places.empty"
              components={{ anchor: <Link to="/nearby/places" /> }}
            />
          </p>
        )
      }
      places={places.map<SavedPlaceItem>(({ id, name, translatedName }) => {
        const category = placeCategoryForId(id);
        return {
          id,
          name,
          translatedName,
          secondary: category && placeCategoryName(t, category),
          icon: category && (
            <FontAwesomeIcon
              icon={placeIconDefinition(category)}
              aria-hidden="true"
              className={`transit-place-icon transit-place-icon--${category}`}
            />
          ),
          renderLink: (props) => <Link {...props} to={placeDetailLink(id)} />,
        };
      })}
    />
  );
}
