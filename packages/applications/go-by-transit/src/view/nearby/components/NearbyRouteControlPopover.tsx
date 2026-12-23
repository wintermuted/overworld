import { Button } from "@wintermuted/ui-react";
import React, {
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import FontAwesome from "react-fontawesome";

/** Props for {@link NearbyRouteControlPopover}. */
interface Props {
  /** The accessible name and tooltip of the toggle button. */
  buttonLabel: string;
  /** The Font Awesome icon name shown on the toggle button. */
  icon: string;
  /**
   * The number of active settings, shown as a badge on the button. No badge
   * is shown when it is left out or `0`.
   */
  activeCount?: number;
  /** Whether the toggle button is disabled. */
  disabled?: boolean;
  /** The accessible name of the popover panel. */
  label: string;
  /** The controls shown in the popover panel. */
  children: React.ReactNode;
}

/** A position in the viewport, in pixels. */
interface Position {
  /** The distance from the left edge of the viewport. */
  left: number;
  /** The distance from the top edge of the viewport. */
  top: number;
}

const viewportPadding = 8;

/**
 * Shows an icon button that opens a popover of route list controls, such as
 * filters or sorting. The popover follows its button in the Tab order, and
 * closes on Escape or when a click or focus moves outside it and its button.
 */
export default function NearbyRouteControlPopover({
  buttonLabel,
  icon,
  activeCount,
  disabled,
  label,
  children,
}: Props) {
  const id = useId();
  const buttonRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [position, setPosition] = useState<Position>();

  useLayoutEffect(() => {
    const button = buttonRef.current;
    const panel = panelRef.current;
    if (!open || !button || !panel) {
      return;
    }

    function updatePosition() {
      const buttonBounds = button.getBoundingClientRect();
      const panelBounds = panel.getBoundingClientRect();
      const below = buttonBounds.bottom + viewportPadding;
      const above = buttonBounds.top - panelBounds.height - viewportPadding;
      const top =
        below + panelBounds.height <= window.innerHeight - viewportPadding
          ? below
          : Math.max(
              viewportPadding,
              Math.min(
                above,
                window.innerHeight - panelBounds.height - viewportPadding,
              ),
            );
      const left = Math.max(
        viewportPadding,
        Math.min(
          buttonBounds.right - panelBounds.width,
          window.innerWidth - panelBounds.width - viewportPadding,
        ),
      );

      setPosition({ left, top });
    }

    updatePosition();
    panel
      .querySelector<HTMLElement>(
        "input:not([disabled]), select:not([disabled]), button:not([disabled])",
      )
      ?.focus();
    window.addEventListener("resize", updatePosition);
    window.addEventListener("scroll", updatePosition, true);
    return () => {
      window.removeEventListener("resize", updatePosition);
      window.removeEventListener("scroll", updatePosition, true);
    };
  }, [open]);

  useEffect(() => {
    if (!open) {
      return;
    }

    function closeOnOutsidePointer(event: PointerEvent) {
      closeIfOutside(event.target);
    }

    function closeOnOutsideClick(event: MouseEvent) {
      closeIfOutside(event.target);
    }

    // Keeps the panel from covering the control that Tab or Shift+Tab moves to.
    function closeOnOutsideFocus(event: FocusEvent) {
      closeIfOutside(event.target);
    }

    function closeIfOutside(target: EventTarget | null) {
      if (
        target instanceof Node &&
        !buttonRef.current?.contains(target) &&
        !panelRef.current?.contains(target)
      ) {
        setOpen(false);
        setPosition(undefined);
      }
    }

    function closeOnEscape(event: KeyboardEvent) {
      if (event.key === "Escape" && !event.defaultPrevented) {
        setOpen(false);
        setPosition(undefined);
        buttonRef.current?.focus();
      }
    }

    document.addEventListener("pointerdown", closeOnOutsidePointer);
    document.addEventListener("click", closeOnOutsideClick);
    document.addEventListener("focusin", closeOnOutsideFocus);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("pointerdown", closeOnOutsidePointer);
      document.removeEventListener("click", closeOnOutsideClick);
      document.removeEventListener("focusin", closeOnOutsideFocus);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [open]);

  function toggle() {
    setOpen(!open);
    setPosition(undefined);
  }

  return (
    <>
      <Button
        ref={buttonRef}
        type="button"
        variant="secondary"
        className="transit-route-control-button"
        aria-label={buttonLabel}
        title={buttonLabel}
        aria-expanded={open}
        aria-controls={id}
        disabled={disabled}
        onClick={toggle}
      >
        <FontAwesome name={icon} aria-hidden="true" />
        {activeCount > 0 && (
          <span className="transit-route-control-count" aria-hidden="true">
            {activeCount}
          </span>
        )}
      </Button>
      {/* Rendered after its button, not in a portal, so Tab moves from the
          panel's last control to the control after the button. */}
      <div
        ref={panelRef}
        id={id}
        className="transit-route-control-popover"
        role="group"
        aria-label={label}
        hidden={!open}
        style={position}
      >
        {children}
      </div>
    </>
  );
}
