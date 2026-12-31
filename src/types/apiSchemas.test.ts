import { expect, test } from "vitest";

import { getEventsSchedule } from "../api/transforms";
import { createSnapshot, SnapshotSchema } from "../services/snapshot";
import {
  ConstructorStandingsResponseSchema,
  DriverStandingsResponseSchema,
  RaceScheduleResponseSchema,
} from "./apiSchemas";

const constructor = { constructorId: "ferrari", name: "Ferrari" };
const standing = { points: "18.5", wins: "1" };
const standings = (list: object) => ({
  MRData: { StandingsTable: { StandingsLists: [{ round: "1", ...list }] } },
});

test("loads and saves a season that has only the fields the app reads", () => {
  const driverStandings = DriverStandingsResponseSchema.parse(
    standings({
      DriverStandings: [
        {
          ...standing,
          Driver: {
            driverId: "leclerc",
            code: "LEC",
            givenName: "Charles",
            familyName: "Leclerc",
          },
          Constructors: [constructor],
        },
      ],
    }),
  )!;
  const constructorStandings = ConstructorStandingsResponseSchema.parse(
    standings({
      ConstructorStandings: [{ ...standing, Constructor: constructor }],
    }),
  )!;
  const raceSchedule = RaceScheduleResponseSchema.parse({
    MRData: {
      RaceTable: {
        season: "2030",
        Races: [
          {
            season: "2030",
            round: "1",
            raceName: "Bahrain Grand Prix",
            Sprint: { date: "2030-03-02" },
          },
        ],
      },
    },
  });

  expect(driverStandings.DriverStandings[0]).toMatchObject({
    points: 18.5,
    wins: 1,
    position: NaN,
  });
  expect(raceSchedule.Races[0].Sprint).toEqual(new Date("2030-03-02"));

  const snapshot = createSnapshot({
    driverStandings,
    constructorStandings,
    raceSchedule,
    simulatedRaces: getEventsSchedule(raceSchedule).map((RaceEvent) => ({
      kind: "upcoming",
      RaceEvent,
      results: driverStandings.DriverStandings,
    })),
  });
  expect(
    SnapshotSchema.safeParse(JSON.parse(JSON.stringify(snapshot))).success,
  ).toBe(true);
});
