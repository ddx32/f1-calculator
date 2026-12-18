import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, test, vi } from "vitest";

import { StandingsTower, TowerRow } from "./StandingsTower";

const rows: TowerRow[] = Array.from({ length: 7 }, (_, i) => ({
  id: `driver-${i}`,
  position: i + 1,
  name: `Driver ${i + 1}`,
  accent: "#4E4E4E",
  points: 100 - i * 10,
}));

const bodyRows = () =>
  within(screen.getByRole("table")).getAllByRole("row").slice(1);

test("shows the top 5 and expands to the full list", async () => {
  const user = userEvent.setup();
  render(
    <StandingsTower
      title="Drivers"
      noun="drivers"
      nameHeader="Driver"
      rows={rows}
    />,
  );

  expect(bodyRows()).toHaveLength(5);
  const toggle = screen.getByRole("button", { name: "Show all 7 drivers" });
  expect(toggle.getAttribute("aria-expanded")).toBe("false");

  await user.click(toggle);
  expect(bodyRows()).toHaveLength(7);
  expect(toggle.getAttribute("aria-expanded")).toBe("true");
  expect(toggle.textContent).toBe("Show top 5");

  await user.click(toggle);
  expect(bodyRows()).toHaveLength(5);
});

test("has no toggle when everything fits", () => {
  render(
    <StandingsTower
      title="Teams"
      noun="teams"
      nameHeader="Team"
      rows={rows.slice(0, 3)}
    />,
  );

  expect(bodyRows()).toHaveLength(3);
  expect(screen.queryByRole("button")).toBeNull();
});

test("slides reordered rows from their old position", () => {
  const animate = vi.fn();
  HTMLElement.prototype.animate = animate;
  // jsdom has no layout: place each row by its index.
  vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(
    function (this: HTMLElement) {
      const index = this.parentElement
        ? Array.from(this.parentElement.children).indexOf(this)
        : 0;
      return DOMRect.fromRect({ y: this.tagName === "TR" ? index * 40 : 0 });
    },
  );
  const props = { title: "Drivers", noun: "drivers", nameHeader: "Driver" };
  const { rerender } = render(
    <StandingsTower {...props} rows={rows.slice(0, 3)} />,
  );
  expect(animate).not.toHaveBeenCalled();

  // Driver 3 overtakes driver 2.
  const [a, b, c] = rows;
  rerender(
    <StandingsTower
      {...props}
      rows={[a, { ...c, position: 2 }, { ...b, position: 3 }]}
    />,
  );

  const slides = animate.mock.calls.map(
    ([keyframes]) => keyframes.transform?.[0],
  );
  expect(slides).toEqual(["translateY(40px)", "translateY(-40px)"]);
  delete (HTMLElement.prototype as Partial<HTMLElement>).animate;
});
