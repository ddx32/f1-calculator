import { z } from "zod";

const LINK_LIFETIME = 15 * 60;
const RATE_WINDOW = 60 * 60;
const MAX_LINKS_PER_EMAIL = 3;
// ponytail: exact-IP limit, which IPv6 rotation gets around; add Turnstile if
// bots start burning the daily email quota.
const MAX_LINKS_PER_IP = 10;
const SESSION_LIFETIME = 30 * 24 * 60 * 60;
const SESSION_COOKIE = "__Host-session";

const LinkRequest = z.object({
  email: z.string().trim().toLowerCase().max(254).pipe(z.email()),
});
const VerifyRequest = z.object({ token: z.string().regex(/^[0-9a-f]{64}$/) });
const ProfileRequest = z.object({
  username: z
    .string()
    .regex(/^[A-Za-z0-9_]{3,20}$/)
    .nullable(),
});

type User = { id: number; email: string; username: string | null };

const now = () => Math.floor(Date.now() / 1000);

const toHex = (bytes: Uint8Array) =>
  Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");

const createToken = () => toHex(crypto.getRandomValues(new Uint8Array(32)));

const hash = async (token: string) =>
  toHex(
    new Uint8Array(
      await crypto.subtle.digest("SHA-256", new TextEncoder().encode(token)),
    ),
  );

const reply = (status: number, body: unknown, cookie?: string) =>
  Response.json(body, {
    status,
    headers: {
      "Cache-Control": "no-store",
      ...(cookie && { "Set-Cookie": cookie }),
    },
  });

const sessionCookie = (token: string, maxAge: number) =>
  `${SESSION_COOKIE}=${token}; Path=/; Max-Age=${maxAge}; HttpOnly; Secure; SameSite=Lax`;

const clearedCookie = sessionCookie("", 0);

function readSessionToken(request: Request) {
  return request.headers
    .get("Cookie")
    ?.split("; ")
    .find((cookie) => cookie.startsWith(`${SESSION_COOKIE}=`))
    ?.slice(SESSION_COOKIE.length + 1);
}

async function getUser(request: Request, env: Env) {
  const token = readSessionToken(request);
  if (!token) return null;
  return env.DB.prepare(
    `SELECT users.id, users.email, users.username
     FROM sessions JOIN users ON users.id = sessions.user_id
     WHERE sessions.token_hash = ? AND sessions.expires_at > ?`,
  )
    .bind(await hash(token), now())
    .first<User>();
}

async function parseBody<T>(request: Request, schema: z.ZodType<T>) {
  const body = await request.json().catch(() => undefined);
  return schema.safeParse(body).data;
}

async function sendLink(env: Env, email: string, link: string) {
  if (!env.RESEND_API_KEY && new URL(link).hostname === "localhost") {
    console.log(`Sign-in link for ${email}: ${link}`);
    return true;
  }

  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${env.RESEND_API_KEY}`,
        "Content-Type": "application/json",
        // Resend rejects requests without one, and Workers don't add it.
        "User-Agent": "race-calculator",
      },
      body: JSON.stringify({
        from: "F1 Championship Calculator <login@f1calculator.com>",
        to: [email],
        subject: "Your sign-in link",
        text: `Open this link to sign in to F1 Championship Calculator:\n\n${link}\n\nIt works once and expires in 15 minutes. If you didn't ask for it, you can ignore this email.`,
      }),
    });
    if (!response.ok) {
      console.error({ message: "Resend error", status: response.status });
    }
    return response.ok;
  } catch (error) {
    console.error({ message: "Resend unreachable", error: String(error) });
    return false;
  }
}

