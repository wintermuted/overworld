import { Button, Card, CardBody, CardHeader } from "@wintermuted/ui-react";
import { useFormatters } from "@overworld/i18n";
import type { TFunction } from "i18next";
import React, { useEffect, useRef, useState } from "react";
import { Trans, useTranslation } from "react-i18next";
import { useLocation } from "react-router";
import {
  BackupError,
  MAX_BACKUP_BYTES,
  backupFileName,
  createBackup,
  readBackup,
  restoreBackup,
  summarizeBackup,
  type Backup,
  type BackupProblem,
  type BackupSetting,
  type BackupSummary,
} from "../../../api/localstorage/backup";

/**
 * The session storage key that carries a restored backup's `exportedAt` across the reload after
 * restoring it, so the reloaded page can say it was restored.
 */
export const RESTORED_BACKUP_KEY = "overworld:restored-backup";

/**
 * The id of the Back up and restore section. A link to `/bookmarks#backup`, such as the moved
 * notice's, moves focus to it.
 */
export const BACKUP_SECTION_ID = "backup";

/** Why a file wasn't restored: a {@link BackupProblem}, or `readFailed` if the file couldn't be read. */
type RefusalCode = BackupProblem | "readFailed";

/** What the section last reported. */
type Report =
  | { kind: "downloading"; file: string; partial: boolean }
  | { kind: "backUpFailed" }
  | { kind: "restored"; exportedAt: string }
  | { kind: "refused"; code: RefusalCode; app?: string };

/** The counted parts of a backup, in the order the review lists them. */
const COUNTED = [
  "stops",
  "routes",
  "collections",
  "shortcuts",
  "places",
  "journeys",
] as const;

/** Returns the review's text for a number of one part of a backup, such as "3 bookmarked stops". */
function countText(
  t: TFunction,
  part: (typeof COUNTED)[number],
  count: number,
): string {
  switch (part) {
    case "stops":
      return t("bookmarks.backup.review.stops", { count });
    case "routes":
      return t("bookmarks.backup.review.routes", { count });
    case "collections":
      return t("bookmarks.backup.review.collections", { count });
    case "shortcuts":
      return t("bookmarks.backup.review.shortcuts", { count });
    case "places":
      return t("bookmarks.backup.review.places", { count });
    case "journeys":
      return t("bookmarks.backup.review.journeys", { count });
  }
}

/** Returns a setting's name in the review's list of settings, such as "time zone". */
function settingText(t: TFunction, setting: BackupSetting): string {
  switch (setting) {
    case "clock":
      return t("bookmarks.backup.review.clock");
    case "timeZone":
      return t("bookmarks.backup.review.timeZone");
    case "language":
      return t("bookmarks.backup.review.language");
    case "theme":
      return t("bookmarks.backup.review.theme");
  }
}

/** Returns the text that says why a file wasn't restored, for every code but `otherApp`. */
function refusalText(t: TFunction, code: Exclude<RefusalCode, "otherApp">) {
  switch (code) {
    case "notBackup":
      return t("bookmarks.backup.refused.notBackup");
    case "newerVersion":
      return t("bookmarks.backup.refused.newerVersion");
    case "damaged":
      return t("bookmarks.backup.refused.damaged");
    case "readFailed":
      return t("bookmarks.backup.refused.readFailed");
    case "saveFailed":
      return t("bookmarks.backup.refused.saveFailed");
  }
}

/**
 * Returns the `exportedAt` of a backup restored before the page reloaded, or `undefined` if none
 * was or session storage can't be read.
 */
function readRestoredBackup(): string | undefined {
  try {
    const exportedAt = sessionStorage.getItem(RESTORED_BACKUP_KEY);
    return exportedAt && !Number.isNaN(Date.parse(exportedAt))
      ? exportedAt
      : undefined;
  } catch {
    return undefined;
  }
}

