import { expect, test } from "vitest";

import { scenarios } from "../../../fixtures/api/season2030";
import { getEventsSchedule } from "../../api/transforms";
import {
  ConstructorStandingsResponseSchema,
  DriverStandingsResponseSchema,
  RaceScheduleResponseSchema,
} from "../../types/apiSchemas";
import { getReadableColor, getShareImageData } from "./shareImage";

test("ranks the simulated standings and marks champions only once decided", () => {
  const { drivers, constructors, schedule } = scenarios.afterRound1;
  const driverStandings =
    DriverStandingsResponseSchema.parse(drivers)!.DriverStandings.toReversed();
  const eventSchedule = getEventsSchedule(
    RaceScheduleResponseSchema.parse(schedule),
  );
  const simulate = (rounds: number[]) =>
    getShareImageData("Title", {
      eventSchedule,
      lastEvent: eventSchedule.findLast((event) =>
        rounds.includes(event.Race.round),
      )!,
      driverStandings,
      constructorStandings:
        ConstructorStandingsResponseSchema.parse(constructors)!
          .ConstructorStandings,
      simulatedRaces: eventSchedule
        .filter((event) => rounds.includes(event.Race.round))
        .map((RaceEvent) => ({
          kind: "upcoming",
          RaceEvent,
          results: driverStandings.map(({ Driver, Constructors }) => ({
            Driver,
            Constructors,
          })),
        })),
    });

  const midSeason = simulate([2]);
  expect(midSeason.detail).toMatch(/^Projected standings after the 2030 .+/);
  expect(midSeason.drivers.some((row) => row.isChampion)).toBe(false);

  const full = simulate([2, 3, 4]);
  const points = full.drivers.map((row) => row.points);
  expect(points).toEqual(points.toSorted((a, b) => b - a));
  expect(full.drivers.map((row) => row.isChampion).indexOf(true)).toBe(0);
  expect(full.drivers.filter((row) => row.isChampion)).toHaveLength(1);
  expect(full.constructors.filter((row) => row.isChampion)).toHaveLength(1);
});

test("picks readable text for light and dark team colours", () => {
  expect(getReadableColor("#FF9800")).toBe("#000000");
  expect(getReadableColor("#0A1248")).toBe("#FFFFFF");
});
