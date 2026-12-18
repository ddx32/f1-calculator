import { screen, within } from "@testing-library/react";
import { describe, expect, test, vi } from "vitest";

import {
  offSeason,
  scenarios,
  seasonCompleteNoSprints,
} from "../fixtures/api/season2030";
import { renderApp } from "./test/renderApp";

const NO_DATA = "There is no data available or the season has not started yet!";

/** Wait for the app to leave the loading state. */
const loaded = () =>
  screen.findByRole("heading", { name: /standings/i }, { timeout: 3000 });

const expandDrivers = async (user: ReturnType<typeof renderApp>["user"]) =>
  user.click(screen.getByRole("heading", { name: "Drivers" }));

const expandConstructors = async (user: ReturnType<typeof renderApp>["user"]) =>
  user.click(screen.getByRole("heading", { name: "Constructors" }));

/** Driver table rows as [name, points] pairs, in displayed order. */
function driverTable() {
  const table = screen.getByRole("table");
  return within(table)
    .getAllByRole("row")
    .slice(1)
    .map((row) => {
      const cells = within(row).getAllByRole("cell");
      return [cells[2].textContent, cells[3].textContent];
    });
}

describe("loading and empty states", () => {
  test("shows the loading skeleton while the API responds", () => {
    renderApp(scenarios.afterRound1, { api: () => new Promise(() => {}) });

    expect(
      screen.getByRole("status", { name: "Loading standings" }),
    ).toBeTruthy();
  });

  test("pre-season with no previous season to fall back to shows the no-data message", async () => {
    renderApp(scenarios.preSeason);

    expect(await screen.findByText(NO_DATA)).toBeTruthy();
    expect(screen.queryByText("Add next race results")).toBeNull();
  });

  test("API error shows a retryable error, and retrying loads the standings", async () => {
    let failing = true;
    const { user } = renderApp(scenarios.afterRound1, {
      api: () =>
        failing ? new Response("Bad gateway", { status: 502 }) : undefined,
    });

    const alert = await screen.findByRole("alert");
    expect(within(alert).getByText("Couldn't load the standings")).toBeTruthy();
    expect(screen.queryByText(NO_DATA)).toBeNull();

    failing = false;
    await user.click(within(alert).getByRole("button", { name: "Try again" }));

    await loaded();
    expect(screen.queryByRole("alert")).toBeNull();
    expect(
      screen.getByText("Last Round: 2030 Bahrain Grand Prix"),
    ).toBeTruthy();
  });

  test("malformed API response fails validation and shows the error", async () => {
    const consoleError = vi
      .spyOn(console, "error")
      .mockImplementation(() => {});
    renderApp(scenarios.afterRound1, {
      api: () => new Response(JSON.stringify({ MRData: { nope: true } })),
    });

    expect(await screen.findByRole("alert")).toBeTruthy();
    expect(consoleError).toHaveBeenCalled();
  });
});

describe("off-season", () => {
  test("falls back to last season's final standings until the new season starts", async () => {
    const { fetchMock } = renderApp(offSeason);
    await loaded();

    expect(
      screen.getByRole("heading", { name: "That's a wrap on 2030" }),
    ).toBeTruthy();
    expect(screen.getByText(/See you in 2031!/)).toBeTruthy();
    expect(
      screen.getByText("Final Round: 2030 Abu Dhabi Grand Prix"),
    ).toBeTruthy();

    const apiUrls = fetchMock.mock.calls
      .map(([url]) => String(url))
      .filter((url) => url.startsWith("/api/"));
    expect(apiUrls.filter((url) => url.includes("/2031/"))).toHaveLength(3);
    expect(apiUrls.filter((url) => url.includes("/2030/"))).toHaveLength(3);
  });
});

test("fetches each endpoint once, even though StrictMode mounts twice", async () => {
  const { fetchMock } = renderApp(scenarios.afterRound1);
  await loaded();

  const urls = fetchMock.mock.calls.map(([url]) => String(url)).sort();
  expect(urls).toEqual([
    "/api/2030/constructorstandings/",
    "/api/2030/driverstandings/",
    "/api/2030/races/",
    expect.stringMatching(/\/changelog\.md$/),
  ]);
});