/** Starts downloading text as a JSON file with a name. */
function download(file: string, text: string) {
  const url = URL.createObjectURL(
    new Blob([text], { type: "application/json" }),
  );
  const link = document.createElement("a");
  link.href = url;
  link.download = file;
  document.body.append(link);
  link.click();
  link.remove();
  // Give the browser time to start reading the file before it's released.
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** Props for {@link BackupRestore}. */
interface Props {
  /**
   * Called after a backup is restored, so every part of the app reads the restored data. Defaults
   * to reloading the page.
   */
  reload?: () => void;
}

/**
 * Shows the Back up and restore section. The reader can download everything the app saves in this
 * browser as a backup file, or choose a backup to restore. A backup is reviewed before it replaces
 * anything, and a file that isn't one of this app's backups is refused. After restoring, the page
 * reloads and says which backup was restored. Each time a link ending in `#backup` is followed,
 * the section takes focus, which scrolls it into view.
 */
export default function BackupRestore({
  reload = () => window.location.reload(),
}: Props) {
  const { t } = useTranslation();
  const { formatDate, formatList } = useFormatters();
  const [restored] = useState(readRestoredBackup);
  const [report, setReport] = useState<Report | undefined>(
    restored ? { kind: "restored", exportedAt: restored } : undefined,
  );
  const [review, setReview] = useState<Backup>();
  const location = useLocation();
  const section = useRef<HTMLElement>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const restoreButton = useRef<HTMLButtonElement>(null);
  const reviewHeading = useRef<HTMLHeadingElement>(null);
  const status = useRef<HTMLParagraphElement>(null);

  // Each time a link to #backup is followed, including on this page, where the section stays put.
  useEffect(() => {
    if (location.hash === `#${BACKUP_SECTION_ID}`) section.current?.focus();
  }, [location.hash, location.key]);

  useEffect(() => {
    if (!restored) return;
    try {
      sessionStorage.removeItem(RESTORED_BACKUP_KEY);
    } catch {
      // The message shows again after the next reload.
    }
    status.current?.focus();
  }, [restored]);

  useEffect(() => {
    if (review) reviewHeading.current?.focus();
  }, [review]);

  function backUp() {
    setReview(undefined);
    try {
      const now = new Date();
      const { backup, unreadable } = createBackup(now);
      const file = backupFileName(now);
      download(file, JSON.stringify(backup, null, 2));
      setReport({ kind: "downloading", file, partial: unreadable.length > 0 });
    } catch (error) {
      console.warn("Could not back up saved data.", error);
      setReport({ kind: "backUpFailed" });
    }
  }

  async function chooseFile(event: React.ChangeEvent<HTMLInputElement>) {
    const chosen = event.currentTarget;
    const file = chosen.files?.[0];
    // Let the reader choose the same file again.
    chosen.value = "";
    if (!file) return;
    setReview(undefined);
    if (file.size > MAX_BACKUP_BYTES) {
      setReport({ kind: "refused", code: "notBackup" });
      return;
    }
    let text: string;
    try {
      text = await file.text();
    } catch (error) {
      console.warn("Could not read the backup file.", error);
      setReport({ kind: "refused", code: "readFailed" });
      return;
    }
    try {
      setReview(readBackup(text));
      setReport(undefined);
    } catch (error) {
      if (!(error instanceof BackupError)) throw error;
      setReport({ kind: "refused", code: error.problem, app: error.app });
    }
  }

  function replace() {
    if (!review) return;
    try {
      restoreBackup(review);
    } catch (error) {
      console.warn("Could not restore the backup.", error);
      setReview(undefined);
      setReport({ kind: "refused", code: "saveFailed" });
      restoreButton.current?.focus();
      return;
    }
    try {
      sessionStorage.setItem(RESTORED_BACKUP_KEY, review.exportedAt);
    } catch {
      // The page still reloads with the restored data, without the message.
    }
    reload();
  }

  function cancel() {
    setReview(undefined);
    restoreButton.current?.focus();
  }

  let statusText: React.ReactNode = null;
  let alertText: React.ReactNode = null;
  if (report?.kind === "downloading") {
    statusText = (
      <Trans
        i18nKey={
          report.partial
            ? "bookmarks.backup.downloadingPartial"
            : "bookmarks.backup.downloading"
        }
        values={{ file: report.file }}
        components={{ file: <bdi translate="no" /> }}
      />
    );
  } else if (report?.kind === "restored") {
    statusText = t("bookmarks.backup.restored", {
      date: formatDate(new Date(report.exportedAt)),
    });
  } else if (report?.kind === "backUpFailed") {
    alertText = t("bookmarks.backup.backUpFailed");
  } else if (report?.kind === "refused") {
    alertText =
      report.code === "otherApp" ? (
        <Trans
          i18nKey="bookmarks.backup.refused.otherApp"
          values={{ app: report.app }}
          components={{ app: <bdi translate="no" /> }}
        />
      ) : (
        refusalText(t, report.code)
      );
  }

  return (
    <Card
      ref={section}
      id={BACKUP_SECTION_ID}
      tabIndex={-1}
      aria-labelledby={`${BACKUP_SECTION_ID}-title`}
      className="transit-backup"
    >
      <CardHeader as="h2" id={`${BACKUP_SECTION_ID}-title`}>
        {t("bookmarks.backup.title")}
      </CardHeader>
      <CardBody>
        <p>{t("bookmarks.backup.intro")}</p>
        <div className="transit-backup-actions">
          <Button onClick={backUp}>{t("bookmarks.backup.backUp")}</Button>
          <Button
            ref={restoreButton}
            variant="secondary"
            onClick={() => fileInput.current?.click()}
          >
            {t("bookmarks.backup.restore")}
          </Button>
          <input
            ref={fileInput}
            type="file"
            accept=".json,application/json"
            hidden
            onChange={chooseFile}
          />
        </div>
        <p
          ref={status}
          role="status"
          tabIndex={report?.kind === "restored" ? -1 : undefined}
        >
          {statusText}
        </p>
        {alertText && <p role="alert">{alertText}</p>}
        {review && (
          <BackupReview
            date={formatDate(new Date(review.exportedAt))}
            summary={summarizeBackup(review)}
            formatList={formatList}
            headingRef={reviewHeading}
            onReplace={replace}
            onCancel={cancel}
          />
        )}
      </CardBody>
    </Card>
  );
}

/** Props for {@link BackupReview}. */
interface ReviewProps {
  /** The date the backup was made, formatted for the reader's language. */
  date: string;
  /** What the backup holds. */
  summary: BackupSummary;
  /** Joins the names of the backup's settings into a list. */
  formatList: (items: string[]) => string;
  /** The review's heading, which takes focus when the review opens. */
  headingRef: React.Ref<HTMLHeadingElement>;
  /** Called when the reader confirms that the backup should replace their data. */
  onReplace: () => void;
  /** Called when the reader decides not to restore the backup. */
  onCancel: () => void;
}

/**
 * Shows what a backup holds and when it was made, warns that restoring it replaces the reader's
 * data, and asks them to confirm or cancel.
 */
function BackupReview({
  date,
  summary,
  formatList,
  headingRef,
  onReplace,
  onCancel,
}: ReviewProps) {
  const { t } = useTranslation();
  const items = COUNTED.filter((part) => summary[part] > 0).map((part) =>
    countText(t, part, summary[part]),
  );
  if (summary.settings.length) {
    items.push(
      t("bookmarks.backup.review.settings", {
        settings: formatList(
          summary.settings.map((setting) => settingText(t, setting)),
        ),
      }),
    );
  }

  return (
    <section
      className="transit-backup-review"
      aria-labelledby="backup-review-title"
    >
      <h3 id="backup-review-title" ref={headingRef} tabIndex={-1}>
        {t("bookmarks.backup.review.title")}
      </h3>
      <p>
        {items.length
          ? t("bookmarks.backup.review.contents", { date })
          : t("bookmarks.backup.review.empty", { date })}
      </p>
      {items.length > 0 && (
        <ul>
          {items.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      )}
      <p>{t("bookmarks.backup.review.warning")}</p>
      <div className="transit-backup-actions">
        <Button variant="danger" onClick={onReplace}>
          {t("bookmarks.backup.review.replace")}
        </Button>
        <Button variant="secondary" onClick={onCancel}>
          {t("bookmarks.backup.review.cancel")}
        </Button>
      </div>
    </section>
  );
}
