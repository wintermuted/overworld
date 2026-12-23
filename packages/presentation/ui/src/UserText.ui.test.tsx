import { render, screen } from "@testing-library/react";
import { UserText } from "./index";

describe("UserText", () => {
  it("keeps data out of translation and lets it set its own direction", () => {
    render(
      <UserText className="route-name" title="Portland Streetcar - NS Line">
        Portland Streetcar - NS Line
      </UserText>,
    );
    const name = screen.getByText("Portland Streetcar - NS Line");
    expect(name.tagName).toBe("SPAN");
    expect(name).toHaveAttribute("dir", "auto");
    expect(name).toHaveAttribute("translate", "no");
    expect(name).toHaveAttribute("title", "Portland Streetcar - NS Line");
    expect(name).toHaveClass("user-text", "route-name");
  });
});
