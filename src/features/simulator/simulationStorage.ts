import { z } from "zod";

import {
  createSnapshot,
  restoreSnapshot,
  SnapshotSchema,
  SnapshotSource,
} from "../../services/snapshot";

const STORAGE_KEY = "simulation";
const STORED_FOR_MS = 3 * 24 * 60 * 60 * 1000;
const StoredSchema = z.object({
  savedAt: z.number(),
  snapshot: SnapshotSchema,
});

/** Keeps the simulation in this browser, or forgets it once it's empty. */
export function storeSimulation(source: SnapshotSource | undefined) {
  try {
    if (source?.upcomingRaceResultList.length) {
      const snapshot = createSnapshot(source);
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ savedAt: Date.now(), snapshot }),
      );
    } else {
      localStorage.removeItem(STORAGE_KEY);
    }
  } catch {
    // Storage is blocked or full: the simulation lasts until the page closes.
  }
}

/** The stored simulation, with the season as it was, unless it's too old. */
export function loadSimulation() {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (!stored) return undefined;
    const { savedAt, snapshot } = StoredSchema.parse(JSON.parse(stored));
    if (Date.now() - savedAt > STORED_FOR_MS) return undefined;

    const { eventSchedule, upcomingRaceResultList } = restoreSnapshot(snapshot);
    return {
      driverStandings: snapshot.driverStandings,
      constructorStandings: snapshot.constructorStandings,
      raceSchedule: snapshot.raceSchedule,
      eventSchedule,
      upcomingRaceResultList,
      restoredFrom: savedAt,
    };
  } catch {
    return undefined;
  }
}
