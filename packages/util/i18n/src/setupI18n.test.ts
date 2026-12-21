import { createInstance } from "i18next";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { syncDocumentLanguage } from "./documentLanguage";
import { LANGUAGE_STORAGE_KEY, chooseLanguage } from "./languageChoice";
import { addPseudoLocales } from "./pseudo-locale";
import { setupI18n } from "./setupI18n";

const resources = {
  en: { translation: { hello: "Hello" } },
  es: { translation: { hello: "Hola" } },
};

function browserLanguages(languages: string[]) {
  vi.spyOn(window.navigator, "languages", "get").mockReturnValue(languages);
  vi.spyOn(window.navigator, "language", "get").mockReturnValue(languages[0]);
}

function start(withResources = resources) {
  return setupI18n({ resources: withResources }, createInstance());
}

describe("setupI18n", () => {
  beforeEach(() => {
    window.localStorage.clear();
    window.history.replaceState(null, "", "/");
    browserLanguages(["en-US"]);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  test("is ready to translate as soon as it returns", () => {
    expect(start().t("hello")).toBe("Hello");
  });

  test("matches a regional browser language to a shipped language", () => {
    browserLanguages(["es-MX", "en-US"]);
    expect(start().resolvedLanguage).toBe("es");
  });

  test("uses English for a browser language the app doesn't ship", () => {
    browserLanguages(["fr-FR"]);
    expect(start().resolvedLanguage).toBe("en");
  });

  test("prefers ?lng= over the saved language and the browser's", () => {
    window.localStorage.setItem(LANGUAGE_STORAGE_KEY, "en");
    window.history.replaceState(null, "", "/?lng=es");
    expect(start().resolvedLanguage).toBe("es");
  });

  test("prefers the saved language over the browser's", () => {
    window.localStorage.setItem(LANGUAGE_STORAGE_KEY, "es");
    expect(start().resolvedLanguage).toBe("es");
  });

  test("doesn't save a language it detected or changed to", async () => {
    window.history.replaceState(null, "", "/?lng=es");
    const i18n = start();
    await i18n.changeLanguage("en");
    expect(window.localStorage.getItem(LANGUAGE_STORAGE_KEY)).toBeNull();
  });

  test("saves the language the reader chooses", async () => {
    const i18n = start();
    await chooseLanguage(i18n, "es");
    expect(i18n.resolvedLanguage).toBe("es");
    expect(window.localStorage.getItem(LANGUAGE_STORAGE_KEY)).toBe("es");
  });

  test("selects a pseudo-locale with ?lng= when it is loaded", () => {
    window.history.replaceState(null, "", "/?lng=en-Arab");
    const i18n = start(addPseudoLocales(resources));
    expect(i18n.resolvedLanguage).toBe("en-Arab");
    expect(i18n.dir()).toBe("rtl");
    expect(i18n.t("hello")).not.toBe("Hello");
  });
});

describe("syncDocumentLanguage", () => {
  test("sets lang and dir now and whenever the language changes", async () => {
    const i18n = start(addPseudoLocales(resources));
    await i18n.changeLanguage("en");
    const root = document.createElement("html");
    const stop = syncDocumentLanguage(i18n, root);
    expect([root.lang, root.dir]).toEqual(["en", "ltr"]);

    await i18n.changeLanguage("en-Arab");
    expect([root.lang, root.dir]).toEqual(["en-Arab", "rtl"]);

    await i18n.changeLanguage("en-GB");
    expect([root.lang, root.dir]).toEqual(["en", "ltr"]);

    stop();
    await i18n.changeLanguage("en-Arab");
    expect(root.lang).toBe("en");
  });
});
