import {
  act,
  render as renderInPage,
  screen,
  waitFor,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import React, { type ReactElement } from "react";
import { Link, MemoryRouter } from "react-router";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import BackupRestore, { RESTORED_BACKUP_KEY } from "./BackupRestore";

const STOP = {
  id: 8334,
  locid: 8334,
  desc: "Pioneer Square South MAX Station",
};

/** Returns a backup file the reader might choose. */
function backupFile(changes: Record<string, unknown> = {}, name = "b.json") {
  const backup = {
    app: "overworld",
    schemaVersion: 1,
    exportedAt: "2026-12-28T18:30:00.000Z",
    data: {
      BOOKMARKS: { 8334: STOP },
      SAVED_PLACES_V1: [{ id: "portland:park:1", name: "Alpha Park" }],
      TIME_FORMAT: { format: "24h" },
      "wintermuted:theme": "dark",
    },
    ...changes,
  };
  return new File([JSON.stringify(backup)], name, {
    type: "application/json",
  });
}

/** Renders the section on the Bookmarks page, or at another address such as `/bookmarks#backup`. */
function render(ui: ReactElement, address = "/bookmarks") {
  return renderInPage(ui, {
    wrapper: ({ children }) => (
      <MemoryRouter initialEntries={[address]}>{children}</MemoryRouter>
    ),
  });
}

/** Chooses a file in the section's file picker. */
async function choose(file: File) {
  const input = document.querySelector<HTMLInputElement>("input[type=file]")!;
  await userEvent.setup().upload(input, file);
}

beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
  URL.revokeObjectURL = vi.fn();
});
afterEach(() => vi.restoreAllMocks());

it("downloads everything saved as a dated backup file", async () => {
  localStorage.setItem("BOOKMARKS", JSON.stringify({ 8334: STOP }));
  localStorage.setItem("language", "en");
  let saved: Blob | undefined;
  vi.mocked(URL.createObjectURL).mockImplementation((blob) => {
    saved = blob as Blob;
    return "blob:backup";
  });
  const click = vi
    .spyOn(HTMLAnchorElement.prototype, "click")
    .mockImplementation(() => undefined);
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date("2026-12-28T18:30:00Z"));

  render(<BackupRestore />);
  await userEvent
    .setup()
    .click(screen.getByRole("button", { name: "Back up all data" }));
  vi.useRealTimers();

  const link = click.mock.contexts[0] as HTMLAnchorElement;
  expect(link.download).toBe("overworld-backup-2026-12-28.json");
  expect(link.href).toBe("blob:backup");
  expect(JSON.parse(await saved!.text())).toEqual({
    app: "overworld",
    schemaVersion: 1,
    exportedAt: "2026-12-28T18:30:00.000Z",
    data: { BOOKMARKS: { 8334: STOP }, language: "en" },
  });
  expect(screen.getByRole("status")).toHaveTextContent(
    "Your backup is downloading as overworld-backup-2026-12-28.json.",
  );
  expect(screen.getByText("overworld-backup-2026-12-28.json").tagName).toBe(
    "BDI",
  );
});

it("replaces saved data only after the reader reviews the backup, then reloads", async () => {
  localStorage.setItem("TIMEZONE", JSON.stringify({ timezone: "utc" }));
  const reload = vi.fn();
  render(<BackupRestore reload={reload} />);

  await choose(backupFile());

  const heading = await screen.findByRole("heading", {
    name: "Replace your saved data?",
  });
  await waitFor(() => expect(heading).toHaveFocus());
  expect(
    screen.getByText("This backup was made on Dec 28, 2026. It has:"),
  ).toBeInTheDocument();
  expect(
    screen.getAllByRole("listitem").map((item) => item.textContent),
  ).toEqual([
    "1 bookmarked stop",
    "1 saved place",
    "Settings: clock and theme",
  ]);
  expect(localStorage.getItem("BOOKMARKS")).toBeNull();

  await userEvent
    .setup()
    .click(screen.getByRole("button", { name: "Replace my data" }));

  expect(reload).toHaveBeenCalledTimes(1);
  expect(JSON.parse(localStorage.getItem("BOOKMARKS")!)).toEqual({
    8334: STOP,
  });
  expect(localStorage.getItem("wintermuted:theme")).toBe("dark");
  expect(localStorage.getItem("TIMEZONE")).toBeNull();
  expect(sessionStorage.getItem(RESTORED_BACKUP_KEY)).toBe(
    "2026-12-28T18:30:00.000Z",
  );
});

