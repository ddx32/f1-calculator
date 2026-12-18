import { render } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { StrictMode } from "react";
import { vi } from "vitest";

import { changelogMarkdown, Scenario } from "../../fixtures/api/season2030";
import App from "../App";

type ApiOverrides = {
  /** Replace the API's response, e.g. an error status or malformed body. */
  api?: () => Response | Promise<Response>;
  changelog?: () => Response | Promise<Response>;
};

const json = (body: unknown) =>
  new Response(JSON.stringify(body), {
    headers: { "Content-Type": "application/json" },
  });

/**
 * Render the whole app (in StrictMode, as in production) against a fixture
 * scenario. Only Date is faked, so
 * "now" is pinned while promises and timers behave normally.
 */
export function renderApp(scenario: Scenario, overrides: ApiOverrides = {}) {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date(scenario.now));

  const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
    const url = String(input);
    if (url.endsWith("/changelog.md")) {
      return overrides.changelog?.() ?? new Response(changelogMarkdown);
    }
    if (overrides.api) return overrides.api();
    if (url.includes("/driverstandings/")) return json(scenario.drivers);
    if (url.includes("/constructorstandings/"))
      return json(scenario.constructors);
    if (url.includes("/races/")) return json(scenario.schedule);
    throw new Error(`Unexpected fetch in test: ${url}`);
  });
  vi.stubGlobal("fetch", fetchMock);

  const user = userEvent.setup();
  return {
    user,
    fetchMock,
    ...render(
      <StrictMode>
        <App />
      </StrictMode>,
    ),
  };
}
