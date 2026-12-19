import { DetailHeader } from "@overworld/ui";
import React from "react";
import { Link } from "react-router-dom";

/** Props for {@link TopNavBar}. */
interface TopNavBarParams {
  /** The title, such as a route or stop ID. */
  id: string;
  /** The destination sign, shown after `id` as "{id} to {shortSign}". */
  shortSign?: string;
  /** The text shown under the title. Omitted when left out. */
  subtitle?: string;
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
  shortSign,
  subtitle,
  truncateTitle = false,
  action,
  onBack,
  backTo,
}: TopNavBarParams) {
  const title = shortSign ? `${id} to ${shortSign}` : id;
  return (
    <DetailHeader
      title={title}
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
