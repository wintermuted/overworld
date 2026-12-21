import { DetailHeader } from "@overworld/ui";
import React from "react";
import { Trans, useTranslation } from "react-i18next";
import { Link } from "react-router-dom";

/** Props for {@link TopNavBar}. */
interface TopNavBarParams {
  /**
   * The title, such as a route or stop ID. Pass an element to mark data in it
   * with `translate="no"`.
   */
  id: React.ReactNode;
  /**
   * Whether a string `id` is data, such as a stop or route name, rather than
   * catalog text, so it isn't translated. Defaults to `false`.
   */
  idIsData?: boolean;
  /**
   * The destination sign, shown after `id` as "{id} to {shortSign}". It's
   * agency data, so it isn't translated.
   */
  shortSign?: string;
  /** The text shown under the title. Omitted when left out. */
  subtitle?: React.ReactNode;
  /**
   * The path the back link goes to. Defaults to `/nearby/simple-routes`,
   * unless `onBack` is set, in which case a back button is shown instead.
   */
  backTo?: string;
  /** Called when the user goes back. */
  onBack?: () => void;
  /** Whether to truncate a long title. Defaults to `false`. */
  truncateTitle?: boolean;
  /** Content shown at the end of the header, such as a button. */
  action?: React.ReactNode;
}

/** Shows a detail page header with a title and a back link or button. */
export function TopNavBar({
  id,
  idIsData = false,
  shortSign,
  subtitle,
  truncateTitle = false,
  action,
  onBack,
  backTo,
}: TopNavBarParams) {
  const { t } = useTranslation();
  const signed = shortSign !== undefined && typeof id === "string";
  const title = signed ? (
    <Trans
      i18nKey="nearbyStops.topNavBar.title"
      values={{ id, sign: shortSign }}
      components={{ data: <span translate="no" /> }}
    />
  ) : (
    id
  );
  const titleText = signed
    ? t("nearbyStops.topNavBar.titleText", { id, sign: shortSign })
    : undefined;
  return (
    <DetailHeader
      title={title}
      titleText={titleText}
      titleIsData={idIsData && !signed}
      subtitle={subtitle}
      truncateTitle={truncateTitle}
      action={action}
      onBack={onBack}
      renderBack={
        onBack && !backTo
          ? undefined
          : (props) => (
              <Link
                {...props}
                to={backTo ?? "/nearby/simple-routes"}
                onClick={(event) => {
                  if (
                    !event.defaultPrevented &&
                    event.button === 0 &&
                    !event.metaKey &&
                    !event.altKey &&
                    !event.ctrlKey &&
                    !event.shiftKey
                  )
                    onBack?.();
                }}
              />
            )
      }
    />
  );
}
