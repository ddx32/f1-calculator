// @vitest-environment node
import { expect, test, vi } from "vitest";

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
  expect(id).toMatch(/^[2-9b-z]{4}$/);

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

/** A PNG header of the given size, padded to look like a small file. */
function png(width = 1080, height = 1080) {
  const bytes = Buffer.alloc(300, 7);
  bytes.write("\x89PNG\r\n\x1a\n\0\0\0\rIHDR", 0, "latin1");
  bytes.writeUInt32BE(width, 16);
  bytes.writeUInt32BE(height, 20);
  return bytes;
}

const addImage = (cookie: string | undefined, id: string, image: string) =>
  call("PUT", `/api/saves/${id}/image`, { cookie, body: { image } });

test("serves the preview image exactly as uploaded, once", async () => {
  const cookie = await signIn("fan@example.com");
  const id = await saveOne(cookie);
  const path = `/s/${id}/image.png`;
  expect((await call("GET", path)).status).toBe(404);

  const image = png();
  const upload = () => addImage(cookie, id, image.toString("base64"));
  expect((await upload()).status).toBe(200);
  const response = await call("GET", path);
  expect(response.headers.get("Content-Type")).toBe("image/png");
  expect(Buffer.from(await response.arrayBuffer()).equals(image)).toBe(true);

  expect((await upload()).status).toBe(404);
  await call("DELETE", `/api/saves/${id}`, { cookie });
  expect((await call("GET", path)).status).toBe(404);
});

test("rejects images that aren't the owner's, a square PNG, or small", async () => {
  const cookie = await signIn("fan@example.com");
  const other = await signIn("other@example.com");
  const id = await saveOne(cookie);
  const valid = png().toString("base64");
  const status = async (image: string, as: string | undefined = cookie) =>
    (await addImage(as, id, image)).status;

  expect((await addImage(undefined, id, valid)).status).toBe(401);
  expect(await status(valid, other)).toBe(404);
  expect(await status(png(1200, 630).toString("base64"))).toBe(400);
  expect(await status(btoa("<svg onload=alert(1)>"))).toBe(400);
  expect(await status(`${valid.slice(0, 40)}<script>`)).toBe(400);
  expect(await status(valid + "A".repeat(400_100))).toBe(413);
  expect((await call("GET", `/s/${id}/image.png`)).status).toBe(404);
});

test("the public page has an escaped title and preview tags", async () => {
  const cookie = await signIn("fan@example.com");
  const id = await saveOne(cookie, `"><script>$&'`);
  const page = async () => {
    const response = await call("GET", `/s/${id}`);
    expect(response.status).toBe(200);
    expect(response.headers.get("ETag")).toBeNull();
    return response.text();
  };

  const html = await page();
  expect(html).toContain(
    "<title>&#34;&#62;&#60;script&#62;$&#38;&#39;</title>",
  );
  expect(html).not.toContain("<script>");
  expect(html).toContain('name="robots" content="noindex"');
  expect(html).not.toContain("og:image");
  expect(html).not.toContain("fan@example.com");

  await addImage(cookie, id, png().toString("base64"));
  expect(await page()).toContain(
    `property="og:image" content="https://f1calculator.com/s/${id}/image.png"`,
  );
});

test("an unknown public page is the app with a 404", async () => {
  const response = await call("GET", `/s/${"0".repeat(32)}`);
  expect(response.status).toBe(404);
  expect(await response.text()).toContain("<title>App</title>");
});

test("links get longer only when the short ones are taken", async () => {
  const cookie = await signIn("fan@example.com");
  const random = vi
    .spyOn(crypto, "getRandomValues")
    .mockImplementation((array) => array);
  try {
    expect(await saveOne(cookie)).toBe("2222");
    expect(await saveOne(cookie)).toBe("22222");
    expect(await saveOne(cookie)).toBe("222222");
  } finally {
    random.mockRestore();
  }
});

test("saves an edited past race on its own, but not one that doesn't add up", async () => {
  const cookie = await signIn("fan@example.com");
  const simulation = simulate();
  const actual = simulation.driverStandings
    // Not everyone in the standings has to have started.
    .DriverStandings!.slice(0, 3)
    .map(({ Driver, Constructors, points }, index) => ({
      Driver,
      Constructors,
      points,
      fastestLap: index === 0,
    }));
  const edited = structuredClone(
    createSnapshot({
      ...simulation,
      upcomingRaceResultList: [
        {
          RaceEvent: getEventsSchedule(simulation.raceSchedule)[0],
          results: actual.toReversed(),
          actual,
        },
      ],
    }),
  );
  const status = async (snapshot: unknown) =>
    (await save(cookie, { title: "Edited", snapshot })).status;

  expect(await status(edited)).toBe(201);
  const [race] = restoreSnapshot(
    SnapshotSchema.parse(JSON.parse(JSON.stringify(edited))),
  ).upcomingRaceResultList;
  expect(race.actual).toEqual(actual);

  const unknownTeam = structuredClone(edited);
  unknownTeam.results[0].actual![0].constructorId = "nobody";
  expect(await status(unknownTeam)).toBe(400);
  const missingDriver = structuredClone(edited);
  missingDriver.results[0].driverIds.pop();
  expect(await status(missingDriver)).toBe(400);
});
