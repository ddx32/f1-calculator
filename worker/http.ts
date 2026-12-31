import { z } from "zod";

/** In seconds, as stored in the database. */
export const now = () => Math.floor(Date.now() / 1000);

export const reply = (status: number, body: unknown, cookie?: string) =>
  Response.json(body, {
    status,
    headers: {
      "Cache-Control": "no-store",
      ...(cookie && { "Set-Cookie": cookie }),
    },
  });

export async function parseBody<T>(request: Request, schema: z.ZodType<T>) {
  const body = await request.json().catch(() => undefined);
  return schema.safeParse(body).data;
}
