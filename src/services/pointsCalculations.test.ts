import { expect, test } from "vitest";

import { RaceType } from "../types/entities";
import { getPointsPerRace } from "./pointsCalculations";

test("returns points for a race result", () => {
  expect(getPointsPerRace(0)).toBe(25);
  expect(getPointsPerRace(4)).toBe(10);
  expect(getPointsPerRace(10)).toBe(0);
});

test("sprints score the top 8 only", () => {
  expect(getPointsPerRace(0, RaceType.SPRINT_RACE)).toBe(8);
  expect(getPointsPerRace(7, RaceType.SPRINT_RACE)).toBe(1);
  expect(getPointsPerRace(8, RaceType.SPRINT_RACE)).toBe(0);
});
