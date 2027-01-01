import { vi } from "vitest";
import { ThemeProvider } from "@wintermuted/ui-react";
import React, { act } from "react";
import { createRoot, Root } from "react-dom/client";
import AppFooter from "../component/footer/AppFooter";
import { FeatureFlagsProvider } from "../component/feature-flags/FeatureFlags";
import i18n from "../i18n/config";

describe("App switcher integration", () => {
  let container: HTMLDivElement;
  let root: Root;
  const originalMatchMedia = window.matchMedia;

  beforeEach(() => {
    localStorage.clear();
    window.matchMedia = (media) => ({
      media,
      matches: false,
      onchange: null,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      addListener: vi.fn(),
      removeListener: vi.fn(),
      dispatchEvent: () => false,
    });
    container = document.createElement("div");
    document.body.appendChild(container);
    root = createRoot(container);
  });

  afterEach(() => {
    act(() => root.unmount());
    container.remove();
    localStorage.clear();
    document.documentElement.removeAttribute("data-theme");
    window.matchMedia = originalMatchMedia;
  });

  it.each(["en", "en-XA", "en-Arab"])(
    "places the live app switcher first and localizes its label in %s",
    async (language) => {
      await i18n.changeLanguage(language);
      try {
        act(() =>
          root.render(
            <ThemeProvider>
              <FeatureFlagsProvider>
                <AppFooter />
              </FeatureFlagsProvider>
            </ThemeProvider>,
          ),
        );
        const links = container.querySelector(".transit-footer-links");
        const switcher = links.querySelector("wm-app-switcher");
        expect(links.firstElementChild).toBe(switcher);
        expect(switcher.getAttribute("label")).toBe(i18n.t("footer.apps"));
        expect(switcher.hasAttribute("built-in-only")).toBe(false);
      } finally {
        await i18n.changeLanguage("en");
      }
    },
  );
});
