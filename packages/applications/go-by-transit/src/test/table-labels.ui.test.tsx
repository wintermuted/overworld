import { vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { Table } from "@wintermuted/ui-react";

// The test setup makes a responsive Table without an aria-label throw, because
// @wintermuted/ui-react would name its scroll region in English.
describe("responsive tables", () => {
  it("must be given a label, so wintermuted-ui's English one never shows", () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    expect(() =>
      render(
        <Table responsive>
          <tbody />
        </Table>,
      ),
    ).toThrow("Give every responsive Table an aria-label from the catalog.");
    render(
      <Table responsive aria-label="Departures">
        <tbody />
      </Table>,
    );
    expect(
      screen.getByRole("region", { name: "Departures" }),
    ).toBeInTheDocument();
  });
});
