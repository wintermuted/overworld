import React from "react";
import { Trans, useTranslation } from "react-i18next";
import "./SourceProvenancePanel.scss";

/** Where a set of place data comes from, and its license and dates. */
export interface SourceProvenanceRecord {
  /** The record's ID. */
  id: string;
  /** The name of the data set, shown in bold. */
  label: string;
  /** The name of the data's publisher or source. */
  source: string;
  /** The URL of the source, opened in a new tab. */
  sourceUrl: string;
  /** The name of the data's license. */
  license: string;
  /** The URL of the license, opened in a new tab. */
  licenseUrl: string;
  /** The date the data was retrieved, shown as written. */
  retrievedDate: string;
  /** The date the source last updated the data, shown as written. */
  updatedDate?: string;
  /** A description of the area or places the data covers. */
  coverage?: React.ReactNode;
}

/** Props for {@link SourceProvenancePanel}. */
export interface SourceProvenancePanelProps {
  /** The panel's summary text. Defaults to "Data sources and coverage". */
  title?: string;
  /** Content shown at the top of the panel, before the sources. */
  description?: React.ReactNode;
  /** The data sources, in display order. */
  sources: readonly SourceProvenanceRecord[];
  /** A notice shown among the sources, at the position `noticeAfter` sets. */
  notice?: React.ReactNode;
  /**
   * The number of sources to show before `notice`, limited to between `0` and
   * the number of sources. Defaults to `0`, which shows it before them all.
   */
  noticeAfter?: number;
}

/**
 * Shows a collapsible list of the data sources behind the places, with their
 * licenses, dates and coverage.
 */
export function SourceProvenancePanel({
  title,
  description,
  sources,
  notice,
  noticeAfter = 0,
}: SourceProvenancePanelProps) {
  const { t } = useTranslation("ui");
  const noticeIndex = Math.max(0, Math.min(sources.length, noticeAfter));
  const date = <span translate="no" />;
  return (
    <details className="transit-places-notices">
      <summary>{title ?? t("places.dataSources")}</summary>
      {description}
      {noticeIndex === 0 && notice}
      {sources.map((source, index) => (
        <React.Fragment key={source.id}>
          <p>
            <strong>{source.label}</strong>
            <br />
            <a
              href={source.sourceUrl}
              target="_blank"
              rel="noreferrer"
              translate="no"
            >
              {source.source}
            </a>
            {" · "}
            <a
              href={source.licenseUrl}
              target="_blank"
              rel="noreferrer"
              translate="no"
            >
              {source.license}
            </a>
            <br />
            <Trans
              t={t}
              i18nKey="places.retrieved"
              values={{ date: source.retrievedDate }}
              components={{ date }}
            />
            {source.updatedDate && (
              <>
                {" "}
                <Trans
                  t={t}
                  i18nKey="places.sourceDataAsOf"
                  values={{ date: source.updatedDate }}
                  components={{ date }}
                />
              </>
            )}{" "}
            {source.coverage}
          </p>
          {index + 1 === noticeIndex && notice}
        </React.Fragment>
      ))}
    </details>
  );
}
