import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, test } from "vitest";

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
