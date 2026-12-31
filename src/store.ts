import { SetStateAction } from "react";
import { create } from "zustand";

import {
  loadSimulation,
  storeSimulation,
} from "./features/simulator/simulationStorage";
import { SnapshotSource } from "./services/snapshot";
import { SimulatedRace } from "./types/entities";

type Season = Omit<SnapshotSource, "simulatedRaces">;
type Restored = NonNullable<ReturnType<typeof loadSimulation>>;

interface F1Store {
  /** Races the user has simulated, in calendar order. Edited races that have
   * already been run come first. */
  simulatedRaces: SimulatedRace[];
  /** Also keeps the simulation in this browser, with the season it's based on. */
  setSimulatedRaces: (
    update: SetStateAction<SimulatedRace[]>,
    season: Season,
  ) => void;
  /** When the simulation loaded from this browser was last changed. The
   * standings are from then too, or older. */
  restoredFrom: number | undefined;
  /** Loads the simulation kept in this browser, and returns its season. */
  restore: () => Omit<Restored, "simulatedRaces" | "restoredFrom"> | undefined;
  /** Drops the simulation. */
  reset: () => void;
}

export const useStore = create<F1Store>((set, get) => ({
  simulatedRaces: [],
  setSimulatedRaces: (update, season) => {
    set((state) => ({
      simulatedRaces:
        typeof update === "function" ? update(state.simulatedRaces) : update,
    }));
    storeSimulation({ ...season, simulatedRaces: get().simulatedRaces });
  },
  restoredFrom: undefined,

  restore: () => {
    const restored = loadSimulation();
    if (!restored) return undefined;
    const { simulatedRaces, restoredFrom, ...season } = restored;
    set({ simulatedRaces, restoredFrom });
    return season;
  },

  reset: () => {
    storeSimulation(undefined);
    set({ simulatedRaces: [], restoredFrom: undefined });
  },
}));
