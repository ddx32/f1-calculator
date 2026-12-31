import { expect, test } from "vitest";

import { scenarios } from "../../fixtures/api/season2030";
import {
  getEventsSchedule,
  transformDriverStandings,
  transformRaceSchedule,
} from "../api/transforms";
import {
  DriverStandingsResponseSchema,
  RaceScheduleResponseSchema,
} from "../types/apiSchemas";
import { getTitleRace } from "./titleRace";

const { drivers, schedule } = scenarios.afterRound1;
const standings = transformDriverStandings(
  DriverStandingsResponseSchema.parse(drivers),
)!.DriverStandings!;
const events = getEventsSchedule(
  transformRaceSchedule(RaceScheduleResponseSchema.parse(schedule))!,
);

test("the leader reaches the finish line only when the season ends", () => {
  const early = getTitleRace(standings, events, events[0]);
  expect(early.finish).toBeGreaterThan(standings[0].points);
  expect(early.cars[0].progress).toBeLessThan(1);

  const final = getTitleRace(standings, events, events.at(-1)!);
  expect(final.finish).toBe(standings[0].points);
  expect(final.cars[0].progress).toBe(1);
  expect(final.cars[1].progress).toBe(standings[1].points / final.finish);
});
