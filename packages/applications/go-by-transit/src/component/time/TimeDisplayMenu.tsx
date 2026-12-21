import React, { useEffect, useRef, useState } from "react";
import FontAwesome from "react-fontawesome";
import { Trans, useTranslation } from "react-i18next";
import { useLocation } from "react-router-dom";
import { TimeDisplaySettings, useTimeDisplay } from "@overworld/ui";

/**
 * Shows the current time, updated every 30 seconds, as a menu button that
 * opens the time display settings. The menu closes on navigation and on clicks
 * outside it.
 */
export default function TimeDisplayMenu() {
  const { t } = useTranslation();
  const { formatTime } = useTimeDisplay();
  const { pathname } = useLocation();
  const [now, setNow] = useState(() => Date.now());
  const menuRef = useRef<HTMLDetailsElement>(null);
  const currentTime = formatTime(now);

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 30_000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    if (menuRef.current) {
      menuRef.current.open = false;
    }
  }, [pathname]);

  useEffect(() => {
    function closeOnOutsideClick(event: PointerEvent) {
      if (
        menuRef.current?.open &&
        !menuRef.current.contains(event.target as Node)
      ) {
        menuRef.current.open = false;
      }
    }

    document.addEventListener("pointerdown", closeOnOutsideClick);
    return () =>
      document.removeEventListener("pointerdown", closeOnOutsideClick);
  }, []);

  return (
    <details className="transit-time-menu" ref={menuRef}>
      <summary>
        <FontAwesome name="clock-o" aria-hidden="true" />
        <Trans
          t={t}
          i18nKey="nav.timeSettings"
          values={{ time: currentTime }}
          components={{
            hidden: <span className="wm-sr-only" />,
            time: (
              <time dateTime={new Date(now).toISOString()} translate="no" />
            ),
          }}
        />
      </summary>
      <div className="transit-time-menu-popover">
        <TimeDisplaySettings />
      </div>
    </details>
  );
}
