import { act, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

import {
  offSeason,
  scenarios,
  seasonCompleteNoSprints,
} from "../fixtures/api/season2030";
import { User } from "./features/account/accountApi";
import { useStore } from "./store";
import { renderApp } from "./test/renderApp";

vi.mock("./changelog.md?raw", () => ({
  default: `### 2030-01-02

- With [a link](https://example.com/) in it.
- A <b>second</b> entry.

### 2030-01-01

- Added a test changelog entry.
`,
}));

const NO_DATA = "There is no data available or the season has not started yet!";

/** Wait for the app to leave the loading state. */
const loaded = () =>
  screen.findByRole("heading", { name: /standings/i }, { timeout: 3000 });

/** The "Drivers" or "Constructors" standings card. */
const towerCard = (title: "Drivers" | "Constructors") =>
  screen.getByRole("heading", { name: title, level: 3 }).parentElement!;

/** A standings tower's rows as [name, points] pairs, in displayed order. */
function tower(title: "Drivers" | "Constructors") {
  return within(towerCard(title))
    .getAllByRole("row")
    .slice(1)
    .map((row) => {
      const cells = within(row).getAllByRole("cell");
      return [cells[1].textContent, cells[2].textContent];
    });
}

const addNextRace = () => screen.getByRole("button", { name: /Add next race/ });

/** The race-result rows dnd-kit makes sortable. */
const resultRows = () =>
  screen
    .getAllByRole("button")
    .filter((el) => el.getAttribute("aria-roledescription") === "sortable");

/**
 * jsdom has no layout; give each sortable row a distinct position so
 * dnd-kit's keyboard sensor can find its neighbours.
 */
function mockRowLayout() {
  vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(
    function (this: HTMLElement) {
      const index = this.parentElement
        ? Array.from(this.parentElement.children).indexOf(this)
        : 0;
      return DOMRect.fromRect({ x: 0, y: index * 40, width: 300, height: 36 });
    },
  );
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
    expect(screen.queryByRole("button", { name: /Add next race/ })).toBeNull();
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
    expect(screen.getByText("After the 2030 Bahrain Grand Prix")).toBeTruthy();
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
      screen.getByText("After the 2030 Abu Dhabi Grand Prix"),
    ).toBeTruthy();

    const apiUrls = fetchMock.mock.calls
      .map(([url]) => String(url))
      .filter((url) => url.startsWith("/api/"));
    expect(apiUrls.filter((url) => url.includes("/2031/"))).toHaveLength(3);
    expect(apiUrls.filter((url) => url.includes("/2030/"))).toHaveLength(3);
  });
});

test("fetches each API endpoint once on load, even though StrictMode mounts twice", async () => {
  const { fetchMock } = renderApp(scenarios.afterRound1);
  await loaded();

  const urls = fetchMock.mock.calls
    .map(([url]) => String(url))
    .filter((url) => url.startsWith("/api/2030/"))
    .sort();
  expect(urls).toEqual([
    "/api/2030/constructorstandings/",
    "/api/2030/driverstandings/",
    "/api/2030/races/",
  ]);
});

