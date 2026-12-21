import type { Preview } from "@storybook/react-vite";
import { withThemeByDataAttribute } from "@storybook/addon-themes";
import { TimeDisplayProvider } from "@overworld/ui";
import { useEffect } from "react";
import i18n from "./i18n";
import "@wintermuted/ui-theme/index.css";
import "font-awesome/css/font-awesome.css";
import "@overworld/ui/directional-icons.css";

const preview: Preview = {
  globalTypes: {
    locale: {
      description: "Language the components are shown in",
      toolbar: {
        icon: "globe",
        dynamicTitle: true,
        items: [
          { value: "en", title: "English" },
          { value: "en-XA", title: "Pseudo-locale (long text)" },
          { value: "en-Arab", title: "Pseudo-locale (right-to-left)" },
        ],
      },
    },
  },
  initialGlobals: { locale: "en" },
  tags: ["autodocs"],
  decorators: [
    withThemeByDataAttribute({
      themes: { Light: "light", Dark: "dark" },
      defaultTheme: "Light",
      attributeName: "data-theme",
    }),
    (Story, { globals }) => {
      const locale = typeof globals.locale === "string" ? globals.locale : "en";
      useEffect(() => {
        void i18n.changeLanguage(locale);
      }, [locale]);
      return (
        <TimeDisplayProvider>
          <Story />
        </TimeDisplayProvider>
      );
    },
  ],
  parameters: {
    layout: "padded",
    controls: {
      matchers: { color: /(background|color)$/i, date: /Date$/i },
    },
    a11y: {
      test: "error",
      options: {
        runOnly: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"],
      },
    },
    options: {
      storySort: {
        order: ["Transit", "Time", "Alerts", "Search"],
      },
    },
  },
};

export default preview;
