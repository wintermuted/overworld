import { useTheme } from "@wintermuted/ui-react";
import React, { useState } from "react";
import FontAwesome from "react-fontawesome";
import { Trans, useTranslation } from "react-i18next";
import { useFeatureFlags } from "../feature-flags/FeatureFlags";
import { Dialog } from "../modal/Dialog";

/** The accessibility statement, an English document in the repository. */
const ACCESSIBILITY_STATEMENT_URL =
  "https://github.com/wintermuted/overworld/blob/master/docs/accessibility.md";

/**
 * Shows the app footer, with an app switcher, source links, the accessibility
 * statement, a theme toggle, and a dialog for turning feature flags on and off.
 */
export default function AppFooter() {
  const { t } = useTranslation();
  const { resolvedTheme, setPreference } = useTheme();
  const nextTheme = resolvedTheme === "dark" ? "light" : "dark";
  const { walkingEnabled, setWalkingEnabled } = useFeatureFlags();
  const [flagsOpen, setFlagsOpen] = useState(false);

  function openFeatureFlags() {
    setFlagsOpen(true);
  }

  function closeFeatureFlags() {
    setFlagsOpen(false);
  }

  function changeWalkingEnabled(event: React.ChangeEvent<HTMLInputElement>) {
    setWalkingEnabled(event.currentTarget.checked);
  }

  return (
    <footer className="transit-app-footer">
      <nav className="transit-footer-navigation" aria-label={t("footer.label")}>
        <div className="transit-footer-links">
          <wm-app-switcher label={t("footer.apps")} />
          <a
            href="https://github.com/wintermuted/overworld"
            target="_blank"
            rel="noopener noreferrer"
          >
            <FontAwesome name="github" aria-hidden="true" />
            {t("footer.source")}
          </a>
          <a
            href="https://github.com/wintermuted/overworld/releases"
            target="_blank"
            rel="noopener noreferrer"
          >
            {t("footer.releases")}
          </a>
          <a
            href={ACCESSIBILITY_STATEMENT_URL}
            hrefLang="en"
            target="_blank"
            rel="noopener noreferrer"
          >
            {t("footer.accessibility")}
          </a>
        </div>
        <div className="transit-footer-theme">
          <button
            type="button"
            className="wm-docs-topbar-toggle"
            onClick={() => setPreference(nextTheme)}
            title={
              nextTheme === "light"
                ? t("footer.useLightTheme")
                : t("footer.useDarkTheme")
            }
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
              focusable="false"
            >
              {nextTheme === "light" ? (
                <>
                  <circle cx="12" cy="12" r="4" />
                  <path d="M12 2v2m0 16v2M2 12h2m16 0h2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42M4.93 19.07l1.42-1.42m11.3-11.3 1.42-1.42" />
                </>
              ) : (
                <path d="M20.985 12.486a9 9 0 1 1-9.473-9.472c.405-.022.617.46.402.803a6 6 0 0 0 8.268 8.268c.344-.215.825-.004.803.401" />
              )}
            </svg>
            <Trans
              i18nKey={
                nextTheme === "light" ? "footer.lightTheme" : "footer.darkTheme"
              }
              components={{ hidden: <span className="wm-sr-only" /> }}
            />
          </button>
          <button
            type="button"
            className="wm-docs-topbar-toggle"
            aria-haspopup="dialog"
            aria-expanded={flagsOpen}
            onClick={openFeatureFlags}
          >
            <FontAwesome name="sliders" aria-hidden="true" />
            {t("footer.featureFlags")}
          </button>
        </div>
      </nav>
      {flagsOpen && (
        <Dialog
          open
          onClose={closeFeatureFlags}
          title={t("featureFlags.title")}
        >
          <div className="transit-feature-flags-content">
            <p>{t("featureFlags.intro")}</p>
            <label
              className="transit-feature-flag"
              htmlFor="feature-walking-estimates"
            >
              <input
                id="feature-walking-estimates"
                type="checkbox"
                checked={walkingEnabled}
                aria-describedby="feature-walking-description"
                onChange={changeWalkingEnabled}
              />
              {t("featureFlags.walking")}
            </label>
            <p id="feature-walking-description">
              {t("featureFlags.walkingDescription")}
            </p>
          </div>
        </Dialog>
      )}
    </footer>
  );
}
