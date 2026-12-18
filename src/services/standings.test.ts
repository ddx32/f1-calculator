import { expect, test } from "vitest";

import { driverStandings } from "../../fixtures/standings";
import { upcomingRaceResults } from "../../fixtures/upcomingRaceResults";
import { getStandingsAfterRounds } from "./standings";

test("should calculate standings after a race (races)", () => {
  const afterRaceStandings = getStandingsAfterRounds(
    driverStandings,
    upcomingRaceResults,
  );

  expect(afterRaceStandings[3].Driver.driverId).toBe("russell");
  expect(afterRaceStandings[1].Driver.driverId).toBe("leclerc");
  expect(afterRaceStandings[0].wins).toBe(7);
});

test("drivers level on points are ordered by wins", () => {
  const [a, b] = driverStandings;
  const level = [
    { ...a, points: 100, wins: 1 },
    { ...b, points: 100, wins: 4 },
  ];

  const sorted = getStandingsAfterRounds(level, []);
  expect(sorted.map((s) => [s.Driver.driverId, s.position])).toEqual([
    [b.Driver.driverId, 1],
    [a.Driver.driverId, 2],
  ]);
});