it("says which backup was restored after the reload, once", async () => {
  sessionStorage.setItem(RESTORED_BACKUP_KEY, "2026-12-28T18:30:00.000Z");
  const { unmount } = render(<BackupRestore />);

  const status = screen.getByRole("status");
  expect(status).toHaveTextContent("Restored the backup made on Dec 28, 2026.");
  await waitFor(() => expect(status).toHaveFocus());
  expect(sessionStorage.getItem(RESTORED_BACKUP_KEY)).toBeNull();

  unmount();
  render(<BackupRestore />);
  expect(screen.getByRole("status")).toBeEmptyDOMElement();
});

it("keeps saved data and returns focus when the reader cancels", async () => {
  localStorage.setItem("BOOKMARKS", JSON.stringify({ 1: { id: 1 } }));
  const reload = vi.fn();
  render(<BackupRestore reload={reload} />);

  await choose(backupFile());
  await userEvent
    .setup()
    .click(await screen.findByRole("button", { name: "Cancel" }));

  expect(screen.queryByRole("heading", { level: 3 })).not.toBeInTheDocument();
  expect(
    screen.getByRole("button", { name: "Restore from backup" }),
  ).toHaveFocus();
  expect(localStorage.getItem("BOOKMARKS")).toBe(
    JSON.stringify({ 1: { id: 1 } }),
  );
  expect(reload).not.toHaveBeenCalled();
});

it.each([
  [
    "another app's backup, naming the app",
    backupFile({ app: "#2 sub-killer" }),
    "This backup was made by #2 sub-killer, not Go By Transit, so it can't be restored here. Your data is unchanged.",
  ],
  [
    "a backup from a newer version",
    backupFile({ schemaVersion: 2 }),
    "This backup was made by a newer version of Go By Transit, so it can't be restored here. Your data is unchanged.",
  ],
  [
    "a file that isn't a backup",
    new File(["not json"], "notes.json"),
    "This file isn't a Go By Transit backup, so nothing was restored. Your data is unchanged.",
  ],
])("refuses %s and changes nothing", async (_, file, message) => {
  localStorage.setItem("BOOKMARKS", JSON.stringify({ 1: { id: 1 } }));
  const saved = { ...localStorage };
  render(<BackupRestore reload={vi.fn()} />);

  await choose(file);

  expect(await screen.findByRole("alert")).toHaveTextContent(message);
  expect(screen.queryByRole("heading", { level: 3 })).not.toBeInTheDocument();
  expect({ ...localStorage }).toEqual(saved);
});

it("isolates another app's name, so a right-to-left message keeps it whole", async () => {
  render(<BackupRestore />);
  await act(() => choose(backupFile({ app: "#2 sub-killer" })));
  const app = await screen.findByText("#2 sub-killer");
  expect(app.tagName).toBe("BDI");
  expect(app).toHaveAttribute("translate", "no");
});

it("takes focus when opened from a link to #backup, such as the moved notice's", () => {
  render(<BackupRestore />, "/bookmarks#backup");
  expect(
    screen.getByRole("region", { name: "Back up and restore" }),
  ).toHaveFocus();
});

it("takes focus when a link to #backup is followed on the Bookmarks page", async () => {
  render(
    <>
      <Link to="/bookmarks#backup">back them up here</Link>
      <BackupRestore />
    </>,
  );
  const section = screen.getByRole("region", { name: "Back up and restore" });
  expect(section).not.toHaveFocus();
  const user = userEvent.setup();
  await user.click(screen.getByRole("link", { name: "back them up here" }));
  expect(section).toHaveFocus();
  await user.click(document.body);
  await user.click(screen.getByRole("link", { name: "back them up here" }));
  expect(section).toHaveFocus();
});
