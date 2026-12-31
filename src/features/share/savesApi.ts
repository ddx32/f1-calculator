import { z } from "zod";

import {
  createSnapshot,
  SnapshotSchema,
  SnapshotSource,
} from "../../services/snapshot";
import { send } from "../account/accountApi";
import type { ShareImageData, ShareStyle } from "./shareImage";

const SaveListSchema = z.object({
  saves: z.array(
    z.object({ id: z.string(), title: z.string(), createdAt: z.number() }),
  ),
});
export type SaveSummary = z.infer<typeof SaveListSchema>["saves"][number];

const SharedSaveSchema = z.object({
  title: z.string(),
  username: z.string().nullable(),
  createdAt: z.number(),
  snapshot: SnapshotSchema,
});
export type SharedSave = z.infer<typeof SharedSaveSchema>;

export const createSave = (title: string, source: SnapshotSource) =>
  send(
    "POST",
    "/api/saves",
    { title, snapshot: createSnapshot(source) },
    z.object({ id: z.string() }),
  );

/** The image that link previews show. The save works without it. */
export async function addSaveImage(
  id: string,
  style: ShareStyle,
  data: ShareImageData,
) {
  try {
    // Imported here to keep it out of the initial bundle.
    const { drawShareImage } = await import("./shareImage");
    const canvas = await drawShareImage("square", style, data);
    const image = canvas.toDataURL("image/png").split(",")[1];
    const { error } = await send("PUT", `/api/saves/${id}/image`, { image });
    if (error) throw new Error(error);
  } catch (error) {
    console.error("Preview image not saved", error);
  }
}

export const deleteSave = (id: string) => send("DELETE", `/api/saves/${id}`);

export async function fetchSaves(): Promise<SaveSummary[]> {
  const response = await fetch("/api/saves");
  if (!response.ok) throw new Error(`${response.status} saves`);
  return SaveListSchema.parse(await response.json()).saves;
}

/** Resolves to null if it was deleted or never existed. */
export async function fetchSharedSave(id: string): Promise<SharedSave | null> {
  const response = await fetch(`/api/saves/${id}`);
  if (response.status === 404) return null;
  if (!response.ok) throw new Error(`${response.status} save`);
  return SharedSaveSchema.parse(await response.json());
}
