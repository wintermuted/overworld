import { vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import React from "react";
import BookmarksInSectionSelector from "./BookmarksInSectionSelector";

it("provides a labeled bookmark picker even with no bookmarks", () => {
  render(
    <BookmarksInSectionSelector
      bookmarksInSection={undefined}
      allBookmarks={undefined}
      onChange={vi.fn()}
    />,
  );
  expect(
    screen.getByRole("combobox", { name: "Stops in this bookmark section" }),
  ).toBeInTheDocument();
});

it("selects a stop through the picker and forwards the selection", async () => {
  const onChange = vi.fn();
  render(
    <BookmarksInSectionSelector
      bookmarksInSection={[]}
      allBookmarks={[{ locid: 123, desc: "Main Street", dir: "N" }]}
      onChange={onChange}
    />,
  );
  const user = userEvent.setup();
  await user.click(
    screen.getByRole("combobox", { name: "Stops in this bookmark section" }),
  );
  await user.click(screen.getByRole("option", { name: /Main Street/ }));
  expect(onChange).toHaveBeenCalledWith(
    [expect.objectContaining({ value: 123 })],
    expect.objectContaining({
      action: "select-option",
      option: expect.objectContaining({ value: 123 }),
    }),
  );
});

it("follows changes to the section's stops made outside the picker", () => {
  const main = { locid: 123, desc: "Main Street", dir: "N" };
  const oak = { locid: 456, desc: "Oak Street", dir: "S" };
  const picker = (bookmarksInSection: (typeof main)[]) => (
    <BookmarksInSectionSelector
      bookmarksInSection={bookmarksInSection}
      allBookmarks={[main, oak]}
      onChange={vi.fn()}
    />
  );
  const { rerender } = render(picker([main, oak]));
  expect(screen.getByText("123: Main Street")).toBeInTheDocument();

  rerender(picker([oak]));
  expect(screen.queryByText("123: Main Street")).not.toBeInTheDocument();
  expect(screen.getByText("456: Oak Street")).toBeInTheDocument();
});

it("offers a stop that was saved with only an id", async () => {
  const onChange = vi.fn();
  render(
    <BookmarksInSectionSelector
      bookmarksInSection={[]}
      allBookmarks={[{ id: 123, desc: "Main Street", dir: "N" }]}
      onChange={onChange}
    />,
  );
  const user = userEvent.setup();
  await user.click(
    screen.getByRole("combobox", { name: "Stops in this bookmark section" }),
  );
  await user.click(screen.getByRole("option", { name: "123: Main Street" }));
  expect(onChange).toHaveBeenCalledWith(
    [expect.objectContaining({ value: 123 })],
    expect.anything(),
  );
});
