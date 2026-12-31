import { expect, test } from "vitest";

import { raceEvents } from "../../fixtures/raceEvents";
import { sprintWeekendSchedule } from "../../fixtures/sprintWeekend";
import { driverStandings } from "../../fixtures/standings";
import { getLastRound, isSeasonOver } from "./getRemainingEvents";

test("season is over only after the final event", () => {
  expect(isSeasonOver(raceEvents, raceEvents.at(-1))).toBe(true);
  expect(isSeasonOver(raceEvents, raceEvents.at(-2))).toBe(false);
  expect(isSeasonOver(raceEvents, raceEvents[0])).toBe(false);
  expect(isSeasonOver(raceEvents, undefined)).toBe(false);
});

// Round 4 has a Sprint.
test.each([
  ["no races yet", 0, [0, 0], undefined],
  ["after a normal Grand Prix", 3, [2, 1], "3"],
  ["after the Sprint, whatever the time", 4, [2, 1], "4-s"],
  ["once the Grand Prix is in the standings", 4, [2, 2], "4"],
])("last round: %s", (_, round, wins, expected) => {
  const standings = {
    season: "2022",
    round,
    DriverStandings: wins.map((count, index) => ({
      ...driverStandings[index],
      wins: count,
    })),
  };
  expect(getLastRound(sprintWeekendSchedule, standings)?.id).toBe(expected);
});
