import { render, screen } from "@testing-library/react";
import { expect, test, vi } from "vitest";

import { ErrorBoundary } from "./ErrorBoundary";

test("shows a message with a reload button when rendering fails", () => {
  // React logs the error it caught.
  vi.spyOn(console, "error").mockImplementation(() => {});
  const Broken = () => {
    throw new Error("render failed");
  };
  render(
    <ErrorBoundary>
      <Broken />
    </ErrorBoundary>,
  );

  expect(screen.getByRole("alert").textContent).toContain(
    "Something went wrong",
  );
  expect(screen.getByRole("button", { name: "Reload" })).toBeTruthy();
});
