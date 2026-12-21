import React from "react";
import { Trans, useTranslation } from "react-i18next";

/** Shows a stop's name followed by its ID in parentheses, such as "Main St (1234)". */
export default function NearbyStopWithId({
  name,
  id,
}: {
  /** The stop's name, from TriMet. */
  name: string;
  /** The stop's ID. */
  id: number;
}) {
  const { t } = useTranslation();
  return (
    <Trans
      t={t}
      i18nKey="nearbyDirections.shared.stopWithId"
      values={{ name, id }}
      components={{
        name: <span translate="no" />,
        id: <span translate="no" />,
      }}
    />
  );
}
