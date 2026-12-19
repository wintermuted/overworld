import type { ReactNode } from "react";

/** The loading and refresh state shared by the alert cards. */
export interface AlertFeedState {
  /** Whether alerts are being loaded or refreshed. */
  loading: boolean;
  /** Whether the last load or refresh failed. */
  error: boolean;
  /** Called when the user asks to reload the alerts. */
  onRefresh: () => void;
  /** Content shown in place of the alerts while the first load is running. */
  loadingContent: ReactNode;
}
