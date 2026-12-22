import { vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import React from "react";
import { MemoryRouter } from "react-router-dom";
import { TrimetRoute } from "../../../api/trimet/interfaces/types";
import StopRouteListing from "./StopRouteListing";

const route = (id: number, desc: string): TrimetRoute => ({
  route: id,
  desc,
  type: "B",
  dir: [{ dir: 0, desc: `To ${desc}` }],
});

it("lists each route's details without React key warnings", () => {
  const error = vi.spyOn(console, "error").mockImplementation(() => {});
  try {
    render(
      <MemoryRouter>
        <StopRouteListing
          routes={[route(54, "54-Beaverton"), route(56, "56-Scholls")]}
        />
      </MemoryRouter>,
    );
    fireEvent.click(screen.getByRole("button", { name: "Details" }));
    expect(screen.getAllByRole("listitem")).toHaveLength(2);
    expect(screen.getByText("Beaverton")).toBeInTheDocument();
    expect(
      error.mock.calls.filter((call) => String(call[0]).includes('"key"')),
    ).toEqual([]);
  } finally {
    error.mockRestore();
  }
});
