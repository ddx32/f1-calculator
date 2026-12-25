// @vitest-environment node
import { expect, test } from "vitest";

import {
  advance,
  call,
  emailedToken,
  env,
  me,
  requestLink,
  resend,
  signIn,
  verify,
} from "./test/harness";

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
