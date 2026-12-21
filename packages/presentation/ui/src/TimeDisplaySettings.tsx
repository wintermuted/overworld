import React, { useId } from "react";
import { useTranslation } from "react-i18next";
import { useTimeDisplay } from "./TimeDisplay";

/**
 * Lets the user choose a 12-hour or 24-hour clock and a time zone, saving the
 * choices through {@link useTimeDisplay}.
 */
export default function TimeDisplaySettings() {
  const { t } = useTranslation("ui");
  const { format, timezone, storageError, setFormat, setTimezone } =
    useTimeDisplay();
  const formatId = useId();
  const timezoneId = useId();

  return (
    <fieldset className="transit-time-settings">
      <legend>{t("settings.title")}</legend>
      <label htmlFor={formatId}>{t("settings.clock")}</label>
      <select
        id={formatId}
        value={format}
        onChange={(event) => {
          if (event.target.value === "12h" || event.target.value === "24h") {
            setFormat(event.target.value);
          }
        }}
      >
        <option value="12h">{t("settings.clock12h")}</option>
        <option value="24h">{t("settings.clock24h")}</option>
      </select>
      <label htmlFor={timezoneId}>{t("settings.timezone")}</label>
      <select
        id={timezoneId}
        value={timezone}
        onChange={(event) => {
          if (
            event.target.value === "default" ||
            event.target.value === "local" ||
            event.target.value === "utc"
          ) {
            setTimezone(event.target.value);
          }
        }}
      >
        <option value="default">{t("settings.timezoneAgency")}</option>
        <option value="local">{t("settings.timezoneLocal")}</option>
        <option value="utc">{t("settings.timezoneUtc")}</option>
      </select>
      <small>{t("settings.timezoneNote")}</small>
      {storageError && (
        <small role="status">{t("settings.storageError")}</small>
      )}
    </fieldset>
  );
}
