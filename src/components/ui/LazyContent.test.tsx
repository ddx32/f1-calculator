import { render, screen } from "@testing-library/react";
import { lazy } from "react";
import { expect, test, vi } from "vitest";

import { LazyContent } from "./LazyContent";

test("a failed download shows an error instead of breaking the page", async () => {
  vi.spyOn(console, "error").mockImplementation(() => {});
  const Missing = lazy(() => Promise.reject(new Error("404")));
  render(
    <>
      <p>The rest</p>
      <LazyContent>
        <Missing />
      </LazyContent>
    </>,
  );
  expect(screen.getByRole("status")).toBeTruthy();
  expect(await screen.findByRole("alert")).toBeTruthy();
  expect(screen.getByText("The rest")).toBeTruthy();
});
