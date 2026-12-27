import React, {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { isolate } from "@overworld/i18n";
import { UserText } from "@overworld/ui";
import { Trans, useTranslation } from "react-i18next";

/** The pages with a title of their own, by their key under `pageTitle.pages`. */
export type PageTitleKey =
  | "home"
  | "stops"
  | "planner"
  | "nearby"
  | "nearbyPlanner"
  | "nearbyPlaces"
  | "nearbyPlace"
  | "nearbyRoutes"
  | "nearbyDirections"
  | "nearbyTripTimes"
  | "nearbyTripDetails"
  | "nearbyStops"
  | "stop"
  | "route"
  | "previousHome"
  | "lines"
  | "allLines"
  | "maxLines"
  | "streetcarLines"
  | "busLines"
  | "wes"
  | "line"
  | "bookmarks"
  | "notFound";

/**
 * The pages titled by the name of what they show once it loads: a stop, a
 * line or a place. A stop's title also keeps its ID.
 */
const NAMED_PAGES = new Set<PageTitleKey>(["stop", "line", "nearbyPlace"]);

/** The name of the stop, line or place the current page shows. */
const PageNameContext = createContext<string | undefined>(undefined);

/** Called by a page with the name of what it shows. */
const SetPageNameContext = createContext<(name: string | undefined) => void>(
  () => undefined,
);

/** Props for {@link PageTitleProvider}. */
interface PageTitleProviderProps {
  /** The app, including the {@link PageTitle} and the pages. */
  children: ReactNode;
}

/**
 * Passes the name a page gives with {@link usePageName} to its
 * {@link PageTitle}.
 */
export function PageTitleProvider({ children }: PageTitleProviderProps) {
  const [name, setName] = useState<string>();
  return (
    <SetPageNameContext.Provider value={setName}>
      <PageNameContext.Provider value={name}>
        {children}
      </PageNameContext.Provider>
    </SetPageNameContext.Provider>
  );
}

/**
 * Puts the name of the stop, line or place a page shows in its title, until
 * the page closes.
 *
 * @param name - The name, or `undefined` while it loads, which keeps the
 *   page's general title.
 */
export function usePageName(name: string | undefined) {
  const setName = useContext(SetPageNameContext);
  useEffect(() => {
    setName(name);
    return () => setName(undefined);
  }, [name, setName]);
}

/** Props for {@link PageTitle}. */
interface PageTitleProps {
  /** Which page is showing. */
  page: PageTitleKey;
  /** The stop, route or line ID in the URL, for the pages that have one. */
  id?: string;
  /** The service brand a lines page is titled with, such as `MAX`. */
  brand?: string;
}

/**
 * Titles the document with the page's name and then the app's, in the active
 * language, and again whenever either changes. Isolates each value in the
 * title, such as a stop's name and ID, because the browser draws the title as
 * plain text. Shows the page's name as its only level-one heading, which only
 * screen readers announce, so every page has one main heading however its
 * visible headings start.
 */
export function PageTitle({ page, id, brand }: PageTitleProps) {
  const { t } = useTranslation();
  const name = useContext(PageNameContext);
  const isolated = {
    id: id === undefined ? undefined : isolate(id),
    brand: brand === undefined ? undefined : isolate(brand),
  };
  let pageName: string;
  let heading: ReactNode;
  if (page === "stop" && name) {
    pageName = t("pageTitle.pages.namedStop", {
      name: isolate(name),
      id: isolated.id,
    });
    heading = (
      <Trans
        t={t}
        i18nKey="pageTitle.headings.namedStop"
        values={{ name, id }}
        components={{ name: <UserText /> }}
      />
    );
  } else if (NAMED_PAGES.has(page) && name) {
    pageName = isolate(name);
    heading = <UserText>{name}</UserText>;
  } else if (page === "maxLines" || page === "wes") {
    pageName = t(`pageTitle.pages.${page}`, { brand: isolated.brand });
    heading = (
      <Trans
        t={t}
        i18nKey={`pageTitle.headings.${page}`}
        values={{ brand }}
        components={{ brand: <span translate="no" /> }}
      />
    );
  } else {
    pageName = t(`pageTitle.pages.${page}`, isolated);
    heading = t(`pageTitle.pages.${page}`, { id, brand });
  }
  const title = t("pageTitle.format", { page: pageName });

  useEffect(() => {
    document.title = title;
  }, [title]);

  return <h1 className="wm-sr-only">{heading}</h1>;
}
