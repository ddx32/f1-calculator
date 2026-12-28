import { readdirSync, readFileSync } from "node:fs";

import { afterAll, beforeAll, beforeEach, expect, vi } from "vitest";
import { getPlatformProxy } from "wrangler";

import worker from "../index";

// Runs the Worker in Node against a real, in-memory D1. Import it from tests
// that have `@vitest-environment node`.

const ORIGIN = "https://f1calculator.com";
const START = new Date("2030-04-01T12:00:00Z");

let proxy: Awaited<ReturnType<typeof getPlatformProxy<Env>>>;
export let env: Env;
export let resend: ReturnType<typeof vi.fn<typeof fetch>>;

beforeAll(async () => {
  proxy = await getPlatformProxy<Env>({ persist: false });
  env = {
    ...proxy.env,
    RESEND_API_KEY: "test-key",
    ASSETS: {
      fetch: async () =>
        new Response("<head><title>App</title></head><body></body>", {
          headers: { "Content-Type": "text/html", ETag: '"asset"' },
        }),
    } as unknown as Fetcher,
  };
  const statements = readdirSync("migrations")
    .sort()
    .map((file) => readFileSync(`migrations/${file}`, "utf8"))
    .join("\n")
    .replace(/^--.*$/gm, "")
    .split(";")
    .filter((sql) => sql.trim());
  await env.DB.batch(statements.map((sql) => env.DB.prepare(sql)));
});

afterAll(() => proxy.dispose());

beforeEach(async () => {
  await env.DB.batch(
    ["login_tokens", "saves", "sessions", "users"].map((table) =>
      env.DB.prepare(`DELETE FROM ${table}`),
    ),
  );
  vi.useFakeTimers({ toFake: ["Date"], now: START });
  resend = vi.fn<typeof fetch>(async () => Response.json({ id: "1" }));
  vi.stubGlobal("fetch", resend);
});

export const advance = (seconds: number) =>
  vi.setSystemTime(Date.now() + seconds * 1000);

export type Options = {
  body?: unknown;
  cookie?: string;
  ip?: string;
  origin?: string;
};

export function call(
  method: string,
  path: string,
  { body, cookie, ip = "192.0.2.1", origin = ORIGIN }: Options = {},
): Promise<Response> {
  const headers = new Headers({ Origin: origin, "CF-Connecting-IP": ip });
  if (cookie) headers.set("Cookie", cookie);
  const json = body === undefined ? undefined : JSON.stringify(body);
  if (json) headers.set("Content-Length", String(Buffer.byteLength(json)));
  const request = new Request(`${ORIGIN}${path}`, {
    method,
    headers,
    body: json,
  });
  return worker.fetch(request as Parameters<typeof worker.fetch>[0], env);
}

export const requestLink = (email: string, options?: Options) =>
  call("POST", "/api/auth/link", { ...options, body: { email } });

/** The token in the most recently sent email. */
export function emailedToken() {
  const { text } = JSON.parse(String(resend.mock.lastCall![1]!.body));
  return /\/#signin=([0-9a-f]{64})/.exec(text)![1];
}

export const verify = (token: string) =>
  call("POST", "/api/auth/verify", { body: { token } });

export async function signIn(email: string) {
  await requestLink(email);
  const response = await verify(emailedToken());
  expect(response.status).toBe(200);
  return response.headers.get("Set-Cookie")!.split(";")[0];
}

export const me = async (cookie?: string) =>
  (
    (await (await call("GET", "/api/me", { cookie })).json()) as {
      user: unknown;
    }
  ).user;
