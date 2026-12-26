import React from "react";
import { useTranslation } from "react-i18next";
import { useFormatters } from "@overworld/i18n";
import {
  CULTURE_PLACE_CATEGORIES,
  OUTING_PLACE_CATEGORIES,
  type InterestPlace,
} from "@overworld/places/catalog";
import { placeCategorySingular } from "../util/placeLabels";
import { placeSiteType } from "../util/placeDataLabels";

/**
 * Shows a labeled value from a place's source data, such as "Season: Summer".
 * The value comes from the data source and is marked as not to be translated,
 * unless it's `translated`.
 */
function SourceField({
  label,
  translated = false,
  children,
}: {
  label: string;
  /**
   * Whether the value is the app's own text from its catalog, such as a
   * source code's name, so translation tools translate it. Defaults to
   * `false`.
   */
  translated?: boolean;
  children: React.ReactNode;
}) {
  return (
    <p>
      <strong>{label}</strong>{" "}
      <span translate={translated ? undefined : "no"}>{children}</span>
    </p>
  );
}

/** Props for {@link PlaceCategoryNotes}. */
interface Props {
  /** The place whose category-specific details and access notes are shown. */
  place: InterestPlace;
}

/**
 * Shows the source-listed details and access notes that apply to a place's
 * category, such as a market's schedule or a restroom's listed access.
 */
