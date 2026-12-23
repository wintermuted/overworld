import React from "react";
import { Trans } from "react-i18next";

/** Props for {@link RouteFilterOptionLabel}. */
interface RouteFilterOptionLabelProps {
  /** The TriMet route number. */
  route: number;
  /** The route's or direction's name, which is TriMet data. */
  name: string;
}

/**
 * Shows an option in the Nearby route and direction filter, such as "Route
 * 100 — MAX Blue Line". The name is marked not to be translated and isolated
 * from the text around it.
 */
export default function RouteFilterOptionLabel({
  route,
  name,
}: RouteFilterOptionLabelProps) {
  return (
    <Trans
      i18nKey="nearbyStops.routes.optionShown"
      values={{ id: route, name }}
      components={{ name: <bdi translate="no" /> }}
    />
  );
}
