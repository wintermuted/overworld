import type { DetailedHTMLProps, HTMLAttributes } from "react";

declare module "react" {
  namespace JSX {
    interface IntrinsicElements {
      "wm-app-switcher": DetailedHTMLProps<
        HTMLAttributes<HTMLElement>,
        HTMLElement
      > & { label: string };
    }
  }
}
