import { z } from "zod";

const UserSchema = z.object({
  email: z.string(),
  username: z.string().nullable(),
});
const UserResponseSchema = z.object({ user: UserSchema.nullable() });
const ErrorResponseSchema = z.object({ error: z.string() });

export type User = z.infer<typeof UserSchema>;

export async function fetchUser(): Promise<User | null> {
  const response = await fetch("/api/me");
  if (!response.ok) throw new Error(`${response.status} user`);
  return UserResponseSchema.parse(await response.json()).user;
}

/** Throws an error with a message to show. */
export async function send<T = unknown>(
  method: string,
  path: string,
  body?: unknown,
  schema?: z.ZodType<T>,
): Promise<T> {
  let message = "Something went wrong. Try again.";
  try {
    const response = await fetch(path, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const json = await response.json();
    if (response.ok) return schema ? schema.parse(json) : json;
    message = ErrorResponseSchema.parse(json).error;
  } catch {
    // Offline, or not an answer from the Worker: keep the general message.
  }
  throw new Error(message);
}

export const requestSignInLink = (email: string) =>
  send("POST", "/api/auth/link", { email });
export const verifySignInLink = (token: string) =>
  send("POST", "/api/auth/verify", { token });
export const signOut = () => send("POST", "/api/auth/logout");
export const setUsername = (username: string | null) =>
  send("PATCH", "/api/me", { username });
export const deleteAccount = () => send("DELETE", "/api/me");