async function requestLink(request: Request, env: Env) {
  const body = await parseBody(request, LinkRequest);
  if (!body) return reply(400, { error: "Enter a valid email address." });

  const token = createToken();
  const tokenHash = await hash(token);
  const ip = request.headers.get("CF-Connecting-IP") ?? "unknown";
  const windowStart = now() - RATE_WINDOW;

  // Counting inside the insert keeps parallel requests within the limits.
  const [, inserted] = await env.DB.batch([
    env.DB.prepare("DELETE FROM login_tokens WHERE created_at <= ?").bind(
      windowStart,
    ),
    env.DB.prepare(
      `INSERT INTO login_tokens (token_hash, email, ip, created_at)
       SELECT ?1, ?2, ?3, ?4
       WHERE (SELECT COUNT(*) FROM login_tokens WHERE email = ?2) < ?5
         AND (SELECT COUNT(*) FROM login_tokens WHERE ip = ?3) < ?6`,
    ).bind(
      tokenHash,
      body.email,
      ip,
      now(),
      MAX_LINKS_PER_EMAIL,
      MAX_LINKS_PER_IP,
    ),
  ]);
  if (!inserted.meta.changes) {
    return reply(429, {
      error: "Too many sign-in links requested. Try again in an hour.",
    });
  }

  // In the fragment, so the token never reaches server logs or referrers.
  const link = `${new URL(request.url).origin}/#signin=${token}`;
  if (!(await sendLink(env, body.email, link))) {
    await env.DB.prepare("DELETE FROM login_tokens WHERE token_hash = ?")
      .bind(tokenHash)
      .run();
    return reply(502, {
      error: "The email couldn't be sent. Try again later.",
    });
  }
  return reply(200, {});
}

async function verifyLink(request: Request, env: Env) {
  const body = await parseBody(request, VerifyRequest);
  // Deleting and reading in one statement makes the link single-use.
  const login =
    body &&
    (await env.DB.prepare(
      "DELETE FROM login_tokens WHERE token_hash = ? AND created_at > ? RETURNING email",
    )
      .bind(await hash(body.token), now() - LINK_LIFETIME)
      .first<{ email: string }>());
  if (!login) {
    return reply(400, {
      error: "This link has expired or was already used. Request a new one.",
    });
  }

  const session = createToken();
  await env.DB.batch([
    env.DB.prepare("DELETE FROM sessions WHERE expires_at <= ?").bind(now()),
    env.DB.prepare(
      "INSERT INTO users (email, created_at) VALUES (?, ?) ON CONFLICT (email) DO NOTHING",
    ).bind(login.email, now()),
    env.DB.prepare(
      `INSERT INTO sessions (token_hash, user_id, expires_at)
       SELECT ?, id, ? FROM users WHERE email = ?`,
    ).bind(await hash(session), now() + SESSION_LIFETIME, login.email),
  ]);
  return reply(200, {}, sessionCookie(session, SESSION_LIFETIME));
}

async function signOut(request: Request, env: Env) {
  const token = readSessionToken(request);
  if (token) {
    await env.DB.prepare("DELETE FROM sessions WHERE token_hash = ?")
      .bind(await hash(token))
      .run();
  }
  return reply(200, {}, clearedCookie);
}

async function setUsername(request: Request, env: Env, user: User) {
  const body = await parseBody(request, ProfileRequest);
  if (!body) {
    return reply(400, {
      error: "Use 3 to 20 letters, digits or underscores.",
    });
  }
  const { meta } = await env.DB.prepare(
    "UPDATE OR IGNORE users SET username = ? WHERE id = ?",
  )
    .bind(body.username, user.id)
    .run();
  if (!meta.changes) return reply(409, { error: "That username is taken." });
  return reply(200, { user: { email: user.email, username: body.username } });
}

async function deleteAccount(env: Env, user: User) {
  await env.DB.batch([
    env.DB.prepare("DELETE FROM login_tokens WHERE email = ?").bind(user.email),
    env.DB.prepare("DELETE FROM users WHERE id = ?").bind(user.id),
  ]);
  return reply(200, {}, clearedCookie);
}

export const isAccountPath = (pathname: string) =>
  pathname === "/api/me" || pathname.startsWith("/api/auth/");

export async function handleAccount(request: Request, env: Env) {
  const { origin, pathname } = new URL(request.url);

  if (request.method !== "GET" && request.headers.get("Origin") !== origin) {
    return reply(403, { error: "Cross-site request refused." });
  }

  switch (`${request.method} ${pathname}`) {
    case "POST /api/auth/link":
      return requestLink(request, env);
    case "POST /api/auth/verify":
      return verifyLink(request, env);
    case "POST /api/auth/logout":
      return signOut(request, env);
  }

  if (pathname !== "/api/me") return reply(404, { error: "Not found." });

  const user = await getUser(request, env);
  if (request.method === "GET") {
    return reply(200, {
      user: user && { email: user.email, username: user.username },
    });
  }
  if (!user) return reply(401, { error: "Sign in first." });
  if (request.method === "PATCH") return setUsername(request, env, user);
  if (request.method === "DELETE") return deleteAccount(env, user);
  return reply(405, { error: "Method not allowed." });
}
