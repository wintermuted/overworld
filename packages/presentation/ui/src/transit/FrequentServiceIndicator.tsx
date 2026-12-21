import React from "react";
import { Trans, useTranslation } from "react-i18next";
import "./FrequentServiceIndicator.scss";

/** Props for {@link FrequentServiceIndicator}. */
interface FrequentServiceProps {
  /** Whether the route has frequent service. Nothing is shown when `false`. */
  frequentService: boolean;
  /** Whether to use the small style. Defaults to the regular style. */
  small?: boolean;
}

/** Shows a "Frequent Service" label for routes with frequent service. */
export default function FrequentServiceIndicator({
  frequentService,
  small,
}: FrequentServiceProps) {
  const { t } = useTranslation("ui");
  if (!frequentService) {
    return null;
  }

  const frequentServiceIndicator = "frequent-service-indicator";

  const classNames = small
    ? `${frequentServiceIndicator} small`
    : frequentServiceIndicator;

  return (
    <div className={classNames}>
      <Trans
        t={t}
        i18nKey="transit.frequentService"
        components={{ br: <br /> }}
      />
    </div>
  );
}
