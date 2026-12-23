import { Trans } from "react-i18next";
import type { UiTranslate } from "../timeUtils";

/**
 * Returns the catalog's name for one of TriMet's travel modes, such as
 * "Light rail" for `"Light Rail"`.
 *
 * @param t - Translates `ui` keys.
 * @param mode - The mode as TriMet writes it.
 * @returns The translated name, or `undefined` for a mode the catalog doesn't
 *   name.
 */
export function modeName(t: UiTranslate, mode: string): string | undefined {
  switch (mode.trim().toLowerCase()) {
    case "walk":
    case "walking":
      return t("journeys.walk");
    case "bus":
      return t("journeys.modes.bus");
    case "light rail":
      return t("journeys.modes.lightRail");
    case "commuter rail":
      return t("journeys.modes.commuterRail");
    case "streetcar":
      return t("journeys.modes.streetcar");
    case "tram":
      return t("journeys.modes.tram");
    case "rail":
      return t("journeys.modes.rail");
    case "subway":
      return t("journeys.modes.subway");
    case "trolley":
      return t("journeys.modes.trolley");
    case "vintage trolley":
      return t("journeys.modes.vintageTrolley");
    case "ferry":
      return t("journeys.modes.ferry");
    case "cable car":
      return t("journeys.modes.cableCar");
    case "gondola":
      return t("journeys.modes.gondola");
    case "funicular":
      return t("journeys.modes.funicular");
    case "bicycle":
      return t("journeys.modes.bicycle");
    case "automobile":
      return t("journeys.modes.automobile");
    case "lift van":
      return t("journeys.modes.liftVan");
    default:
      return undefined;
  }
}

/**
 * Returns a travel mode and a route name joined, such as "Light rail · MAX
 * Blue Line". The route name, and a mode the catalog doesn't name, are TriMet's
 * own words, so they're marked not to be translated.
 *
 * @param t - Translates `ui` keys.
 * @param mode - The mode as TriMet writes it.
 * @param route - The route's name or number.
 */
export function modeRoute(t: UiTranslate, mode: string, route: string) {
  const name = modeName(t, mode);
  return (
    <Trans
      t={t}
      i18nKey="journeys.modeRoute"
      values={{ mode: name ?? mode.trim(), route }}
      components={{
        mode: name ? <span /> : <bdi translate="no" />,
        route: <bdi translate="no" />,
      }}
    />
  );
}
