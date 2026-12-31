/**
 * A compact, synthetic 2030 season in raw Jolpica/Ergast API shape, so
 * rendering tests run the real fetch → Zod → transform → store pipeline.
 *
 * Calendar: R1 GP, R2 Sprint + GP, R3 GP, R4 GP (4 Grands Prix, 1 Sprint).
 * Teams: Mercedes and Ferrari (colour + logo) and Cadillac (colour, no
 * logo).
 */
import type {
  IConstructorStandings,
  IDriverStandings,
  IRace,
  IRaceResults,
  IRaceSchedule,
} from "../../src/types/apiSchemas";

const SEASON = "2030";

const mrData = (total: number) => ({
  xmlns: "",
  series: "f1",
  url: "https://api.jolpi.ca/ergast/f1/2030/",
  limit: "30",
  offset: "0",
  total: String(total),
});

const constructors = {
  mercedes: {
    constructorId: "mercedes",
    url: "https://en.wikipedia.org/wiki/Mercedes-Benz_in_Formula_One",
    name: "Mercedes",
    nationality: "German",
  },
  ferrari: {
    constructorId: "ferrari",
    url: "https://en.wikipedia.org/wiki/Scuderia_Ferrari",
    name: "Ferrari",
    nationality: "Italian",
  },
  cadillac: {
    constructorId: "cadillac",
    url: "https://en.wikipedia.org/wiki/Cadillac_in_Formula_One",
    name: "Cadillac F1 Team",
    nationality: "American",
  },
};

type TeamId = keyof typeof constructors;

const drivers = {
  russell: {
    number: "63",
    code: "RUS",
    givenName: "George",
    familyName: "Russell",
    team: "mercedes",
  },
  leclerc: {
    number: "16",
    code: "LEC",
    givenName: "Charles",
    familyName: "Leclerc",
    team: "ferrari",
  },
  antonelli: {
    number: "12",
    code: "ANT",
    givenName: "Andrea Kimi",
    familyName: "Antonelli",
    team: "mercedes",
  },
  bottas: {
    number: "77",
    code: "BOT",
    givenName: "Valtteri",
    familyName: "Bottas",
    team: "cadillac",
  },
} as const satisfies Record<string, { team: TeamId } & Record<string, string>>;

type DriverId = keyof typeof drivers;

function race(
  round: number,
  raceName: string,
  circuitId: string,
  date: string,
  sprint?: string,
): IRace {
  const at = (iso: string) => ({
    date: iso.slice(0, 10),
    time: iso.slice(11),
  });
  return {
    season: SEASON,
    round: String(round),
    raceName,
    Circuit: {
      circuitId,
      url: `https://en.wikipedia.org/wiki/${circuitId}`,
      circuitName: `${circuitId} circuit`,
      Location: { lat: 0, long: 0, locality: circuitId, country: "Testland" },
    },
    ...at(`${date}T13:00:00Z`),
    FirstPractice: at(`${date}T09:00:00Z`),
    Qualifying: at(`${date}T10:00:00Z`),
    ...(sprint ? { Sprint: at(sprint) } : {}),
  };
}

export const schedule: IRaceSchedule = {
  MRData: {
    ...mrData(4),
    RaceTable: {
      season: SEASON,
      Races: [
        race(1, "Bahrain Grand Prix", "bahrain", "2030-03-03"),
        race(
          2,
          "Emilia Romagna Grand Prix",
          "imola",
          "2030-03-17",
          "2030-03-16T14:30:00Z",
        ),
        race(3, "Italian Grand Prix", "monza", "2030-03-31"),
        race(4, "Abu Dhabi Grand Prix", "yas_marina", "2030-04-14"),
      ],
    },
  },
};

/** [driverId, points, wins] in championship order. */
type DriverRow = [DriverId, number, number];
/** [teamId, points, wins] in championship order. */
type TeamRow = [TeamId, number, number];

function driverStandings(round: number, rows: DriverRow[]): IDriverStandings {
  return {
    MRData: {
      ...mrData(rows.length),
      StandingsTable: {
        season: SEASON,
        round: String(round),
        StandingsLists: rows.length
          ? [
              {
                season: SEASON,
                round: String(round),
                DriverStandings: rows.map(([id, points, wins], i) => {
                  const d = drivers[id];
                  return {
                    position: String(i + 1),
                    positionText: String(i + 1),
                    points: String(points),
                    wins: String(wins),
                    Driver: {
                      driverId: id,
                      permanentNumber: d.number,
                      code: d.code,
                      url: `https://en.wikipedia.org/wiki/${d.familyName}`,
                      givenName: d.givenName,
                      familyName: d.familyName,
                      dateOfBirth: "2000-01-01",
                      nationality: "Testish",
                    },
                    Constructors: [constructors[d.team]],
                  };
                }),
              },
            ]
          : [],
      },
    },
  };
}

function constructorStandings(
  round: number,
  rows: TeamRow[],
): IConstructorStandings {
  return {
    MRData: {
      ...mrData(rows.length),
      StandingsTable: {
        season: SEASON,
        round: String(round),
        StandingsLists: rows.length
          ? [
              {
                season: SEASON,
                round: String(round),
                ConstructorStandings: rows.map(([id, points, wins], i) => ({
                  position: String(i + 1),
                  positionText: String(i + 1),
                  points: String(points),
                  wins: String(wins),
                  Constructor: constructors[id],
                })),
              },
            ]
          : [],
      },
    },
  };
}