describe("mid-season", () => {
  test("after round 1: next event is the sprint, both standings towers render", async () => {
    renderApp(scenarios.afterRound1);
    await loaded();

    expect(
      screen.getByRole("heading", { name: "Upcoming races" }),
    ).toBeTruthy();
    expect(screen.getByText("3 Grands Prix and 1 Sprint to go")).toBeTruthy();
    expect(
      within(addNextRace()).getByText(
        "2030 Emilia Romagna Grand Prix (Sprint)",
      ),
    ).toBeTruthy();

    expect(
      screen.getByRole("heading", { name: "Standings", level: 2 }),
    ).toBeTruthy();
    expect(screen.getByText("After the 2030 Bahrain Grand Prix")).toBeTruthy();

    expect(tower("Drivers")).toEqual([
      ["George Russell", "25"],
      ["Charles Leclerc", "18"],
      ["Andrea Kimi Antonelli", "15"],
      ["Valtteri Bottas", "12"],
    ]);
    expect(tower("Constructors")).toEqual([
      ["Mercedes", "40"],
      ["Ferrari", "18"],
      ["Cadillac F1 Team", "12"],
    ]);

    // Gaps to the leader.
    const gaps = within(towerCard("Drivers"))
      .getAllByRole("row")
      .slice(1)
      .map((row) => within(row).getAllByRole("cell")[3].textContent);
    expect(gaps).toEqual(["–", "−7", "−10", "−13"]);
  });

  test("after round 1: everyone is still in the title fight", async () => {
    renderApp(scenarios.afterRound1);
    await loaded();

    expect(
      within(towerCard("Drivers")).getAllByTitle(
        "Mathematically in the title fight",
      ),
    ).toHaveLength(4);
  });

  test("between sprint and GP: last round is the sprint, next is the GP", async () => {
    renderApp(scenarios.afterSprint);
    await loaded();

    expect(
      screen.getByText("After the 2030 Emilia Romagna Grand Prix (Sprint)"),
    ).toBeTruthy();
    expect(
      within(addNextRace()).getByText("2030 Emilia Romagna Grand Prix"),
    ).toBeTruthy();
  });

  test("while the GP after a sprint is running, it can still be simulated", async () => {
    renderApp({ ...scenarios.afterSprint, now: "2030-03-17T13:30:00Z" });
    await loaded();

    expect(
      within(addNextRace()).getByText("2030 Emilia Romagna Grand Prix"),
    ).toBeTruthy();
  });

  test("title decided: the leader's row is marked champion, everyone else is out", async () => {
    renderApp(scenarios.titleDecided);
    await loaded();

    for (const [title, leader] of [
      ["Drivers", "George Russell"],
      ["Constructors", "Mercedes"],
    ] as const) {
      const card = within(towerCard(title));
      expect(
        card.getAllByTitle("Championship title already secured"),
      ).toHaveLength(1);
      expect(card.queryByTitle("Mathematically in the title fight")).toBeNull();
      const row = card
        .getByTitle("Championship title already secured")
        .closest("tr")!;
      expect(within(row).getAllByRole("cell")[1].textContent).toBe(leader);
    }
  });

  test("finale raced but not yet in standings: season is not over", async () => {
    renderApp(scenarios.finaleNotYetInStandings);
    await loaded();

    expect(
      screen.queryByRole("heading", { name: "Season complete" }),
    ).toBeNull();
    expect(screen.getByText("After the 2030 Italian Grand Prix")).toBeTruthy();
    expect(
      within(addNextRace()).getByText("2030 Abu Dhabi Grand Prix"),
    ).toBeTruthy();
  });
});

describe("drivers who changed teams", () => {
  /** Bottas went to Ferrari and back; Antonelli left Ferrari for Mercedes. */
  function withSwitches() {
    const scenario = structuredClone(scenarios.afterRound1);
    const [{ DriverStandings }] =
      scenario.drivers.MRData.StandingsTable.StandingsLists;
    const ferrari = DriverStandings[1].Constructors[0];
    DriverStandings[2].Constructors.unshift(ferrari);
    DriverStandings[3].Constructors.push(ferrari);
    return scenario;
  }

  test("score for the team they last raced for", async () => {
    const { user } = renderApp(withSwitches());
    await loaded();
    await user.click(addNextRace()); // R2 Sprint: 8, 7, 6, 5

    expect(tower("Constructors")).toEqual([
      ["Mercedes", "54"],
      ["Ferrari", "25"],
      ["Cadillac F1 Team", "17"],
    ]);
  });

  test("the standings still load when that race's result doesn't", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    renderApp(withSwitches(), {
      api: (url) =>
        url.includes("/results/")
          ? new Response("", { status: 500 })
          : undefined,
    });
    await loaded();

    expect(tower("Drivers")).toHaveLength(4);
  });
});

