import { Button, Nav } from "@wintermuted/ui-react";
import React, { useEffect, useId, useRef, useState } from "react";
import FontAwesome from "react-fontawesome";
import { useTranslation } from "react-i18next";
import { Link, useLocation } from "react-router";
import TimeDisplayMenu from "../../../component/time/TimeDisplayMenu";
import GlobalPlacesSearch from "./GlobalPlacesSearch";
import "./MainNavigationMenu.scss";

/** Props for {@link MainNavigationMenu}. */
interface Props {
  /** The number of bookmarked stops. Currently unused. */
  numberOfBookmarks: number;
  /** When arrivals were last loaded. Currently unused. */
  timeOfLastLoad: string;
}

/**
 * Shows the app header, with links to each section, place search and the time
 * display.
 *
 * On small screens the links collapse into a menu, which closes when the route
 * changes or the user presses Escape.
 */
export default function MainNavigationMenu(props: Props) {
  const { t } = useTranslation();
  const { pathname } = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuId = useId();
  const menuButton = useRef<HTMLButtonElement>(null);
  const homeActive = pathname === "/";
  const nearbyActive =
    pathname === "/nearby" || pathname.startsWith("/nearby/");
  const plannerActive =
    pathname === "/planner" || pathname.startsWith("/planner/");
  const linesActive = pathname === "/lines" || pathname.startsWith("/lines/");
  const stopsActive =
    pathname === "/stops" ||
    pathname === "/stop" ||
    pathname.startsWith("/stop/");
  const bookmarksActive =
    pathname === "/bookmarks" || pathname.startsWith("/bookmarks/");

  useEffect(() => setMenuOpen(false), [pathname]);

  function closeMenu() {
    setMenuOpen(false);
  }

  function toggleMenu() {
    setMenuOpen((open) => !open);
  }

  function handleKeyDown(event: React.KeyboardEvent<HTMLElement>) {
    const timeMenu =
      event.currentTarget.querySelector<HTMLDetailsElement>(
        ".transit-time-menu",
      );
    if (event.key === "Escape" && timeMenu?.open) {
      timeMenu.open = false;
      timeMenu.querySelector("summary")?.focus();
      return;
    }
    if (event.key === "Escape" && menuOpen) {
      closeMenu();
      menuButton.current?.focus();
    }
  }

  return (
    <header
      className="wm-docs-topbar transit-app-header"
      onKeyDown={handleKeyDown}
    >
      <div className="wm-docs-topbar-inner transit-header-inner">
        <Link
          to="/"
          className="wm-docs-topbar-brand transit-brand"
          onClick={closeMenu}
        >
          <img
            src={`${process.env.PUBLIC_URL || ""}/overworld-icon.svg`}
            className="transit-brand-icon"
            alt=""
            width={32}
            height={32}
          />
          <span className="transit-brand-name">{t("app.name")}</span>
        </Link>
        <Button
          ref={menuButton}
          className="wm-docs-topbar-toggle transit-nav-toggle"
          variant="ghost"
          aria-label={menuOpen ? t("nav.closeMenu") : t("nav.menu")}
          aria-expanded={menuOpen}
          aria-controls={menuId}
          onClick={toggleMenu}
        >
          <FontAwesome name={menuOpen ? "times" : "bars"} aria-hidden="true" />
          <span className="transit-nav-toggle-label">
            {menuOpen ? t("nav.close") : t("nav.menu")}
          </span>
        </Button>
        <div
          id={menuId}
          className={`transit-navigation-content${menuOpen ? " is-open" : ""}`}
        >
          <Nav
            className="wm-docs-topbar-nav transit-primary-nav"
            aria-label={t("nav.label")}
          >
            <Link
              to="/"
              className={`wm-docs-topbar-link-devdocs${
                homeActive ? " is-active" : ""
              }`}
              aria-current={homeActive ? "page" : undefined}
              onClick={closeMenu}
            >
              <FontAwesome name="home" fixedWidth={true} aria-hidden="true" />
              {t("nav.home")}
            </Link>
            <Link
              to="/nearby"
              className={`wm-docs-topbar-link-devdocs${
                nearbyActive ? " is-active" : ""
              }`}
              aria-current={nearbyActive ? "page" : undefined}
              onClick={closeMenu}
            >
              <FontAwesome
                name="location-arrow"
                fixedWidth
                aria-hidden="true"
              />
              {t("nav.nearby")}
            </Link>
            <Link
              to="/planner"
              className={`wm-docs-topbar-link-devdocs${
                plannerActive ? " is-active" : ""
              }`}
              aria-current={plannerActive ? "page" : undefined}
              onClick={closeMenu}
            >
              <FontAwesome
                name="exchange"
                fixedWidth={true}
                aria-hidden="true"
              />
              {t("nav.planner")}
            </Link>
            <Link
              to="/stops"
              className={`wm-docs-topbar-link-devdocs${
                stopsActive ? " is-active" : ""
              }`}
              aria-current={stopsActive ? "page" : undefined}
              onClick={closeMenu}
            >
              <FontAwesome
                name="map-marker"
                fixedWidth={true}
                aria-hidden="true"
              />
              {t("nav.stops")}
            </Link>
            <Link
              to="/lines/all"
              className={`wm-docs-topbar-link-devdocs${
                linesActive ? " is-active" : ""
              }`}
              aria-current={linesActive ? "page" : undefined}
              onClick={closeMenu}
            >
              <FontAwesome name="train" fixedWidth={true} aria-hidden="true" />
              {t("nav.lines")}
            </Link>
            <Link
              to="/bookmarks"
              className={`wm-docs-topbar-link-devdocs${
                bookmarksActive ? " is-active" : ""
              }`}
              aria-current={bookmarksActive ? "page" : undefined}
              onClick={closeMenu}
            >
              <FontAwesome
                name="bookmark"
                fixedWidth={true}
                aria-hidden="true"
              />
              {t("nav.bookmarks")}
            </Link>
          </Nav>
        </div>
        <GlobalPlacesSearch />
        <TimeDisplayMenu />
      </div>
    </header>
  );
}
