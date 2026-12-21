import { Spinner } from "@wintermuted/ui-react";
import React from "react";
import { useTranslation } from "react-i18next";

/** Shows a loading spinner. */
function Loading() {
  const { t } = useTranslation();
  return (
    <div className="transit-container">
      <Spinner label={t("app.loading")} />
    </div>
  );
}

export default Loading;
