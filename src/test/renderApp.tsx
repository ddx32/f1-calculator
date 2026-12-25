import { render } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { StrictMode } from "react";
import { vi } from "vitest";

import {
  changelogMarkdown,
  emptySeason,
  Scenario,
} from "../../fixtures/api/season2030";
import App from "../App";

type ApiOverrides = {
  /** Replace the API's response, e.g. an error status or malformed body.
   * Return undefined to fall through to the scenario's data. */
  api?: () => Response | undefined | Promise<Response | undefined>;
  changelog?: () => Response | Promise<Response>;
  /** Answer /api/me and /api/auth/*. Signed out by default. */
  account?: (request: string, body: unknown) => Response;
};

const json = (body: unknown) =>
  new Response(JSON.stringify(body), {
    headers: { "Content-Type": "application/json" },
  });

/**
 * Render the whole app (in StrictMode, as in production) against a fixture
 * scenario. Only Date is faked, so "now" is pinned while promises and timers behave normally.
 */
export function renderApp(scenario: Scenario, overrides: ApiOverrides = {}) {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date(scenario.now));

  const fetchMock = vi.fn(
    async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      if (url.endsWith("/changelog.md")) {
        return overrides.changelog?.() ?? new Response(changelogMarkdown);
      }
      if (url === "/api/me" || url.startsWith("/api/auth/")) {
        const body = init?.body ? JSON.parse(String(init.body)) : undefined;
        return (
          overrides.account?.(`${init?.method ?? "GET"} ${url}`, body) ??
          json({ user: null })
        );
      }
      const overridden = await overrides.api?.();
      if (overridden) return overridden;

      const year = Number(url.match(/\/api\/(\d{4})\//)?.[1]);
      const currentYear = new Date(scenario.now).getUTCFullYear();
      const season =
        year === currentYear
          ? scenario
          : year === currentYear - 1 && scenario.previousSeason
            ? scenario.previousSeason
            : emptySeason(String(year));

      if (url.includes("/driverstandings/")) return json(season.drivers);
      if (url.includes("/constructorstandings/"))
        return json(season.constructors);
      if (url.includes("/races/")) return json(season.schedule);
      throw new Error(`Unexpected fetch in test: ${url}`);
    },
  );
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
