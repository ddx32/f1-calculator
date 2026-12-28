// @vitest-environment node
import { expect, test } from "vitest";

import { scenarios } from "../fixtures/api/season2030";
import {
  getEventsSchedule,
  transformConstructorStandings,
  transformDriverStandings,
  transformRaceSchedule,
} from "../src/api/transforms";
import {
  createSnapshot,
  restoreSnapshot,
  SnapshotSchema,
} from "../src/services/snapshot";
import {
  ConstructorStandingsResponseSchema,
  DriverStandingsResponseSchema,
  RaceScheduleResponseSchema,
} from "../src/types/apiSchemas";
import { call, me, signIn } from "./test/harness";

/** Round 1 is real; the Sprint and Grand Prix of round 2 are simulated. */
function simulate() {
  const { drivers, constructors, schedule } = scenarios.afterRound1;
  const driverStandings = transformDriverStandings(
    DriverStandingsResponseSchema.parse(drivers),
  )!;
  const raceSchedule = transformRaceSchedule(
    RaceScheduleResponseSchema.parse(schedule),
  )!;
  const reversed = driverStandings.DriverStandings!.toReversed();
  return {
    driverStandings,
    constructorStandings: transformConstructorStandings(
      ConstructorStandingsResponseSchema.parse(constructors),
    )!,
    raceSchedule,
    upcomingRaceResultList: getEventsSchedule(raceSchedule)
      .filter((event) => event.Race.round === 2)
      .map((RaceEvent) => ({
        RaceEvent,
        results: reversed.map(({ Driver, Constructors }, index) => ({
          Driver,
          Constructors,
          fastestLap: index === 0,
        })),
      })),
  };
}

const snapshot = () => structuredClone(createSnapshot(simulate()));

const save = (cookie: string | undefined, body: unknown) =>
  call("POST", "/api/saves", { cookie, body });

async function saveOne(cookie: string, title = "My season") {
  const response = await save(cookie, { title, snapshot: snapshot() });
  expect(response.status).toBe(201);
  return ((await response.json()) as { id: string }).id;
}

const list = async (cookie: string) =>
  (
    (await (await call("GET", "/api/saves", { cookie })).json()) as {
      saves: { id: string; title: string }[];
    }
  ).saves;

test("a saved simulation comes back the same, for anyone with the link", async () => {
  const cookie = await signIn("fan@example.com");
  const id = await saveOne(cookie, "  Reverse grid ");
  expect(id).toMatch(/^[0-9a-f]{32}$/);

  const response = await call("GET", `/api/saves/${id}`);
  const body = (await response.json()) as { snapshot: unknown };
  expect(body).toMatchObject({ title: "Reverse grid", username: null });
  expect(JSON.stringify(body)).not.toContain("fan@example.com");

  const restored = restoreSnapshot(SnapshotSchema.parse(body.snapshot));
  const original = simulate();
  expect(
    restored.upcomingRaceResultList.map(({ RaceEvent, results }) => [
      RaceEvent.id,
      RaceEvent.eventType,
      results.map(({ Driver }) => Driver.driverId),
    ]),
  ).toEqual(
    original.upcomingRaceResultList.map(({ RaceEvent, results }) => [
      RaceEvent.id,
      RaceEvent.eventType,
      results.map(({ Driver }) => Driver.driverId),
    ]),
  );
  expect(restored.driverStandings.map(({ points }) => points)).toEqual(
    original.driverStandings.DriverStandings!.map(({ points }) => points),
  );
});

test("shows the author's current username", async () => {
  const cookie = await signIn("fan@example.com");
  const id = await saveOne(cookie);
  const author = async () =>
    (
      (await (await call("GET", `/api/saves/${id}`)).json()) as {
        username: string | null;
      }
    ).username;

  await call("PATCH", "/api/me", { cookie, body: { username: "fan" } });
  expect(await author()).toBe("fan");
  await call("PATCH", "/api/me", { cookie, body: { username: null } });
  expect(await author()).toBeNull();
});

test("only the owner can list and delete a save", async () => {
  const owner = await signIn("owner@example.com");
  const other = await signIn("other@example.com");
  const id = await saveOne(owner);

  expect(await list(owner)).toMatchObject([{ id, title: "My season" }]);
  expect(await list(other)).toEqual([]);
  expect((await call("GET", "/api/saves")).status).toBe(401);

  const path = `/api/saves/${id}`;
  expect((await call("DELETE", path)).status).toBe(401);
  expect((await call("DELETE", path, { cookie: other })).status).toBe(404);
  expect((await call("GET", path)).status).toBe(200);
  expect((await call("DELETE", path, { cookie: owner })).status).toBe(200);
  expect((await call("GET", path)).status).toBe(404);
});

test("rejects signed-out, malformed, inconsistent and oversized saves", async () => {
  const cookie = await signIn("fan@example.com");
  const status = async (body: unknown) => (await save(cookie, body)).status;

  expect(
    (await save(undefined, { title: "x", snapshot: snapshot() })).status,
  ).toBe(401);
  expect(await status({ title: " ", snapshot: snapshot() })).toBe(400);
  expect(await status({ title: "x", snapshot: {} })).toBe(400);

  const nothingSimulated = { ...snapshot(), results: [] };
  expect(await status({ title: "x", snapshot: nothingSimulated })).toBe(400);

  const unknownEvent = snapshot();
  unknownEvent.results[0].eventId = "99";
  expect(await status({ title: "x", snapshot: unknownEvent })).toBe(400);

  const repeatedDriver = snapshot();
  const order = repeatedDriver.results[0].driverIds;
  order[0] = order[1];
  expect(await status({ title: "x", snapshot: repeatedDriver })).toBe(400);

  const missingTeam = snapshot();
  missingTeam.constructorStandings.ConstructorStandings!.pop();
  expect(await status({ title: "x", snapshot: missingTeam })).toBe(400);

  expect(
    await status({
      title: "x",
      snapshot: snapshot(),
      padding: "x".repeat(150_000),
    }),
  ).toBe(413);
  expect(await list(cookie)).toEqual([]);
});

test("keeps at most 20 saves per user, even in parallel", async () => {
  const cookie = await signIn("fan@example.com");
  for (let i = 0; i < 18; i++) await saveOne(cookie);

  const statuses = await Promise.all(
    Array.from({ length: 4 }, async () => {
      const body = { title: "x", snapshot: snapshot() };
      return (await save(cookie, body)).status;
    }),
  );
  expect(statuses.sort()).toEqual([201, 201, 409, 409]);
});

test("deleting the account deletes its saves", async () => {
  const cookie = await signIn("fan@example.com");
  const id = await saveOne(cookie);
  await call("DELETE", "/api/me", { cookie });
  expect(await me(cookie)).toBeNull();
  expect((await call("GET", `/api/saves/${id}`)).status).toBe(404);
});
