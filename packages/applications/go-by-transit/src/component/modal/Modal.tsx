import { Dialog } from "@wintermuted/ui-react";
import React, { ReactNode } from "react";
import { useTranslation } from "react-i18next";

/** Props for {@link Modal}. */
interface ModalProps {
  /** Content shown in the dialog. */
  children: ReactNode;
  /** Called when the user closes the dialog. */
  onClose: () => void;
}

/** Shows content in an open "Route Info" dialog. */
export default function Modal({ children, onClose }: ModalProps) {
  const { t } = useTranslation();
  return (
    <Dialog open={true} onClose={onClose} title={t("routeInfo.title")}>
      {children}
    </Dialog>
  );
}
