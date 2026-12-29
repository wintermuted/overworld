import { useFormatters } from "@overworld/i18n";
import React, { type ReactNode } from "react";
import { Trans, useTranslation } from "react-i18next";
import { Link } from "react-router";
import { BACKUP_SECTION_ID } from "../../view/bookmarks/component/BackupRestore";
import "./MovedNotice.css";

/** Props for {@link MovedNotice}. */
interface Props {
  /**
   * The app's new address, ending in a slash. Defaults to the build's `MOVED_TO` setting. Without
   * one, nothing shows.
   */
  to?: string;
  /**
   * The last day this address serves the app, as `YYYY-MM-DD` in UTC. Defaults to the build's
   * `MOVED_UNTIL` setting. Without one, nothing shows.
   */
  until?: string;
}

/** Props for {@link AddressLink}. */
interface AddressLinkProps {
  /** The address to link to. */
  href: string;
  /** The address as the reader sees it, which `<Trans>` fills in. */
  children?: ReactNode;
}

/** Shows the new address as a link, isolated so it keeps its own direction in any language. */
function AddressLink({ href, children }: AddressLinkProps) {
  return (
    <a href={href}>
      <bdi translate="no">{children}</bdi>
    </a>
  );
}

/**
 * Shows, above every page, that the app has moved, with a link to its new address. It asks the
 * reader to back up their data here and restore it there, and says when this address stops serving
 * the app. It's a link the reader chooses, never a redirect. Only the old address's last release
 * shows it: other builds have no `MOVED_TO` setting, so nothing shows.
 */
export default function MovedNotice({
  to = process.env.MOVED_TO,
  until = process.env.MOVED_UNTIL,
}: Props) {
  const { t } = useTranslation();
  const { formatDate } = useFormatters();
  if (!to || !until) return null;
  // The day in UTC, so it doesn't move a day earlier in time zones west of UTC.
  const date = formatDate(new Date(`${until}T00:00:00Z`), {
    dateStyle: "long",
    timeZone: "UTC",
  });
  return (
    <section
      className="wm-alert wm-alert-info transit-moved-notice"
      aria-label={t("moved.label")}
    >
      <p>
        <Trans
          i18nKey="moved.notice"
          values={{ address: new URL(to).host, date }}
          components={{
            title: <strong />,
            address: <AddressLink href={to} />,
            backup: <Link to={`/bookmarks#${BACKUP_SECTION_ID}`} />,
          }}
        />
      </p>
    </section>
  );
}
