import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import React from "react";
import CollapsiblePane from "./CollapsiblePane";

it("shows and hides its contents from a button in its header", async () => {
  const user = userEvent.setup();
  render(
    <CollapsiblePane title="Schedule" className="pane">
      <p>Service details</p>
    </CollapsiblePane>,
  );
  const toggle = screen.getByRole("button", { name: "Schedule" });
  const contents = document.getElementById(
    toggle.getAttribute("aria-controls"),
  );

  expect(toggle).toHaveAttribute("aria-expanded", "true");
  expect(contents).toContainElement(screen.getByText("Service details"));
  expect(contents).toBeVisible();

  await user.click(toggle);
  expect(toggle).toHaveAttribute("aria-expanded", "false");
  expect(contents).not.toBeVisible();

  toggle.focus();
  await user.keyboard("{Enter}");
  expect(toggle).toHaveAttribute("aria-expanded", "true");
  expect(contents).toBeVisible();

  await user.keyboard(" ");
  expect(toggle).toHaveAttribute("aria-expanded", "false");
  expect(contents).not.toBeVisible();
});

it("starts closed when asked to", () => {
  render(
    <CollapsiblePane title="Schedule" className="pane" open={false}>
      <p>Service details</p>
    </CollapsiblePane>,
  );

  expect(screen.getByRole("button", { name: "Schedule" })).toHaveAttribute(
    "aria-expanded",
    "false",
  );
  expect(screen.getByText("Service details")).not.toBeVisible();
});