describe("simulating upcoming races", () => {
  test("adding races projects the standings; removing reverts them", async () => {
    const { user } = renderApp(scenarios.afterRound1);
    await loaded();

    // Sprint: default order follows the standings, with sprint points.
    await user.click(addNextRace());
    expect(screen.getByText("Sprint")).toBeTruthy();
    expect(screen.getByText(/Drag drivers into finishing order/)).toBeTruthy();
    expect(
      ["+8", "+7", "+6", "+5"].map((p) => screen.getByText(p)),
    ).toHaveLength(4);
    expect(
      screen.getByRole("heading", { name: "Projected standings" }),
    ).toBeTruthy();
    expect(
      screen.getByText("After the 2030 Emilia Romagna Grand Prix (Sprint)"),
    ).toBeTruthy();

    // Grand Prix: the newly added race is expanded, the sprint collapses.
    await user.click(addNextRace());
    expect(screen.getByText("R2")).toBeTruthy();
    expect(screen.getByText("+25")).toBeTruthy();
    expect(
      screen.getByText("After the 2030 Emilia Romagna Grand Prix"),
    ).toBeTruthy();
    expect(tower("Drivers")).toEqual([
      ["George Russell", "58"],
      ["Charles Leclerc", "43"],
      ["Andrea Kimi Antonelli", "36"],
      ["Valtteri Bottas", "29"],
    ]);

    await user.click(screen.getByRole("button", { name: "Remove last race" }));
    expect(tower("Drivers")).toEqual([
      ["George Russell", "33"],
      ["Charles Leclerc", "25"],
      ["Andrea Kimi Antonelli", "21"],
      ["Valtteri Bottas", "17"],
    ]);

    await user.click(screen.getByRole("button", { name: "Remove last race" }));
    expect(
      screen.queryByRole("button", { name: "Remove last race" }),
    ).toBeNull();
    expect(
      screen.getByRole("heading", { name: "Standings", level: 2 }),
    ).toBeTruthy();
  });

  test("collapsing a race shows its podium", async () => {
    const { user } = renderApp(scenarios.afterRound1);
    await loaded();

    await user.click(addNextRace());
    const raceToggle = screen.getByRole("button", {
      name: /Emilia Romagna Grand Prix/,
      expanded: true,
    });
    expect(screen.queryByText("RUS")).toBeNull();

    await user.click(raceToggle);
    expect(raceToggle.getAttribute("aria-expanded")).toBe("false");
    expect(screen.queryByText(/Drag drivers into finishing order/)).toBeNull();
    expect(["RUS", "LEC", "ANT"].map((c) => screen.getByText(c))).toHaveLength(
      3,
    );
  });

  test("the add button disappears once every remaining race is simulated", async () => {
    const { user } = renderApp(scenarios.afterRound1);
    await loaded();

    // Sprint, R2 GP, R3, R4.
    for (let i = 0; i < 4; i++) {
      await user.click(addNextRace());
    }

    expect(screen.queryByRole("button", { name: /Add next race/ })).toBeNull();
    expect(
      screen.getByText("After the 2030 Abu Dhabi Grand Prix"),
    ).toBeTruthy();
    // A simulated finish is not the real end of the season.
    expect(
      screen.queryByRole("heading", { name: "Season complete" }),
    ).toBeNull();
    expect(
      screen.getByRole("heading", { name: "Projected standings" }),
    ).toBeTruthy();
  });

  test("results can be reordered with the keyboard", async () => {
    mockRowLayout();
    const { user } = renderApp(scenarios.afterRound1);
    await loaded();
    await user.click(addNextRace());

    expect(resultRows()[0].textContent).toContain("George Russell");

    resultRows()[0].focus();
    await user.keyboard("[Space]");
    await user.keyboard("[ArrowDown]");
    await user.keyboard("[Space]");

    expect(resultRows()[0].textContent).toContain("Charles Leclerc");
    expect(resultRows()[1].textContent).toContain("George Russell");
  });

  test("projected standings show places gained and lost", async () => {
    mockRowLayout();
    const { user } = renderApp(scenarios.afterSprint);
    await loaded();
    await user.click(addNextRace()); // R2 Grand Prix

    // Move Bottas from 4th to the win.
    const bottas = resultRows()[3];
    expect(bottas.textContent).toContain("Valtteri Bottas");
    bottas.focus();
    await user.keyboard("[Space]");
    await user.keyboard("[ArrowUp][ArrowUp][ArrowUp]");
    await user.keyboard("[Space]");

    expect(tower("Drivers")).toEqual([
      ["George Russell", "51"],
      ["Valtteri Bottas", "42"],
      ["Charles Leclerc", "40"],
      ["Andrea Kimi Antonelli", "33"],
    ]);
    const drivers = within(towerCard("Drivers"));
    expect(drivers.getByLabelText("Up 2").closest("tr")!.textContent).toContain(
      "Bottas",
    );
    expect(drivers.getAllByLabelText("Down 1")).toHaveLength(2);

    // Cadillac passes Ferrari in the constructors' standings.
    const constructors = within(towerCard("Constructors"));
    expect(
      constructors.getByLabelText("Up 1").closest("tr")!.textContent,
    ).toContain("Cadillac");
  });
});

