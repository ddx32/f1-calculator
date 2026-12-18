import { expect, test } from "vitest";

import { raceEvents } from "../../fixtures/raceEvents";
import { isSeasonOver } from "./getRemainingEvents";

test("season is over only after the final event", () => {
  expect(isSeasonOver(raceEvents, raceEvents.at(-1))).toBe(true);
  expect(isSeasonOver(raceEvents, raceEvents.at(-2))).toBe(false);
  expect(isSeasonOver(raceEvents, raceEvents[0])).toBe(false);
  expect(isSeasonOver(raceEvents, undefined)).toBe(false);
});
