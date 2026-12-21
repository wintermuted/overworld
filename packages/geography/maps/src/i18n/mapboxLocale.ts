import i18next from "i18next";

/**
 * Returns Mapbox GL's own control text, such as the map's "Map" label and the
 * zoom buttons' titles, from the `maps` catalog in the active language, as the
 * map's `locale` option.
 */
export function mapboxLocale(): Record<string, string> {
  const t = i18next.getFixedT(null, "maps");
  return {
    "AttributionControl.ToggleAttribution": t("controls.toggleAttribution"),
    "FullscreenControl.Enter": t("controls.enterFullscreen"),
    "FullscreenControl.Exit": t("controls.exitFullscreen"),
    "GeolocateControl.FindMyLocation": t("controls.findMyLocation"),
    "GeolocateControl.LocationNotAvailable": t("controls.locationNotAvailable"),
    "LogoControl.Title": t("controls.mapboxHomepage"),
    "Map.Title": t("controls.map"),
    "NavigationControl.ResetBearing": t("controls.resetBearing"),
    "NavigationControl.ZoomIn": t("controls.zoomIn"),
    "NavigationControl.ZoomOut": t("controls.zoomOut"),
    "ScrollZoomBlocker.CtrlMessage": t("controls.ctrlScrollToZoom"),
    "ScrollZoomBlocker.CmdMessage": t("controls.cmdScrollToZoom"),
    "TouchPanBlocker.Message": t("controls.twoFingersToMove"),
  };
}
