import "i18next";
import type { mapsEn } from "@overworld/maps/i18n";
import type { uiEn } from "@overworld/ui/i18n";
import type en from "./locales/en";

declare module "i18next" {
  interface CustomTypeOptions {
    defaultNS: "translation";
    resources: {
      translation: typeof en;
      ui: typeof uiEn;
      maps: typeof mapsEn;
    };
  }
}
