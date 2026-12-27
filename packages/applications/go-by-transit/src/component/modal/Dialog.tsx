import { Button, Dialog as BaseDialog } from "@wintermuted/ui-react";
import React, { type ComponentProps } from "react";
import { useTranslation } from "react-i18next";

/**
 * Shows a modal dialog with a title and a close button. It's
 * `@wintermuted/ui-react`'s `Dialog` with its close button's text and label
 * taken from the catalog; on its own it writes them in English. A
 * `closeAction` passed in replaces the button. Use it instead of the
 * `@wintermuted/ui-react` one.
 */
export function Dialog(props: ComponentProps<typeof BaseDialog>) {
  const { t } = useTranslation();
  return (
    <BaseDialog
      closeAction={
        <Button
          variant="ghost"
          onClick={props.onClose}
          aria-label={t("dialog.closeLabel")}
        >
          {t("dialog.close")}
        </Button>
      }
      {...props}
    />
  );
}