export default function PlaceCategoryNotes({ place }: Props) {
  const { t } = useTranslation();
  const { formatList } = useFormatters();
  const category = place.category;
  const siteType = placeSiteType(t, formatList, place);
  return (
    <>
      {["drinking-fountain", "picnic-seating", "park-artwork"].includes(
        category,
      ) && (
        <section aria-label={t("nearbyPlaces.details.amenity.label")}>
          <h4 className="transit-h3-style">
            {t("nearbyPlaces.details.amenity.title")}
          </h4>
          <p>
            {place.amenityStyle || place.amenityType ? (
              <span translate="no">
                {place.amenityStyle || place.amenityType}
              </span>
            ) : (
              placeCategorySingular(t, category)
            )}
          </p>
          {category === "drinking-fountain" ? (
            <p>{t("nearbyPlaces.details.amenity.drinkingFountain")}</p>
          ) : category === "picnic-seating" ? (
            <p>{t("nearbyPlaces.details.amenity.picnicSeating")}</p>
          ) : (
            <p>{t("nearbyPlaces.details.amenity.parkArtwork")}</p>
          )}
        </section>
      )}
      {category === "grocery-store" && (
        <p>{t("nearbyPlaces.details.grocery")}</p>
      )}
      {category === "reuse-repair" && (
        <section aria-label={t("nearbyPlaces.details.reuse.label")}>
          <h4 className="transit-h3-style">
            {t("nearbyPlaces.details.reuse.title")}
          </h4>
          {place.reuseServices && <p translate="no">{place.reuseServices}</p>}
          {place.reuseItems && (
            <SourceField label={t("nearbyPlaces.details.reuse.items")}>
              {place.reuseItems}
            </SourceField>
          )}
          <p>{t("nearbyPlaces.details.reuse.note")}</p>
        </section>
      )}
      {category === "csa-pickup" && (
        <section aria-label={t("nearbyPlaces.details.csa.label")}>
          <h4 className="transit-h3-style">
            {t("nearbyPlaces.details.csa.title")}
          </h4>
          {place.pickupSeason && (
            <SourceField label={t("nearbyPlaces.details.csa.season")}>
              {place.pickupSeason}
            </SourceField>
          )}
          {place.pickupProducts && (
            <SourceField label={t("nearbyPlaces.details.csa.products")}>
              {place.pickupProducts}
            </SourceField>
          )}
          <p>{t("nearbyPlaces.details.csa.note")}</p>
        </section>
      )}
      {category === "bicycle-parking" && (
        <section aria-label={t("nearbyPlaces.details.bike.label")}>
          <h4 className="transit-h3-style">
            {t("nearbyPlaces.details.bike.title")}
          </h4>
          <p>
            <strong>{t("nearbyPlaces.details.bike.capacity")}</strong>{" "}
            {place.bikeSpaces === undefined
              ? t("nearbyPlaces.details.unknown")
              : t("nearbyPlaces.details.bike.spaces", {
                  count: place.bikeSpaces,
                })}
          </p>
          <p>
            <strong>{t("nearbyPlaces.details.bike.covered")}</strong>{" "}
            {place.bikeCovered === "yes"
              ? t("nearbyPlaces.details.yes")
              : place.bikeCovered === "no"
                ? t("nearbyPlaces.details.no")
                : t("nearbyPlaces.details.unknown")}
          </p>
          <p>{t("nearbyPlaces.details.bike.note")}</p>
        </section>
      )}
      {category === "public-restroom" && (
        <section aria-label={t("nearbyPlaces.details.restroom.label")}>
          <h4 className="transit-h3-style">
            {t("nearbyPlaces.details.restroom.title")}
          </h4>
          <p>
            <strong>{t("nearbyPlaces.details.restroom.status")}</strong>{" "}
            {place.restroomStatus === "listed-24-7"
              ? t("nearbyPlaces.details.restroom.listed")
              : t("nearbyPlaces.details.restroom.statusUnknown")}
          </p>
          <p>
            <strong>{t("nearbyPlaces.details.restroom.ada")}</strong>{" "}
            {place.restroomAda === "yes"
              ? t("nearbyPlaces.details.restroom.adaYes")
              : place.restroomAda === "no"
                ? t("nearbyPlaces.details.restroom.adaNo")
                : t("nearbyPlaces.details.unknown")}
          </p>
          <p>{t("nearbyPlaces.details.restroom.note")}</p>
        </section>
      )}
      {category === "heritage-tree" && (
        <section aria-label={t("nearbyPlaces.details.tree.label")}>
          {place.scientificName && (
            <p>
              <em translate="no">{place.scientificName}</em>
            </p>
          )}
          {place.treeOwnership && (
            <SourceField label={t("nearbyPlaces.details.tree.setting")}>
              {place.treeOwnership}
            </SourceField>
          )}
          <p>{t("nearbyPlaces.details.tree.note")}</p>
        </section>
      )}
      {category === "community-garden" && (
        <p>{t("nearbyPlaces.details.garden")}</p>
      )}
      {CULTURE_PLACE_CATEGORIES.includes(category) && (
        <section aria-label={t("nearbyPlaces.details.culture.label")}>
          <h4 className="transit-h3-style">
            {t("nearbyPlaces.details.culture.title")}
          </h4>
          <p>{t("nearbyPlaces.details.culture.note")}</p>
        </section>
      )}
      {OUTING_PLACE_CATEGORIES.includes(category) && (
        <section aria-label={t("nearbyPlaces.details.outing.label")}>
          {siteType && (
            <SourceField
              label={t("nearbyPlaces.details.outing.siteType")}
              translated={!siteType.data}
            >
              {siteType.text}
            </SourceField>
          )}
          <p>{t("nearbyPlaces.details.outing.note")}</p>
          {category === "splash-pad" && (
            <p>{t("nearbyPlaces.details.outing.splashPad")}</p>
          )}
          {["playground", "sports-court", "skatepark"].includes(category) && (
            <p>{t("nearbyPlaces.details.outing.facilities")}</p>
          )}
          {["public-garden", "nature-reserve", "viewpoint"].includes(
            category,
          ) && <p>{t("nearbyPlaces.details.outing.nature")}</p>}
          {["historic-site", "public-art"].includes(category) && (
            <p>{t("nearbyPlaces.details.outing.heritage")}</p>
          )}
        </section>
      )}
      {category === "farmers-market" && (
        <section aria-label={t("nearbyPlaces.details.market.label")}>
          <h4 className="transit-h3-style">
            {t("nearbyPlaces.details.market.title")}
          </h4>
          <p>{t("nearbyPlaces.details.market.note")}</p>
          {place.marketDays && (
            <SourceField label={t("nearbyPlaces.details.market.days")}>
              {place.marketDays}
            </SourceField>
          )}
          {place.marketSeason && (
            <SourceField label={t("nearbyPlaces.details.market.season")}>
              {place.marketSeason}
            </SourceField>
          )}
          {place.marketHours && (
            <SourceField label={t("nearbyPlaces.details.market.hours")}>
              {place.marketHours}
            </SourceField>
          )}
        </section>
      )}
    </>
  );
}
