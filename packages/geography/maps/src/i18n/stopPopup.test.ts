import i18next from "i18next";
import {
  messageWithValue,
  stopPopupContent,
  stopRoutesLine,
} from "./stopPopup";

/** Returns an element's text without invisible formatting characters. */
const visible = (element: Element) =>
  (element.textContent ?? "").replace(/\p{Cf}/gu, "");

describe("a stop popup's route list", () => {
  afterEach(async () => {
    await i18next.changeLanguage("en");
  });

  it("joins the routes inside the catalog's message, isolated and not translated", () => {
    const line = stopRoutesLine([100, 193]);
    expect(line.textContent).toBe("Routes: 100, 193");
    const list = line.querySelector("bdi");
    expect(list?.textContent).toBe("100, 193");
    expect(list?.getAttribute("translate")).toBe("no");
    expect(line.firstChild?.textContent).toBe("Routes: ");
  });

  it("keeps the list whole and in order in a right-to-left language", async () => {
    await i18next.changeLanguage("en-Arab");
    const line = stopRoutesLine([100, 193]);
    const list = line.querySelector("bdi");
    // Only the isolated list has digits, and nothing inside it is reordered.
    expect(list?.textContent).toBe("100, 193");
    expect(list?.textContent).not.toMatch(/\p{Cf}/u);
    expect(visible(line).replace("100, 193", "")).not.toMatch(/[\dA-Za-z]/);
    expect(line.textContent).toMatch(/[\u202E\u061C]/u);
  });

  it("shows as one of the popup's lines", () => {
    const content = stopPopupContent(undefined, [
      "Stop ID: 8343",
      stopRoutesLine([100]),
    ]);
    const lines = [...content.children].map((line) => line.textContent);
    expect(lines).toEqual(["Stop ID: 8343", "Routes: 100"]);
    expect(content.querySelector("bdi")?.textContent).toBe("100");
  });
});

describe("messageWithValue", () => {
  it("isolates each place the message names the value", () => {
    const content = messageWithValue(
      (value) => `${value} to ${value}.`,
      "SW 6th & Madison",
    );
    expect(content.textContent).toBe("SW 6th & Madison to SW 6th & Madison.");
    expect(
      [...content.querySelectorAll('bdi[translate="no"]')].map(
        (bdi) => bdi.textContent,
      ),
    ).toEqual(["SW 6th & Madison", "SW 6th & Madison"]);
  });
});
