import "@testing-library/jest-dom/vitest";
import { afterEach, vi } from "vitest";
import { cleanup } from "@testing-library/react";
import { TextDecoder, TextEncoder } from "util";
// Components read their text from the English catalog, as in the app.
import "../i18n/config";

// A responsive Table without an aria-label names its scroll region with
// @wintermuted/ui-react's English "Scrollable table", which no catalog can
// translate. Fail any test that renders one without a label.
vi.mock("@wintermuted/ui-react", async (importOriginal) => {
  const actual = await importOriginal();
  const { createElement, forwardRef } = await import("react");
  return {
    ...actual,
    Table: forwardRef(function Table(props, ref) {
      if (props.responsive && !props["aria-label"]) {
        throw new Error(
          "Give every responsive Table an aria-label from the catalog.",
        );
      }
      return createElement(actual.Table, { ...props, ref });
    }),
  };
});

global.IS_REACT_ACT_ENVIRONMENT = true;
global.TextDecoder = TextDecoder;
global.TextEncoder = TextEncoder;
window.URL.createObjectURL = vi.fn();
afterEach(cleanup);

// JSDOM has no native dialog lifecycle; browser checks cover modality and focus.
if (!HTMLDialogElement.prototype.showModal) {
  HTMLDialogElement.prototype.showModal = function () {
    this.setAttribute("open", "");
  };
}
if (!HTMLDialogElement.prototype.close) {
  HTMLDialogElement.prototype.close = function () {
    this.removeAttribute("open");
    this.dispatchEvent(new Event("close"));
  };
}