describe("mid-season", () => {
  test("after round 1: next event is the sprint, standings show the top 3", async () => {
    renderApp(scenarios.afterRound1);
    await loaded();

    expect(
      screen.getByRole("heading", { name: /Upcoming Races/ }),
    ).toBeTruthy();
    expect(
      screen.getByText("2030 Emilia Romagna Grand Prix (Sprint)"),
    ).toBeTruthy();
    expect(
      screen.getByRole("heading", { name: /Calculated standings/ }),
    ).toBeTruthy();
    expect(
      screen.getByText("Last Round: 2030 Bahrain Grand Prix"),
    ).toBeTruthy();

    // Driver pills: top three codes, in order.
    const codes = ["RUS", "LEC", "ANT"].map((code) => screen.getByText(code));
    expect(codes).toHaveLength(3);
    expect(screen.queryByText("BOT")).toBeNull();

    // Constructor pills: teams with metadata render their logo; Cadillac
    // has no metadata, so its pill is skipped.
    expect(screen.getByAltText("Mercedes")).toBeTruthy();
    expect(screen.getByAltText("Ferrari")).toBeTruthy();
    expect(screen.queryByAltText("Cadillac F1 Team")).toBeNull();
  });

  test("after round 1: everyone is still in the title fight", async () => {
    const { user } = renderApp(scenarios.afterRound1);
    await loaded();
    await expandDrivers(user);

    expect(driverTable()).toEqual([
      ["George Russell", "25"],
      ["Charles Leclerc", "18"],
      ["Andrea Kimi Antonelli", "15"],
      ["Valtteri Bottas", "12"],
    ]);
    expect(
      screen.getAllByTitle("Mathematically in the title fight"),
    ).toHaveLength(4);
  });

  test("between sprint and GP: last round is the sprint, next is the GP", async () => {
    renderApp(scenarios.afterSprint);
    await loaded();

    expect(
      screen.getByText(
        "Last Round: 2030 Emilia Romagna Grand Prix (Sprint race)",
      ),
    ).toBeTruthy();
    expect(screen.getByText("2030 Emilia Romagna Grand Prix")).toBeTruthy();
  });

  test("title decided: leader's trophy is secured, everyone else is out", async () => {
    const { user } = renderApp(scenarios.titleDecided);
    await loaded();

    await expandDrivers(user);
    expect(
      screen.getAllByTitle("Championship title already secured"),
    ).toHaveLength(1);
    expect(screen.queryByTitle("Mathematically in the title fight")).toBeNull();
    const securedRow = screen
      .getByTitle("Championship title already secured")
      .closest("tr")!;
    expect(within(securedRow).getByText("George Russell")).toBeTruthy();

    await expandDrivers(user);
    await expandConstructors(user);
    const constructorRow = screen
      .getByTitle("Championship title already secured")
      .closest("tr")!;
    expect(within(constructorRow).getByText("Mercedes")).toBeTruthy();
  });

  test("finale raced but not yet in standings: season is not over", async () => {
    renderApp(scenarios.finaleNotYetInStandings);
    await loaded();

    expect(
      screen.queryByRole("heading", { name: /Season complete/ }),
    ).toBeNull();
    expect(
      screen.getByText("Last Round: 2030 Italian Grand Prix"),
    ).toBeTruthy();
    expect(screen.getByText("2030 Abu Dhabi Grand Prix")).toBeTruthy();
  });
});

describe("simulating upcoming races", () => {
  test("adding races updates standings; removing reverts them", async () => {
    const { user } = renderApp(scenarios.afterRound1);
    await loaded();

    // Sprint: default order follows the standings, with sprint points.
    await user.click(screen.getByText("Add next race results"));
    expect(
      screen.getByText("Emilia Romagna Grand Prix (Sprint race)"),
    ).toBeTruthy();
    expect(screen.getByText("S")).toBeTruthy();
    expect(screen.getByText("Drag and drop to rearrange")).toBeTruthy();
    expect(
      ["+ 8", "+ 7", "+ 6", "+ 5"].map((p) => screen.getByText(p)),
    ).toHaveLength(4);
    expect(
      screen.getByText(
        "Last Round: 2030 Emilia Romagna Grand Prix (Sprint race)",
      ),
    ).toBeTruthy();

    // Grand Prix: the newly added race is expanded, the sprint collapses.
    await user.click(screen.getByText("Add next race results"));
    expect(screen.getByText("#2")).toBeTruthy();
    expect(screen.getByText("+ 25")).toBeTruthy();
    expect(
      screen.getByText("Last Round: 2030 Emilia Romagna Grand Prix"),
    ).toBeTruthy();

    await expandDrivers(user);
    expect(driverTable()).toEqual([
      ["George Russell", "58"],
      ["Charles Leclerc", "43"],
      ["Andrea Kimi Antonelli", "36"],
      ["Valtteri Bottas", "29"],
    ]);

    await user.click(screen.getByText("Remove last race results"));
    expect(driverTable()).toEqual([
      ["George Russell", "33"],
      ["Charles Leclerc", "25"],
      ["Andrea Kimi Antonelli", "21"],
      ["Valtteri Bottas", "17"],
    ]);

    await user.click(screen.getByText("Remove last race results"));
    expect(screen.queryByText("Remove last race results")).toBeNull();
    expect(
      screen.getByText("Last Round: 2030 Bahrain Grand Prix"),
    ).toBeTruthy();
  });

  test("collapsing a race shows its podium pills", async () => {
    const { user } = renderApp(scenarios.afterRound1);
    await loaded();

    await user.click(screen.getByText("Add next race results"));
    expect(screen.queryByText("RUS")).toBeTruthy(); // standings pill only

    await user.click(
      screen.getByText("Emilia Romagna Grand Prix (Sprint race)"),
    );
    expect(screen.queryByText("Drag and drop to rearrange")).toBeNull();
    expect(screen.getAllByText("RUS")).toHaveLength(2); // race + standings
  });

  test("the add button disappears once every remaining race is simulated", async () => {
    const { user } = renderApp(scenarios.afterRound1);
    await loaded();

    // Sprint, R2 GP, R3, R4.
    for (let i = 0; i < 4; i++) {
      await user.click(screen.getByText("Add next race results"));
    }

    expect(screen.queryByText("Add next race results")).toBeNull();
    expect(
      screen.getByText("Last Round: 2030 Abu Dhabi Grand Prix"),
    ).toBeTruthy();
    // A simulated finish is not the real end of the season.
    expect(
      screen.queryByRole("heading", { name: /Season complete/ }),
    ).toBeNull();
    expect(
      screen.getByRole("heading", { name: /Calculated standings/ }),
    ).toBeTruthy();
  });

  test("results can be reordered with the keyboard", async () => {
    // jsdom has no layout; give each sortable row a distinct position so
    // dnd-kit's keyboard sensor can find the next row.
    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(
      function (this: HTMLElement) {
        const index = this.parentElement
          ? Array.from(this.parentElement.children).indexOf(this)
          : 0;
        return DOMRect.fromRect({
          x: 0,
          y: index * 40,
          width: 300,
          height: 36,
        });
      },
    );
    const { user } = renderApp(scenarios.afterRound1);
    await loaded();
    await user.click(screen.getByText("Add next race results"));

    const rows = () =>
      screen
        .getAllByRole("button")
        .filter((el) => el.getAttribute("aria-roledescription") === "sortable");
    expect(rows()[0].textContent).toContain("George Russell");

    rows()[0].focus();
    await user.keyboard("[Space]");
    await user.keyboard("[ArrowDown]");
    await user.keyboard("[Space]");

    expect(rows()[0].textContent).toContain("Charles Leclerc");
    expect(rows()[1].textContent).toContain("George Russell");
  });
});

