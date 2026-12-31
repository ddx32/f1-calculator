import { z } from "zod";

import { MAX_SAVES_PER_USER } from "../src/constants/saves";
import { restoreSnapshot, SnapshotSchema } from "../src/services/snapshot";
import { getUser } from "./account";
import { now, parseBody, reply } from "./http";

// Links start at 4 characters, about 600,000 combinations, and only get longer
// when several picks in a row are taken. No vowels or lookalikes, so they don't
// spell words and are easy to type.
const ID_CHARACTERS = "23456789bcdfghjkmnpqrstvwxyz";
const ID_LENGTHS = [4, 4, 4, 5, 5, 6, 8, 12];

const createId = (length: number) =>
  Array.from(
    crypto.getRandomValues(new Uint8Array(length)),
    (byte) => ID_CHARACTERS[byte % ID_CHARACTERS.length],
  ).join("");

// A full season is around 50 KB.
const MAX_BODY_BYTES = 150_000;
// A 300 KB image as base64, plus the JSON around it.
const MAX_IMAGE_BODY_BYTES = 400_100;

// How every 1080×1080 PNG starts, in base64: signature, IHDR, width, height.
const PNG_START = btoa("\x89PNG\r\n\x1a\n\0\0\0\rIHDR\0\0\x04\x38\0\0\x04\x38");
const ImageRequest = z.object({
  image: z
    .string()
    .startsWith(PNG_START)
    .regex(/^[A-Za-z0-9+/]+={0,2}$/),
});

const SaveRequest = z.object({
  title: z.string().trim().min(1).max(80),
  snapshot: SnapshotSchema.refine((snapshot) => {
    try {
      restoreSnapshot(snapshot);
      return true;
    } catch {
      return false;
    }
  }),
});

/** The runtime holds the body to its declared length. */
const isWithin = (request: Request, maxBytes: number) =>
  Number(request.headers.get("Content-Length") ?? Infinity) <= maxBytes;

async function createSave(request: Request, env: Env) {
  const user = await getUser(request, env);
  if (!user) return reply(401, { error: "Sign in to save." });

  if (!isWithin(request, MAX_BODY_BYTES)) {
    return reply(413, { error: "This simulation is too large to save." });
  }
  const body = await parseBody(request, SaveRequest);
  if (!body) return reply(400, { error: "This simulation can't be saved." });

  const snapshot = JSON.stringify(body.snapshot);
  for (const length of ID_LENGTHS) {
    const id = createId(length);
    // Counting inside the insert keeps parallel requests within the limit.
    const { meta } = await env.DB.prepare(
      `INSERT INTO saves (id, user_id, title, snapshot, created_at)
       SELECT ?1, ?2, ?3, ?4, ?5
       WHERE (SELECT COUNT(*) FROM saves WHERE user_id = ?2) < ?6
       ON CONFLICT (id) DO NOTHING`,
    )
      .bind(id, user.id, body.title, snapshot, now(), MAX_SAVES_PER_USER)
      .run();
    if (meta.changes) return reply(201, { id });

    const taken = await env.DB.prepare("SELECT 1 FROM saves WHERE id = ?")
      .bind(id)
      .first();
    if (!taken) {
      return reply(409, {
        error: `You can keep ${MAX_SAVES_PER_USER} simulations. Delete one from your account to save this.`,
      });
    }
  }
  return reply(500, { error: "Something went wrong. Try again." });
}

async function listSaves(request: Request, env: Env) {
  const user = await getUser(request, env);
  if (!user) return reply(401, { error: "Sign in first." });
  const { results } = await env.DB.prepare(
    `SELECT id, title, created_at AS createdAt FROM saves
     WHERE user_id = ? ORDER BY created_at DESC, rowid DESC`,
  )
    .bind(user.id)
    .all();
  return reply(200, { saves: results });
}

/** Public: anyone with the link can read a save. */
async function readSave(env: Env, id: string) {
  const save = await env.DB.prepare(
    `SELECT saves.title, saves.snapshot, saves.created_at AS createdAt, users.username
     FROM saves JOIN users ON users.id = saves.user_id WHERE saves.id = ?`,
  )
    .bind(id)
    .first<{ snapshot: string }>();
  if (!save) return reply(404, { error: "Not found." });
  return reply(200, { ...save, snapshot: JSON.parse(save.snapshot) });
}

/** Drawn in the browser when saving. Like the rest of a save, it's set once. */
async function addImage(request: Request, env: Env, id: string) {
  const user = await getUser(request, env);
  if (!user) return reply(401, { error: "Sign in first." });
  if (!isWithin(request, MAX_IMAGE_BODY_BYTES)) {
    return reply(413, { error: "This image is too large." });
  }
  const body = await parseBody(request, ImageRequest);
  if (!body) return reply(400, { error: "This image can't be used." });

  const { meta } = await env.DB.prepare(
    "UPDATE saves SET image = ? WHERE id = ? AND user_id = ? AND image IS NULL",
  )
    .bind(body.image, id, user.id)
    .run();
  return meta.changes ? reply(200, {}) : reply(404, { error: "Not found." });
}

async function deleteSave(request: Request, env: Env, id: string) {
  const user = await getUser(request, env);
  if (!user) return reply(401, { error: "Sign in first." });
  const { meta } = await env.DB.prepare(
    "DELETE FROM saves WHERE id = ? AND user_id = ?",
  )
    .bind(id, user.id)
    .run();
  return meta.changes ? reply(200, {}) : reply(404, { error: "Not found." });
}

export const isSavesPath = (pathname: string) =>
  pathname === "/api/saves" || pathname.startsWith("/api/saves/");

export async function handleSaves(request: Request, env: Env) {
  const [id, part, ...rest] = new URL(request.url).pathname
    .slice("/api/saves/".length)
    .split("/");
  if (part !== undefined) {
    return part === "image" && !rest.length && request.method === "PUT"
      ? addImage(request, env, id)
      : reply(404, { error: "Not found." });
  }

  if (!id && request.method === "POST") return createSave(request, env);
  if (!id && request.method === "GET") return listSaves(request, env);
  if (id && request.method === "GET") return readSave(env, id);
  if (id && request.method === "DELETE") return deleteSave(request, env, id);
  return reply(405, { error: "Method not allowed." });
}
