// @vitest-environment node
import { readFileSync } from "node:fs";

import { afterAll, beforeAll, beforeEach, expect, test, vi } from "vitest";
import { getPlatformProxy } from "wrangler";

import worker from "./index";

const ORIGIN = "https://f1calculator.com";
const START = new Date("2030-04-01T12:00:00Z");

let proxy: Awaited<ReturnType<typeof getPlatformProxy<Env>>>;
let env: Env;
let resend: ReturnType<typeof vi.fn<typeof fetch>>;

beforeAll(async () => {
  // A real, in-memory D1.
  proxy = await getPlatformProxy<Env>({ persist: false });
  env = { ...proxy.env, RESEND_API_KEY: "test-key" };
  const statements = readFileSync("migrations/0001_accounts.sql", "utf8")
    .replace(/^--.*$/gm, "")
    .split(";")
    .filter((sql) => sql.trim());
  await env.DB.batch(statements.map((sql) => env.DB.prepare(sql)));
});

afterAll(() => proxy.dispose());

beforeEach(async () => {
  await env.DB.batch(
    ["login_tokens", "sessions", "users"].map((table) =>
      env.DB.prepare(`DELETE FROM ${table}`),
    ),
  );
  vi.useFakeTimers({ toFake: ["Date"], now: START });
  resend = vi.fn<typeof fetch>(async () => Response.json({ id: "1" }));
  vi.stubGlobal("fetch", resend);
});

const advance = (seconds: number) =>
  vi.setSystemTime(Date.now() + seconds * 1000);

type Options = {
  body?: unknown;
  cookie?: string;
  ip?: string;
  origin?: string;
};