describe("season complete", () => {
  test("shows the champions and keeps the final standings", async () => {
    renderApp(scenarios.seasonComplete);
    await loaded();

    expect(
      screen.getByRole("heading", { name: /Season complete/ }),
    ).toBeTruthy();
    expect(
      screen.getByRole("heading", { name: "That's a wrap on 2030" }),
    ).toBeTruthy();
    expect(
      screen.getByText("4 Grands Prix and 1 Sprint in the books."),
    ).toBeTruthy();

    const driverChampion = screen
      .getByText("Valtteri Bottas")
      .closest<HTMLElement>("[style]")!;
    expect(
      within(driverChampion).getByText("Cadillac F1 Team · 3 wins"),
    ).toBeTruthy();
    expect(within(driverChampion).getByText("95")).toBeTruthy();
    // Cadillac has no team colour, so the accent falls back to gold.
    expect(driverChampion.style.borderLeftColor).toBe("rgb(225, 165, 0)");

    const constructorChampion = screen.getByText(
      "Constructors' champion",
    ).parentElement!;
    expect(within(constructorChampion).getByText("Mercedes")).toBeTruthy();
    expect(within(constructorChampion).getByText("1 win")).toBeTruthy();
    expect(within(constructorChampion).getByText("130")).toBeTruthy();

    expect(screen.getByText(/See you in 2031!/)).toBeTruthy();
    expect(screen.queryByText("Add next race results")).toBeNull();

    expect(
      screen.getByRole("heading", { name: /Final standings/ }),
    ).toBeTruthy();
    expect(
      screen.getByText("Final Round: 2030 Abu Dhabi Grand Prix"),
    ).toBeTruthy();
  });
});

test("season complete without sprints uses the champion's team colour", async () => {
  renderApp(seasonCompleteNoSprints);
  await loaded();

  expect(screen.getByText("4 Grands Prix in the books.")).toBeTruthy();
  const driverChampion = screen
    .getByText("George Russell")
    .closest<HTMLElement>("[style]")!;
  expect(within(driverChampion).getByText("Mercedes · 3 wins")).toBeTruthy();
  // Mercedes primaryColor #00827D.
  expect(driverChampion.style.borderLeftColor).toBe("rgb(0, 130, 125)");
});

describe("changelog", () => {
  test("renders the changelog markdown", async () => {
    renderApp(scenarios.afterRound1);

    expect(
      await screen.findByRole("heading", { name: "Changelog" }),
    ).toBeTruthy();
    expect(screen.getByRole("heading", { name: "2030-01-01" })).toBeTruthy();
    expect(screen.getByText("Added a test changelog entry.")).toBeTruthy();
  });

  test("hides the changelog when it fails to load", async () => {
    renderApp(scenarios.afterRound1, {
      changelog: () => Promise.reject(new Error("offline")),
    });
    await loaded();

    expect(screen.queryByRole("heading", { name: "Changelog" })).toBeNull();
  });
});
