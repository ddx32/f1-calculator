import { expect, test } from "vitest";

import { raceEvents } from "../../fixtures/raceEvents";
import { driverStandings } from "../../fixtures/standings";
import { TitleChance } from "../types/entities";
import { getStandingsWithTitleChance } from "./getTitleChance";

test("should calculate title chance", () => {
  expect(
    getStandingsWithTitleChance(driverStandings, raceEvents, raceEvents[2])[0]
      .titleChance,
  ).toBe(TitleChance.POTENTIAL);

  expect(
    getStandingsWithTitleChance(driverStandings, raceEvents, raceEvents[2])[2]
      .titleChance,
  ).toBe(TitleChance.POTENTIAL);

  expect(
    getStandingsWithTitleChance(driverStandings, raceEvents, raceEvents[24])[0]
      .titleChance,
  ).toBe(TitleChance.SECURED);

  expect(
    getStandingsWithTitleChance(driverStandings, raceEvents, raceEvents[24])[3]
      .titleChance,
  ).toBe(TitleChance.NONE);
});

test("a points tie at the end is decided on wins", () => {
  const [leader, rival] = driverStandings;
  const tied = [
    { ...leader, points: 300, wins: 3 },
    { ...rival, points: 300, wins: 2 },
  ];
  const finalEvent = raceEvents.at(-1)!;

  const [first, second] = getStandingsWithTitleChance(
    tied,
    raceEvents,
    finalEvent,
  );
  expect(first.titleChance).toBe(TitleChance.SECURED);
  expect(second.titleChance).toBe(TitleChance.NONE);
});

test("a tie ignores the wins of someone further back", () => {
  const [leader, rival, third] = driverStandings;
  const chances = getStandingsWithTitleChance(
    [
      { ...leader, points: 100, wins: 5 },
      { ...rival, points: 100, wins: 3 },
      { ...third, points: 90, wins: 7 },
    ],
    raceEvents,
    raceEvents.at(-1)!,
  ).map(({ titleChance }) => titleChance);

  expect(chances).toEqual([
    TitleChance.SECURED,
    TitleChance.NONE,
    TitleChance.NONE,
  ]);
});
