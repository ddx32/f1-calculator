import { expect, test } from "vitest";

import save from "../../fixtures/save.json";
import { getShareImageData } from "../features/share/shareImage";
import { createSnapshot, restoreSnapshot, SnapshotSchema } from "./snapshot";

// The fixture is frozen: saves in the database and in browsers look like this.
// If a test here fails, fix the code, not the fixture. Round 1 is an edited
// past race and the Sprint of round 2 is simulated, both in reverse order.

test("an existing save still opens with the same projected standings", () => {
  const restored = restoreSnapshot(SnapshotSchema.parse(save));

  expect(restored.eventSchedule.map(({ id }) => id)).toEqual([
    "1",
    "2-s",
    "2",
    "3",
    "4",
  ]);
  expect(
    restored.driverStandings.map(({ Driver, position, points, wins }) => [
      Driver.driverId,
      position,
      points,
      wins,
    ]),
  ).toEqual([
    ["russell", 1, 25, 1],
    ["leclerc", 2, 18, 0],
    ["antonelli", 3, 15, 0],
    // Saved without a position, as for unclassified drivers.
    ["bottas", NaN, 12, 0],
  ]);

  const projected = getShareImageData("Title", {
    ...restored,
    lastEvent: restored.eventSchedule[1],
  });
  const points = (rows: { name: string; points: number }[]) =>
    rows.map(({ name, points }) => [name, points]);
  expect(points(projected.drivers)).toEqual([
    ["Valtteri Bottas", 33],
    ["Andrea Kimi Antonelli", 25],
    ["Charles Leclerc", 21],
    ["George Russell", 17],
  ]);
  expect(points(projected.constructors)).toEqual([
    ["Mercedes", 42],
    ["Cadillac F1 Team", 33],
    ["Ferrari", 21],
  ]);
});

test("saving a restored simulation gives the same save", () => {
  const snapshot = SnapshotSchema.parse(save);
  const saved = createSnapshot({
    ...restoreSnapshot(snapshot),
    driverStandings: snapshot.driverStandings,
    constructorStandings: snapshot.constructorStandings,
    raceSchedule: snapshot.raceSchedule,
  });
  const stored = SnapshotSchema.parse(JSON.parse(JSON.stringify(saved)));
  expect(JSON.parse(JSON.stringify(stored))).toEqual(save);
});