describe("editing past races", () => {
  async function pick(
    user: ReturnType<typeof renderApp>["user"],
    race: string,
  ) {
    await user.selectOptions(screen.getByLabelText("Edit a past race"), race);
    await user.click(screen.getByRole("button", { name: "Edit" }));
  }

  /** Drops the first driver of the open race to second. */
  async function swapTopTwo(user: ReturnType<typeof renderApp>["user"]) {
    await waitFor(() => expect(resultRows()).toHaveLength(4));
    resultRows()[0].focus();
    await user.keyboard("[Space]");
    await user.keyboard("[ArrowDown]");
    await user.keyboard("[Space]");
  }

  test("lists only picked races, and restoring one takes it off the list", async () => {
    mockRowLayout();
    const { user, fetchMock } = renderApp(scenarios.afterRound1);
    await loaded();
    const resultCalls = () =>
      fetchMock.mock.calls.filter(([url]) => /results\/$/.test(String(url)))
        .length;
    const real = tower("Drivers");
    const bahrain = () =>
      screen.queryByRole("button", { name: /Bahrain Grand Prix/ });
    expect(bahrain()).toBeNull();

    expect(resultCalls()).toBe(0);
    await pick(user, "R1 Bahrain Grand Prix");
    expect(bahrain()).toBeTruthy();
    // It was the only one to pick.
    expect(screen.queryByLabelText("Edit a past race")).toBeNull();
    await swapTopTwo(user);
    expect(resultCalls()).toBe(1);

    // The real result is replaced, not added to.
    const swapped = [
      ["Charles Leclerc", "25"],
      ["George Russell", "18"],
      ["Andrea Kimi Antonelli", "15"],
      ["Valtteri Bottas", "12"],
    ];
    expect(tower("Drivers")).toEqual(swapped);
    expect(tower("Constructors")[0]).toEqual(["Mercedes", "33"]);
    expect(screen.getByText("Edited")).toBeTruthy();
    expect(screen.getByText("After the 2030 Bahrain Grand Prix")).toBeTruthy();

    // Dragging back to the real order keeps the race listed.
    await swapTopTwo(user);
    expect(tower("Drivers")).toEqual(real);
    expect(screen.queryByText("Edited")).toBeNull();
    expect(bahrain()).toBeTruthy();
    await swapTopTwo(user);

    await user.click(
      screen.getByRole("button", { name: "Restore the real result" }),
    );
    expect(tower("Drivers")).toEqual(real);
    expect(screen.queryByRole("button", { name: /Save & share/ })).toBeNull();
    expect(bahrain()).toBeNull();
    expect(screen.getByLabelText("Edit a past race")).toBeTruthy();
  });

  test("combines with simulated races and survives a refresh", async () => {
    mockRowLayout();
    const first = renderApp(scenarios.afterSprint);
    await loaded();
    await first.user.click(addNextRace()); // R2 Grand Prix
    expect(
      within(screen.getByRole("group", { name: "Sprints" }))
        .getAllByRole("option")
        .map((option) => option.textContent),
    ).toEqual(["R2 Emilia Romagna Grand Prix (Sprint)"]);
    await pick(first.user, "R2 Emilia Romagna Grand Prix (Sprint)");
    // The upcoming race stays open above, so close it to edit the Sprint.
    await first.user.click(
      screen.getAllByRole("button", { name: /Emilia Romagna/ })[0],
    );
    await swapTopTwo(first.user);

    const expected = [
      ["George Russell", "57"], // 33 - 8 + 7 + 25
      ["Charles Leclerc", "44"], // 25 - 7 + 8 + 18
      ["Andrea Kimi Antonelli", "36"],
      ["Valtteri Bottas", "29"],
    ];
    expect(tower("Drivers")).toEqual(expected);

    first.unmount();
    useStore.setState(useStore.getInitialState(), true);
    renderApp(scenarios.afterSprint);
    await loaded();
    expect(tower("Drivers")).toEqual(expected);
    expect(screen.getByText("Edited")).toBeTruthy();
  });

  test("works once the season is over", async () => {
    mockRowLayout();
    const { user } = renderApp(scenarios.seasonComplete);
    await loaded();
    await pick(user, "R4 Abu Dhabi Grand Prix");
    await swapTopTwo(user);

    expect(
      screen.getByRole("heading", { name: "Projected standings" }),
    ).toBeTruthy();
    expect(tower("Drivers")[1]).toEqual(["George Russell", "83"]);
    expect(screen.getByRole("button", { name: "Save & share" })).toBeTruthy();
  });

  test("a result that fails to load can be retried", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    let failing = true;
    const { user } = renderApp(scenarios.afterRound1, {
      api: (url) =>
        failing && url.endsWith("/results/")
          ? new Response("Too many requests", { status: 429 })
          : undefined,
    });
    await loaded();
    await pick(user, "R1 Bahrain Grand Prix");
    const alert = await screen.findByRole("alert");

    failing = false;
    await user.click(within(alert).getByRole("button", { name: "Try again" }));
    await waitFor(() => expect(resultRows()).toHaveLength(4));
  });
});

