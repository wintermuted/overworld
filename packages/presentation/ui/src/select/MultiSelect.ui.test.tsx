import { vi } from "vitest";
import i18next from "i18next";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { components, type MenuListProps } from "react-select";
import { MultiSelect, type MultiSelectProps } from "../select";

type Fruit = { label: string; value: string };

// Labels without ASCII letters, so any letter left on the page is
// react-select's own English.
const options: Fruit[] = [
  { label: "Ⓐ", value: "a" },
  { label: "Ⓑ", value: "b" },
];

/** Returns the CSS emotion generated for an element's react-select class. */
function emotionCss(element: Element) {
  const name = Array.from(element.classList).find((c) => c.startsWith("css-"));
  return Array.from(document.styleSheets)
    .flatMap((sheet) => Array.from(sheet.cssRules))
    .map((rule) => rule.cssText)
    .filter((text) => text.startsWith(`.${name}`))
    .join(" ");
}

/** Returns the text react-select's live regions announce. */
function announcements(container: HTMLElement) {
  return Array.from(
    container.querySelectorAll(
      "#aria-selection, #aria-focused, #aria-results, #aria-guidance",
    ),
    (node) => node.textContent,
  ).join(" ");
}

describe("catalog-backed searchable select", () => {
  beforeEach(async () => {
    await i18next.changeLanguage("en-XA");
  });
  afterEach(async () => {
    await i18next.changeLanguage("en");
  });

  it("announces, labels and shows notices from the catalog instead of react-select's English", () => {
    const { container } = render(
      <>
        <label htmlFor="fruit">Ⓕ</label>
        <MultiSelect<Fruit>
          inputId="fruit"
          options={options}
          defaultValue={[options[1]]}
          onChange={vi.fn()}
        />
      </>,
    );
    const input = screen.getByRole("combobox");
    act(() => input.focus());
    expect(announcements(container)).not.toBe("");
    expect(announcements(container)).not.toMatch(/[A-Za-z]/);

    fireEvent.keyDown(input, { key: "ArrowDown" });
    expect(announcements(container)).not.toBe("");
    expect(announcements(container)).not.toMatch(/[A-Za-z]/);

    fireEvent.keyDown(input, { key: "Enter" });
    expect(announcements(container)).not.toMatch(/[A-Za-z]/);

    fireEvent.change(input, { target: { value: "zzz" } });
    expect(container.textContent).not.toMatch(/[A-Za-z]/);

    const removeButtons = container.querySelectorAll("[aria-label]");
    expect(removeButtons.length).toBeGreaterThan(0);
    for (const remove of removeButtons) {
      expect(remove.getAttribute("aria-label")).not.toMatch(/[A-Za-z]/);
    }
  });

  it("shows a placeholder from the catalog", () => {
    const { container } = render(
      <MultiSelect<Fruit> aria-label="Ⓕ" options={options} />,
    );
    expect(container.textContent).not.toBe("");
    expect(container.textContent).not.toMatch(/[A-Za-z]/);
  });

  it("draws group headings and the no-options notice in the muted text color, under the caller's styles", () => {
    const { container, rerender } = render(
      <MultiSelect<Fruit>
        aria-label="Ⓕ"
        menuIsOpen
        options={[{ label: "Ⓖ", options }]}
        styles={{ menu: (base) => ({ ...base, fontSize: "0.875rem" }) }}
      />,
    );
    const muted = /color:\s*var\(--wm-color-text-muted\)/;
    const heading = container.querySelector('[id$="-group-0-heading"]');
    expect(emotionCss(heading)).toMatch(muted);
    const menu = container.querySelector('[id$="-listbox"]').parentElement;
    expect(emotionCss(menu)).toMatch(/font-size:\s*0\.875rem/);

    rerender(<MultiSelect<Fruit> aria-label="Ⓕ" menuIsOpen options={[]} />);
    const notice = container.querySelector('[id$="-listbox"] > div');
    expect(emotionCss(notice)).toMatch(muted);
  });

  it("shows a menu with no options or still loading as its notice, not as an empty list box", () => {
    /** Wraps react-select's menu list, as a caller's custom one might. */
    function CustomMenuList(props: MenuListProps<Fruit, true>) {
      return (
        <div data-testid="custom-menu-list">
          <components.MenuList {...props} />
        </div>
      );
    }
    const select = (props: Partial<MultiSelectProps<Fruit>>) => (
      <>
        <label htmlFor="fruit">Ⓕ</label>
        <MultiSelect<Fruit> inputId="fruit" menuIsOpen {...props} />
      </>
    );
    const { rerender } = render(select({ options }));
    const input = screen.getByRole("combobox");
    const menu = () =>
      document.getElementById(input.getAttribute("aria-controls"));
    expect(menu()).toHaveAttribute("role", "listbox");
    expect(menu()).toHaveAttribute("aria-multiselectable", "true");
    expect(screen.getAllByRole("option")).toHaveLength(2);

    for (const props of [
      { options: [] },
      { options: [], isLoading: true },
      { options: [], components: { MenuList: CustomMenuList } },
    ]) {
      rerender(select(props));
      expect(screen.queryByRole("listbox")).toBeNull();
      expect(menu()).not.toHaveAttribute("role");
      expect(menu()).not.toHaveAttribute("aria-multiselectable");
      expect(menu().textContent).not.toBe("");
    }
    expect(screen.getByTestId("custom-menu-list")).toContainElement(menu());

    rerender(select({ options, components: { MenuList: CustomMenuList } }));
    expect(menu()).toHaveAttribute("role", "listbox");
  });
});
