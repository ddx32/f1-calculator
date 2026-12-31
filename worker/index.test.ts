// @vitest-environment node
import { expect, test, vi } from "vitest";

import { call } from "./test/harness";

test.each([
  [200, "max-age=1500"],
  [429, "no-store"],
  [500, "no-store"],
])("an API response with status %i is sent with %s", async (status, header) => {
  const upstream = vi.fn(async () => new Response("{}", { status }));
  vi.stubGlobal("fetch", upstream);

  const response = await call("GET", "/api/2030/races/");
  expect(response.status).toBe(status);
  expect(response.headers.get("Cache-Control")).toBe(header);
  expect(upstream).toHaveBeenCalledWith(
    "https://api.jolpi.ca/ergast/f1/2030/races/",
    expect.anything(),
  );
});

test("only reads are allowed from other sites", async () => {
  const status = async (method: string, path: string) =>
    (await call(method, path, { origin: "https://example.com" })).status;

  expect(await status("HEAD", "/s/none")).toBe(404);
  expect(await status("GET", "/s/none")).toBe(404);
  expect(await status("POST", "/api/auth/logout")).toBe(403);
});
