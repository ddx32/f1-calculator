import { expect, test } from "vitest";

import { driverStandings } from "../../fixtures/standings";
import { upcomingRaceResults } from "../../fixtures/upcomingRaceResults";
import { RaceEvent, RaceType, UpcomingRaceResult } from "../types/entities";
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

test("an edited past race swaps what each place really paid", () => {
  const [a, b] = driverStandings.map((s) => ({ ...s, points: 50, wins: 2 }));
  const entry = (s: typeof a, points: number) => ({
    Driver: s.Driver,
    Constructors: s.Constructors,
    fastestLap: false,
    points,
  });
  const edit = (eventType: RaceType) => {
    // Half points, as in a race stopped early.
    const actual = [entry(a, 12.5), entry(b, 9)];
    const result: UpcomingRaceResult = {
      RaceEvent: { eventType } as RaceEvent,
      results: actual.toReversed(),
      actual,
    };
    return getStandingsAfterRounds([a, b], [result]).map((s) => [
      s.Driver.driverId,
      s.points,
      s.wins,
    ]);
  };

  expect(edit(RaceType.GRAND_PRIX)).toEqual([
    [b.Driver.driverId, 53.5, 3],
    [a.Driver.driverId, 46.5, 1],
  ]);
  // Sprint wins don't count towards the championship's wins.
  expect(edit(RaceType.SPRINT_RACE).map(([, , wins]) => wins)).toEqual([2, 2]);
});