function call(
  method: string,
  path: string,
  { body, cookie, ip = "192.0.2.1", origin = ORIGIN }: Options = {},
): Promise<Response> {
  const headers = new Headers({ Origin: origin, "CF-Connecting-IP": ip });
  if (cookie) headers.set("Cookie", cookie);
  const request = new Request(`${ORIGIN}${path}`, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  return worker.fetch(request as Parameters<typeof worker.fetch>[0], env);
}

const requestLink = (email: string, options?: Options) =>
  call("POST", "/api/auth/link", { ...options, body: { email } });

/** The token in the most recently sent email. */
function emailedToken() {
  const { text } = JSON.parse(String(resend.mock.lastCall![1]!.body));
  return /\/#signin=([0-9a-f]{64})/.exec(text)![1];
}

const verify = (token: string) =>
  call("POST", "/api/auth/verify", { body: { token } });

async function signIn(email: string) {
  await requestLink(email);
  const response = await verify(emailedToken());
  expect(response.status).toBe(200);
  return response.headers.get("Set-Cookie")!.split(";")[0];
}

const me = async (cookie?: string) =>
  (
    (await (await call("GET", "/api/me", { cookie })).json()) as {
      user: unknown;
    }
  ).user;

const setUsername = async (cookie: string, username: unknown) =>
  (await call("PATCH", "/api/me", { cookie, body: { username } })).status;

test("signs up and signs back in to the same account, ignoring email case", async () => {
  const first = await signIn("Fan@Example.com");
  expect(await me(first)).toEqual({ email: "fan@example.com", username: null });
  await setUsername(first, "fan");

  const second = await signIn("fan@example.com");
  expect(await me(second)).toEqual({
    email: "fan@example.com",
    username: "fan",
  });
});

test("the session cookie is locked down and only hashes are stored", async () => {
  await requestLink("fan@example.com");
  const token = emailedToken();
  const stored = await env.DB.prepare("SELECT * FROM login_tokens").first();
  expect(JSON.stringify(stored)).not.toContain(token);

  const cookie = (await verify(token)).headers.get("Set-Cookie")!;
  expect(cookie).toMatch(/^__Host-session=.*HttpOnly; Secure; SameSite=Lax$/);
  const session = await env.DB.prepare("SELECT * FROM sessions").first();
  expect(JSON.stringify(session)).not.toContain(
    cookie.split(";")[0].split("=")[1],
  );
});

test("rejects reused, expired, unknown and malformed links", async () => {
  await signIn("fan@example.com");
  expect((await verify(emailedToken())).status).toBe(400);

  await requestLink("fan@example.com");
  advance(15 * 60);
  expect((await verify(emailedToken())).status).toBe(400);

  expect((await verify("0".repeat(64))).status).toBe(400);
  expect((await verify("nope")).status).toBe(400);
});

test("limits links per address and per IP, then recovers after an hour", async () => {
  // In parallel: the limit must hold without a gap between count and insert.
  const statuses = await Promise.all(
    Array.from({ length: 5 }, async (_, i) => {
      const response = await requestLink("fan@example.com", {
        ip: `192.0.2.${i}`,
      });
      return response.status;
    }),
  );
  expect(statuses.filter((status) => status === 200)).toHaveLength(3);
  expect(resend).toHaveBeenCalledTimes(3);

  for (let i = 0; i < 10; i++) {
    const response = await requestLink(`fan${i}@example.com`, { ip: "::1" });
    expect(response.status).toBe(200);
  }
  const blocked = await requestLink("other@example.com", { ip: "::1" });
  expect(blocked.status).toBe(429);

  advance(60 * 60);
  expect((await requestLink("fan@example.com")).status).toBe(200);
});

test("reports a failed email without counting it against the limit", async () => {
  resend.mockResolvedValue(new Response(null, { status: 429 }));
  for (let i = 0; i < 4; i++) {
    expect((await requestLink("fan@example.com")).status).toBe(502);
  }
});

test("rejects invalid email addresses", async () => {
  expect((await requestLink("not-an-email")).status).toBe(400);
  expect((await call("POST", "/api/auth/link")).status).toBe(400);
  expect(resend).not.toHaveBeenCalled();
});

test("sessions expire after 30 days and end on sign-out", async () => {
  const expiring = await signIn("fan@example.com");
  advance(30 * 24 * 60 * 60);
  expect(await me(expiring)).toBeNull();

  const cookie = await signIn("fan@example.com");
  await call("POST", "/api/auth/logout", { cookie });
  expect(await me(cookie)).toBeNull();
});

test("usernames are validated, unique ignoring case, and freed when cleared", async () => {
  const max = await signIn("max@example.com");
  const other = await signIn("other@example.com");

  for (const invalid of ["ab", "a".repeat(21), "has space", "Růžička", 42]) {
    expect(await setUsername(max, invalid)).toBe(400);
  }
  expect(await setUsername(max, "Max")).toBe(200);
  expect(await setUsername(max, "max")).toBe(200); // Own name, new case.
  expect(await setUsername(other, "MAX")).toBe(409);
  expect(await setUsername(max, null)).toBe(200);
  expect(await setUsername(other, "MAX")).toBe(200);
});

test("deleting an account removes the user and every session", async () => {
  const cookie = await signIn("fan@example.com");
  const elsewhere = await signIn("fan@example.com");
  expect((await call("DELETE", "/api/me", { cookie })).status).toBe(200);

  expect(await me(elsewhere)).toBeNull();
  expect(await env.DB.prepare("SELECT * FROM users").first()).toBeNull();
  expect(await env.DB.prepare("SELECT * FROM sessions").first()).toBeNull();
});

test("refuses cross-site writes and writes without a session", async () => {
  const cookie = await signIn("fan@example.com");
  const crossSite = await call("DELETE", "/api/me", {
    cookie,
    origin: "https://evil.example",
  });
  expect(crossSite.status).toBe(403);
  expect(await me(cookie)).not.toBeNull();
  expect((await call("DELETE", "/api/me")).status).toBe(401);
});

test("other API paths still go to the F1 API, without cookies", async () => {
  await call("GET", "/api/2030/races/", { cookie: "__Host-session=secret" });
  const [url, init] = resend.mock.lastCall!;
  expect(url).toBe("https://api.jolpi.ca/ergast/f1/2030/races/");
  expect(init?.headers).toBeUndefined();
});
