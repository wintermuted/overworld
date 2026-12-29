import { act, render, screen, within } from "@testing-library/react";
import React from "react";
import { MemoryRouter } from "react-router";
import { afterEach, expect, it } from "vitest";
import i18n from "../../i18n/config";
import MovedNotice from "./MovedNotice";

const TO = "https://go-by-transit.jnyeholt.io/";

/** Renders the notice inside a router, as the app does. */
function renderNotice(props: React.ComponentProps<typeof MovedNotice> = {}) {
  return render(
    <MemoryRouter>
      <MovedNotice {...props} />
    </MemoryRouter>,
  );
}

afterEach(async () => {
  await act(() => i18n.changeLanguage("en"));
});

it("shows nothing in a build without the moved settings", () => {
  const { container } = renderNotice();
  expect(container).toBeEmptyDOMElement();
});

it("says the app has moved and links to the new address and to backing up here", () => {
  renderNotice({ to: TO, until: "2027-03-29" });
  const notice = screen.getByRole("region", {
    name: "Go By Transit has moved",
  });
  // The tests run in America/Los_Angeles, where midnight UTC on March 29 is still March 28.
  expect(notice).toHaveTextContent(
    "Go By Transit has moved to go-by-transit.jnyeholt.io. Your bookmarks, saved places and settings stay in this browser, at this address. To keep them, back them up here and restore them at the new address. This address stops serving the app on March 29, 2027.",
  );
  const address = within(notice).getByRole("link", {
    name: "go-by-transit.jnyeholt.io",
  });
  expect(address).toHaveAttribute("href", TO);
  expect(address.querySelector("bdi")).toHaveAttribute("translate", "no");
  expect(
    within(notice).getByRole("link", { name: "back them up here" }),
  ).toHaveAttribute("href", "/bookmarks#backup");
});

it("translates the notice but not the address", async () => {
  await act(() => i18n.changeLanguage("en-Arab"));
  renderNotice({ to: TO, until: "2027-03-29" });
  const notice = screen.getByRole("region");
  expect(notice).not.toHaveTextContent("has moved to");
  const address = within(notice).getAllByRole("link")[0];
  expect(address).toHaveAttribute("href", TO);
  // The pseudo-locale marks interpolated values with invisible tags, but doesn't mirror them.
  const text = address.querySelector("bdi")?.textContent;
  expect(text).toContain("go-by-transit.jnyeholt.io");
  expect(text).not.toMatch(/[\u202a-\u202e\u061c]/);
});
