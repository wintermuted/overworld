import React, { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Dialog } from "./Dialog";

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