/** Any round's result: Russell, Leclerc, Antonelli, Bottas. A Sprint's if asked. */
export function raceResults(isSprint: boolean): IRaceResults {
  const points = isSprint ? [8, 7, 6, 5] : [25, 18, 15, 12];
  const results = (["russell", "leclerc", "antonelli", "bottas"] as const).map(
    (driverId, index) => ({
      points: points[index],
      Driver: { driverId },
      Constructor: constructors[drivers[driverId].team],
    }),
  );
  return {
    MRData: {
      RaceTable: {
        Races: [isSprint ? { SprintResults: results } : { Results: results }],
      },
    },
  };
}

export type SeasonResponses = {
  drivers: IDriverStandings;
  constructors: IConstructorStandings;
  schedule: IRaceSchedule;
};

export type Scenario = SeasonResponses & {
  /** What Date.now() returns while the scenario renders; its year is the
   * season the app requests first. */
  now: string;
  /** Served for the year before `now`'s (the off-season fallback). Any
   * other year gets an empty season. */
  previousSeason?: SeasonResponses;
};

/** What the API returns for a season with no results (or no calendar) yet. */
export function emptySeason(season: string): SeasonResponses {
  const standingsTable = {
    season,
    round: "0",
    StandingsLists: [],
  };
  return {
    drivers: { MRData: { ...mrData(0), StandingsTable: standingsTable } },
    constructors: { MRData: { ...mrData(0), StandingsTable: standingsTable } },
    schedule: { MRData: { ...mrData(0), RaceTable: { season, Races: [] } } },
  };
}

export const scenarios = {
  /** Before round 1: the API has the calendar but no standings yet, and
   * there's no previous season to fall back to. */
  preSeason: {
    now: "2030-02-20T12:00:00Z",
    drivers: driverStandings(0, []),
    constructors: constructorStandings(0, []),
    schedule,
  },

  /** After round 1. Next event is the R2 sprint; everyone can still win. */
  afterRound1: {
    now: "2030-03-10T12:00:00Z",
    drivers: driverStandings(1, [
      ["russell", 25, 1],
      ["leclerc", 18, 0],
      ["antonelli", 15, 0],
      ["bottas", 12, 0],
    ]),
    constructors: constructorStandings(1, [
      ["mercedes", 40, 1],
      ["ferrari", 18, 0],
      ["cadillac", 12, 0],
    ]),
    schedule,
  },

  /**
   * Between the R2 sprint and the R2 GP. Standings say round 2, but the GP
   * hasn't happened yet, so the last round must resolve to the sprint.
   */
  afterSprint: {
    now: "2030-03-16T18:00:00Z",
    drivers: driverStandings(2, [
      ["russell", 33, 1],
      ["leclerc", 25, 0],
      ["antonelli", 21, 0],
      ["bottas", 17, 0],
    ]),
    constructors: constructorStandings(2, [
      ["mercedes", 54, 1],
      ["ferrari", 25, 0],
      ["cadillac", 17, 0],
    ]),
    schedule,
  },

  /**
   * After round 3 with one GP (25 pts) left. Russell's 30-point lead is
   * unbeatable, so his title is secured; Mercedes' likewise.
   */
  titleDecided: {
    now: "2030-04-05T12:00:00Z",
    drivers: driverStandings(3, [
      ["russell", 100, 3],
      ["leclerc", 70, 0],
      ["antonelli", 40, 0],
      ["bottas", 20, 0],
    ]),
    constructors: constructorStandings(3, [
      ["mercedes", 140, 3],
      ["ferrari", 70, 0],
      ["cadillac", 20, 0],
    ]),
    schedule,
  },

  /**
   * The finale has been raced, but the API hasn't published round 4
   * standings yet: the season must not be treated as over.
   */
  finaleNotYetInStandings: {
    now: "2030-04-14T18:00:00Z",
    drivers: driverStandings(3, [
      ["russell", 70, 2],
      ["leclerc", 60, 1],
      ["antonelli", 40, 0],
      ["bottas", 20, 0],
    ]),
    constructors: constructorStandings(3, [
      ["mercedes", 110, 2],
      ["ferrari", 60, 1],
      ["cadillac", 20, 0],
    ]),
    schedule,
  },

  /** All four rounds done and published, with Cadillac's driver champion. */
  seasonComplete: {
    now: "2030-04-20T12:00:00Z",
    drivers: driverStandings(4, [
      ["bottas", 95, 3],
      ["russell", 90, 1],
      ["leclerc", 60, 0],
      ["antonelli", 40, 0],
    ]),
    constructors: constructorStandings(4, [
      ["mercedes", 130, 1],
      ["cadillac", 95, 3],
      ["ferrari", 60, 0],
    ]),
    schedule,
  },
} satisfies Record<string, Scenario>;

/** The same calendar with the sprint dropped. */
const scheduleWithoutSprints: IRaceSchedule = {
  MRData: {
    ...schedule.MRData,
    RaceTable: {
      ...schedule.MRData.RaceTable,
      Races: schedule.MRData.RaceTable.Races.map((race) => {
        const copy = { ...race };
        delete copy.Sprint;
        return copy;
      }),
    },
  },
};

/** Season complete with no sprints, won by a team that has colour data. */
export const seasonCompleteNoSprints: Scenario = {
  ...scenarios.seasonComplete,
  drivers: driverStandings(4, [
    ["russell", 95, 3],
    ["bottas", 90, 1],
    ["leclerc", 60, 0],
    ["antonelli", 40, 0],
  ]),
  schedule: scheduleWithoutSprints,
};

/**
 * January 2031: the new season has no standings (or calendar) yet, so the
 * app falls back to the completed 2030 season.
 */
export const offSeason: Scenario = {
  now: "2031-01-05T12:00:00Z",
  ...emptySeason("2031"),
  previousSeason: scenarios.seasonComplete,
};

export const changelogMarkdown = `### 2030-01-01

- Added a test changelog entry.
`;
