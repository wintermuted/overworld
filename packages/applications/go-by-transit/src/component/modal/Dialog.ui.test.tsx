import { vi } from "vitest";
import React, { act } from "react";
import { createRoot, Root } from "react-dom/client";
import i18n from "../../i18n/config";
import { Dialog } from "./Dialog";

describe("catalog-backed dialog", () => {
  let container: HTMLDivElement;
  let root: Root;

  beforeEach(() => {
    container = document.createElement("div");
    document.body.appendChild(container);
    root = createRoot(container);
  });

  afterEach(async () => {
    act(() => root.unmount());
    container.remove();
    await i18n.changeLanguage("en");
  });

  it.each([
    ["en", true],
    ["en-XA", false],
    ["en-Arab", false],
  ])(
    "takes its close button's text and name from the catalog in %s",
    async (language, english) => {
      await i18n.changeLanguage(language);
      const onClose = vi.fn();
      act(() =>
        root.render(
          <Dialog open onClose={onClose} title="Title">
            <p>Body</p>
          </Dialog>,
        ),
      );
      const close = document.querySelector<HTMLButtonElement>(
        "dialog header button",
      );
      expect(close.textContent).toBe(i18n.t("dialog.close"));
      expect(close.getAttribute("aria-label")).toBe(
        i18n.t("dialog.closeLabel"),
      );
      expect(close.textContent === "Close").toBe(english);
      expect(close.getAttribute("aria-label") === "Close dialog").toBe(english);
      act(() => close.click());
      expect(onClose).toHaveBeenCalledTimes(1);
    },
  );

  it("shows a close action passed in instead of its own", () => {
    act(() =>
      root.render(
        <Dialog
          open
          onClose={vi.fn()}
          title="Title"
          closeAction={<button type="button">Done</button>}
        >
          <p>Body</p>
        </Dialog>,
      ),
    );
    const buttons = document.querySelectorAll("dialog header button");
    expect(Array.from(buttons, (button) => button.textContent)).toEqual([
      "Done",
    ]);
  });
});