describe("season complete", () => {
  test("shows the champions and keeps the final standings", async () => {
    renderApp(scenarios.seasonComplete);
    await loaded();

    expect(
      screen.getByRole("heading", { name: "Season complete" }),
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
    // Cadillac's team colour, #8D9196.
    expect(driverChampion.style.borderLeftColor).toBe("rgb(141, 145, 150)");

    const constructorChampion = screen.getByText(
      "Constructors' champion",
    ).parentElement!;
    expect(within(constructorChampion).getByText("Mercedes")).toBeTruthy();
    expect(within(constructorChampion).getByText("1 win")).toBeTruthy();
    expect(within(constructorChampion).getByText("130")).toBeTruthy();

    expect(screen.getByText(/See you in 2031!/)).toBeTruthy();
    expect(screen.queryByRole("button", { name: /Add next race/ })).toBeNull();

    expect(
      screen.getByRole("heading", { name: "Final standings" }),
    ).toBeTruthy();
    expect(
      screen.getByText("After the 2030 Abu Dhabi Grand Prix"),
    ).toBeTruthy();
  });

  test("without sprints, and with the champion's team colour", async () => {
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
});

describe("what's new", () => {
  const section = () =>
    within(screen.getByRole("region", { name: "What's new" }));

  test("previews the changelog and expands it", async () => {
    const { user } = renderApp(scenarios.afterRound1);
    expect(
      section()
        .getAllByRole("heading", { level: 3 })
        .map((heading) => heading.textContent?.trim()),
    ).toEqual(["2030-01-02", "2030-01-01"]);
    expect(section().getAllByRole("listitem")).toHaveLength(3);
    expect(section().getByText("A <b>second</b> entry.")).toBeTruthy();
    const link = section().getByRole("link", { name: "a link" });
    expect(link.getAttribute("href")).toBe("https://example.com/");
    expect(link.parentElement!.textContent?.trim()).toBe("With a link in it.");

    const toggle = section().getByRole("button", { expanded: false });
    await user.click(toggle);
    expect(toggle.getAttribute("aria-expanded")).toBe("true");
    expect(toggle.textContent).toBe("Show less");
  });
});

test("the header's season strip counts raced and simulated rounds", async () => {
  const { user } = renderApp(scenarios.afterRound1);
  await loaded();

  expect(screen.getByText("2030 season")).toBeTruthy();
  expect(screen.getByText("Round 1 of 4")).toBeTruthy();

  await user.click(addNextRace()); // R2 sprint
  await user.click(addNextRace()); // R2 Grand Prix
  await user.click(addNextRace()); // R3
  expect(screen.getByText("Round 1 of 4, 2 simulated")).toBeTruthy();

  await user.click(screen.getByRole("button", { name: "Remove last race" }));
  expect(screen.getByText("Round 1 of 4, 1 simulated")).toBeTruthy();
});

describe("account", () => {
  /** Just enough of the account API: one user, one valid link. */
  function fakeAccounts(initial: User | null = null) {
    let current = initial;
    return (request: string, body: unknown) => {
      const input = body as { token?: string; username?: string | null };
      switch (request) {
        case "POST /api/auth/verify":
          if (input.token !== "a".repeat(64)) {
            return Response.json({ error: "Expired." }, { status: 400 });
          }
          current = { email: "fan@example.com", username: null };
          break;
        case "PATCH /api/me":
          if (input.username === "taken") {
            return Response.json({ error: "Taken." }, { status: 409 });
          }
          current = { ...current!, username: input.username ?? null };
          break;
        case "POST /api/auth/logout":
        case "DELETE /api/me":
          current = null;
      }
      return Response.json({ user: current });
    };
  }

  afterEach(() => window.history.replaceState(null, "", "/"));

  test("a failed user request means signed out", async () => {
    const { user } = renderApp(scenarios.afterRound1, {
      account: () => new Response("", { status: 500 }),
    });
    await loaded();
    await user.click(screen.getByRole("button", { name: "Sign in" }));
    expect(screen.getByLabelText("Email")).toBeTruthy();
  });

  test("asks for an email address and says where the link went", async () => {
    const { user } = renderApp(scenarios.afterRound1);
    await user.click(screen.getByRole("button", { name: "Sign in" }));
    await user.type(screen.getByLabelText("Email"), "fan@example.com");
    await user.click(screen.getByRole("button", { name: "Email me a link" }));

    expect(
      await screen.findByText(/Check fan@example.com for a sign-in link/),
    ).toBeTruthy();
  });

  test("an emailed link signs in only after a click, and leaves the URL", async () => {
    window.history.replaceState(null, "", `/#signin=${"a".repeat(64)}`);
    const { user, fetchMock } = renderApp(scenarios.afterRound1, {
      account: fakeAccounts(),
    });
    const verifyCalls = () =>
      fetchMock.mock.calls.filter(([url]) => url === "/api/auth/verify").length;

    const confirm = await screen.findByRole("button", { name: "Continue" });
    expect(window.location.hash).toBe("");
    expect(verifyCalls()).toBe(0);

    await user.click(confirm);
    expect(
      await screen.findByText("Signed in as fan@example.com"),
    ).toBeTruthy();
    expect(verifyCalls()).toBe(1);
  });

  test("an expired link explains itself and offers a new one", async () => {
    window.history.replaceState(null, "", `/#signin=${"b".repeat(64)}`);
    const { user } = renderApp(scenarios.afterRound1, {
      account: fakeAccounts(),
    });
    await user.click(await screen.findByRole("button", { name: "Continue" }));
    expect((await screen.findByRole("alert")).textContent).toBe("Expired.");

    await user.click(
      screen.getByRole("button", { name: "Request a new link" }),
    );
    expect(screen.getByLabelText("Email")).toBeTruthy();
  });

  test("sets a username, reports a taken one, and signs out", async () => {
    const { user } = renderApp(scenarios.afterRound1, {
      account: fakeAccounts({ email: "fan@example.com", username: null }),
    });
    await user.click(await screen.findByRole("button", { name: "Account" }));
    const username = await screen.findByLabelText(/Username/);

    await user.type(username, "taken");
    await user.click(screen.getByRole("button", { name: "Save username" }));
    expect((await screen.findByRole("alert")).textContent).toBe("Taken.");

    await user.clear(username);
    await user.type(username, "fan");
    await user.click(screen.getByRole("button", { name: "Save username" }));
    // The header button takes the new name.
    expect(await screen.findByRole("button", { name: "fan" })).toBeTruthy();

    await user.click(screen.getByRole("button", { name: "Sign out" }));
    expect(await screen.findByLabelText("Email")).toBeTruthy();
  });

  test("deleting the account takes a second click", async () => {
    const { user, fetchMock } = renderApp(scenarios.afterRound1, {
      account: fakeAccounts({ email: "fan@example.com", username: "fan" }),
    });
    await user.click(await screen.findByRole("button", { name: "fan" }));
    await user.click(
      await screen.findByRole("button", { name: "Delete account" }),
    );
    expect(
      fetchMock.mock.calls.some(([, init]) => init?.method === "DELETE"),
    ).toBe(false);

    await user.click(
      screen.getByRole("button", {
        name: "Permanently delete my account and saves",
      }),
    );
    expect(await screen.findByLabelText("Email")).toBeTruthy();
  });
});

describe("saving and sharing", () => {
  const ID = "c".repeat(32);

  /** Signed in unless told otherwise; holds the one save it's given. */
  function fakeSaves(user: User | null = { email: "a@b.c", username: null }) {
    let current = user;
    let saved: { title: string; snapshot: unknown } | undefined;
    const summary = { id: ID, createdAt: 1_900_000_000 };
    return (request: string, body: unknown) => {
      switch (request) {
        case "POST /api/auth/verify":
          current = { email: "a@b.c", username: null };
          break;
        case "POST /api/saves":
          saved = body as typeof saved;
          return Response.json({ id: ID }, { status: 201 });
        case "GET /api/saves":
          return Response.json({
            saves: saved ? [{ ...summary, title: saved.title }] : [],
          });
        case `GET /api/saves/${ID}`:
          return saved
            ? Response.json({ ...summary, ...saved, username: "fan" })
            : Response.json({ error: "Not found." }, { status: 404 });
        case `DELETE /api/saves/${ID}`:
          saved = undefined;
      }
      return Response.json({ user: current });
    };
  }

  // jsdom can't draw; the drawing itself is checked in a browser.
  beforeEach(() => {
    const context = new Proxy({} as Record<string, unknown>, {
      get: (target, key) => target[String(key)] ?? (() => ({ width: 0 })),
    });
    const canvas = HTMLCanvasElement.prototype;
    vi.spyOn(canvas, "getContext").mockReturnValue(context as never);
    vi.spyOn(canvas, "toDataURL").mockReturnValue("data:image/png;base64,UE5H");
    vi.spyOn(canvas, "toBlob").mockImplementation((done) => done(new Blob()));
    URL.createObjectURL = () => "blob:image";
    URL.revokeObjectURL = () => {};
  });

  const openSave = () => screen.getByRole("button", { name: "Save & share" });

  afterEach(() => {
    window.history.replaceState(null, "", "/");
  });

  test("a saved simulation looks the same on its public page", async () => {
    const account = fakeSaves();
    const { user, unmount, fetchMock } = renderApp(scenarios.afterRound1, {
      account,
    });
    await loaded();
    expect(screen.queryByRole("button", { name: "Save & share" })).toBeNull();

    await user.click(addNextRace()); // R2 sprint
    await user.click(addNextRace()); // R2 Grand Prix
    const drivers = tower("Drivers");
    const constructors = tower("Constructors");

    await user.click(openSave());
    const title = await screen.findByLabelText<HTMLInputElement>("Title");
    expect(title.value).toMatch(/^2030 after the .* Grand Prix$/);
    await user.clear(title);
    await user.type(title, "My prediction");

    // The download follows the chosen style and format.
    expect(
      await screen.findByRole("img", {
        name: "Timing tower story image: My prediction",
      }),
    ).toBeTruthy();
    expect(screen.queryByLabelText("Public link")).toBeNull();
    const download = () =>
      screen.getByRole("link", { name: /^Download/ }).getAttribute("download");
    expect(download()).toBe("f1-prediction-story-tower.png");
    await user.click(screen.getByRole("button", { name: "Next style" }));
    await user.click(screen.getByRole("button", { name: "Square" }));
    await waitFor(() =>
      expect(download()).toBe("f1-prediction-square-livery.png"),
    );

    await user.click(screen.getByRole("button", { name: /get a link/ }));
    // The sharing options appear on the same screen, which keeps its choices.
    const link = await screen.findByLabelText<HTMLInputElement>("Public link");
    expect(new URL(link.value).pathname).toBe(`/s/${ID}`);
    const upload = fetchMock.mock.calls.find(
      ([, init]) => init?.method === "PUT",
    )!;
    expect(upload[0]).toBe(`/api/saves/${ID}/image`);
    expect(JSON.parse(String(upload[1]!.body))).toEqual({ image: "UE5H" });
    expect(download()).toBe("f1-prediction-square-livery.png");
    expect(screen.queryByLabelText("Title")).toBeNull();

    const post = new URL(
      screen.getByRole<HTMLAnchorElement>("link", { name: "X" }).href,
    );
    expect(post.searchParams.get("text")).toBe("My prediction");
    expect(post.searchParams.get("url")).toBe(link.value);
    // No share sheet here, so the image is downloaded for Instagram.
    await user.click(screen.getByRole("button", { name: "Instagram" }));
    expect(screen.getByText(/^Image downloaded/)).toBeTruthy();
    unmount();

    window.history.replaceState(null, "", `/s/${ID}`);
    const shared = renderApp(scenarios.seasonComplete, { account });
    expect(
      await screen.findByRole("heading", { name: "My prediction" }),
    ).toBeTruthy();
    expect(screen.getByText("Predicted by fan on 17 March 2030")).toBeTruthy();
    expect(tower("Drivers")).toEqual(drivers);
    expect(tower("Constructors")).toEqual(constructors);

    await shared.user.click(
      screen.getByRole("button", { name: "Share this prediction" }),
    );
    expect(
      (await screen.findByLabelText<HTMLInputElement>("Public link")).value,
    ).toBe(link.value);
    await shared.user.click(screen.getByRole("button", { name: "Close" }));

    // Read-only, and independent of the current season's data.
    await shared.user.click(
      screen.getAllByRole("button", { expanded: false })[0],
    );
    expect(resultRows()).toHaveLength(0);
    expect(
      shared.fetchMock.mock.calls.some(([url]) =>
        String(url).includes("standings"),
      ),
    ).toBe(false);
  });

  test("signing in to save brings the simulation back in the new tab", async () => {
    const account = fakeSaves(null);
    const { user, unmount } = renderApp(scenarios.afterRound1, { account });
    await loaded();
    await user.click(addNextRace());
    await user.click(openSave());
    const dialog = screen.getByRole("dialog", { name: "Save & share" });
    await user.type(within(dialog).getByLabelText("Email"), "a@b.c");
    await user.click(
      within(dialog).getByRole("button", { name: "Email me a link" }),
    );
    await within(dialog).findByRole("status");
    unmount();
    useStore.setState(useStore.getInitialState(), true);

    window.history.replaceState(null, "", `/#signin=${"a".repeat(64)}`);
    const newTab = renderApp(scenarios.afterRound1, { account });
    await newTab.user.click(
      await screen.findByRole("button", { name: "Continue" }),
    );
    await newTab.user.click(
      await screen.findByRole("button", { name: "Save & share" }),
    );
    expect(await screen.findByLabelText("Title")).toBeTruthy();
  });

  test("explains a link to a deleted simulation", async () => {
    window.history.replaceState(null, "", `/s/${ID}`);
    renderApp(scenarios.afterRound1, { account: fakeSaves() });
    expect(
      await screen.findByText(/doesn't exist or was deleted/),
    ).toBeTruthy();
  });

  test("a shared simulation that fails to load can be retried", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    window.history.replaceState(null, "", `/s/${ID}`);
    const account = fakeSaves();
    let failing = true;
    const { user } = renderApp(scenarios.afterRound1, {
      account: (request, body) =>
        failing && request === `GET /api/saves/${ID}`
          ? new Response("", { status: 500 })
          : account(request, body),
    });
    const alert = await screen.findByRole("alert");

    failing = false;
    await user.click(within(alert).getByRole("button", { name: "Try again" }));
    expect(
      await screen.findByText(/doesn't exist or was deleted/),
    ).toBeTruthy();
  });

  test("loads the saves each time the account is opened", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const account = fakeSaves();
    let failing = true;
    const { user, fetchMock } = renderApp(scenarios.afterRound1, {
      account: (request, body) =>
        failing && request === "GET /api/saves"
          ? new Response("", { status: 500 })
          : account(request, body),
    });
    const open = await screen.findByRole("button", { name: "Account" });
    expect(fetchMock.mock.calls.some(([url]) => url === "/api/saves")).toBe(
      false,
    );
    await user.click(open);
    expect(await screen.findByText(/Your saves didn't load/)).toBeTruthy();

    failing = false;
    act(() => screen.getByRole<HTMLDialogElement>("dialog").close());
    await user.click(open);
    expect(await screen.findByText(/Nothing saved yet/)).toBeTruthy();
  });

  test("lists saves in the account and deletes one on the second click", async () => {
    const account = fakeSaves();
    account("POST /api/saves", { title: "Old one", snapshot: {} });
    const { user } = renderApp(scenarios.afterRound1, { account });
    await user.click(await screen.findByRole("button", { name: "Account" }));

    const link = await screen.findByRole("link", { name: "Old one" });
    expect(link.getAttribute("href")).toBe(`/s/${ID}`);
    await user.click(screen.getByRole("button", { name: "Delete Old one" }));
    await user.click(
      screen.getByRole("button", { name: "Permanently delete Old one" }),
    );
    expect(await screen.findByText(/Nothing saved yet/)).toBeTruthy();
  });
});

describe("refresh protection", () => {
  const DAY = 24 * 60 * 60 * 1000;
  const reload = (unmount: () => void) => {
    unmount();
    useStore.setState(useStore.getInitialState(), true);
  };
  const notice = () =>
    screen.queryByRole("region", { name: "Restored simulation" });

  test("a refresh keeps the simulation until it's reset", async () => {
    const first = renderApp(scenarios.afterRound1);
    await loaded();
    const actual = tower("Drivers");
    await first.user.click(addNextRace());
    await first.user.click(addNextRace());
    const projected = tower("Drivers");
    expect(projected).not.toEqual(actual);
    expect(notice()).toBeNull();
    reload(first.unmount);

    const { user, fetchMock } = renderApp(scenarios.afterRound1);
    await loaded();
    const seasonRequests = () =>
      fetchMock.mock.calls.filter(([url]) => /\/api\/\d/.test(String(url)));
    expect(tower("Drivers")).toEqual(projected);
    expect(seasonRequests()).toHaveLength(0);

    await user.click(within(notice()!).getByRole("button", { name: "Reset" }));
    await loaded();
    expect(tower("Drivers")).toEqual(actual);
    expect(seasonRequests()).toHaveLength(3);
    expect(notice()).toBeNull();
    expect(localStorage.length).toBe(0);
  });

  test("removing every race leaves nothing to restore", async () => {
    const { user } = renderApp(scenarios.afterRound1);
    await loaded();
    await user.click(addNextRace());
    expect(localStorage.length).toBe(1);
    await user.click(screen.getByRole("button", { name: /Remove last race/ }));
    expect(localStorage.length).toBe(0);
  });

  test.each([
    [
      "is over 3 days old",
      (stored: string) => {
        const data = JSON.parse(stored);
        return JSON.stringify({ ...data, savedAt: data.savedAt - 3 * DAY - 1 });
      },
    ],
    ["is damaged", () => "{"],
  ])("loads the latest data when the copy %s", async (_, change) => {
    const first = renderApp(scenarios.afterRound1);
    await loaded();
    const actual = tower("Drivers");
    await first.user.click(addNextRace());
    reload(first.unmount);
    const [key] = Object.keys(localStorage);
    localStorage.setItem(key, change(localStorage.getItem(key)!));

    renderApp(scenarios.afterRound1);
    await loaded();
    expect(tower("Drivers")).toEqual(actual);
    expect(notice()).toBeNull();
  });
});
