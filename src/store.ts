import { SetStateAction } from "react";
import { create } from "zustand";

import { fetchApi, fetchRaceEntries } from "./api/api";
import { getEventsSchedule, keepCurrentTeams } from "./api/transforms";
import { getLastRound } from "./common/getRemainingEvents";
import { fetchUser, User } from "./features/account/accountApi";
import { fetchSaves, SaveSummary } from "./features/share/savesApi";
import {
  loadSimulation,
  storeSimulation,
} from "./features/simulator/simulationStorage";
import {
  ConstructorStandingsResponseSchema,
  DriverStandingsResponseSchema,
  RaceScheduleResponseSchema,
} from "./types/apiSchemas";
import {
  ConstructorStandingsList,
  DriverStandingsList,
  RaceEvent,
  RaceTable,
  SimulatedRace,
} from "./types/entities";

function fetchSeason(season: number) {
  return Promise.all([
    fetchApi("driverStandings", season, DriverStandingsResponseSchema),
    fetchApi(
      "constructorStandings",
      season,
      ConstructorStandingsResponseSchema,
    ),
    fetchApi("raceSchedule", season, RaceScheduleResponseSchema),
  ]);
}

/** Finds out who drivers race for now, if any of them has changed teams. */
async function resolveTeams(
  driverStandings: DriverStandingsList,
  eventSchedule: RaceEvent[],
) {
  const hasSwitch = driverStandings.DriverStandings.some(
    ({ Constructors }) => Constructors.length > 1,
  );
  const lastRound = getLastRound(eventSchedule, driverStandings);
  if (!hasSwitch || !lastRound) return driverStandings;
  // The calculator still works without it, with a guess at their teams.
  const entries = await fetchRaceEntries(lastRound).catch((error) => {
    console.error(error);
    return [];
  });
  return keepCurrentTeams(driverStandings, entries);
}

interface F1Store {
  driverStandings: DriverStandingsList | undefined;
  constructorStandings: ConstructorStandingsList | undefined;
  raceSchedule: RaceTable | undefined;
  eventSchedule: RaceEvent[];
  /** Races the user has simulated, in calendar order. Edited races that have
   * already been run come first. */
  simulatedRaces: SimulatedRace[];
  setSimulatedRaces: (update: SetStateAction<SimulatedRace[]>) => void;
  /** undefined: not known yet; null: signed out. */
  user: User | null | undefined;
  /** undefined: loading; null: failed. */
  saves: SaveSummary[] | null | undefined;
  isLoading: boolean;
  isError: boolean;
  fetchAll: () => Promise<void>;
  fetchUser: () => Promise<void>;
  fetchSaves: () => Promise<void>;
  /** When the simulation loaded from this browser was last changed. The
   * standings are from then too, or older. */
  restoredFrom: number | undefined;
  /** Drops the simulation and loads the latest season. */
  reset: () => Promise<void>;
}

export const useStore = create<F1Store>((set, get) => ({
  driverStandings: undefined,
  constructorStandings: undefined,
  raceSchedule: undefined,
  eventSchedule: [],
  simulatedRaces: [],
  setSimulatedRaces: (update) => {
    set((state) => ({
      simulatedRaces:
        typeof update === "function" ? update(state.simulatedRaces) : update,
    }));
    const { driverStandings, constructorStandings, raceSchedule } = get();
    if (driverStandings && constructorStandings && raceSchedule) {
      storeSimulation({
        driverStandings,
        constructorStandings,
        raceSchedule,
        simulatedRaces: get().simulatedRaces,
      });
    }
  },
  restoredFrom: undefined,
  user: undefined,
  saves: undefined,
  isLoading: false,
  isError: false,

  fetchAll: async () => {
    if (get().isLoading || get().driverStandings) return;

    const restored = loadSimulation();
    if (restored) {
      set({ ...restored, isError: false });
      return;
    }

    set({ isLoading: true, isError: false });

    try {
      const currentSeason = new Date().getFullYear();
      let [listedStandings, constructorStandings, raceSchedule] =
        await fetchSeason(currentSeason);

      // Off-season (New Year until the first race has standings): keep
      // showing last season's final standings instead of an empty page.
      if (!listedStandings) {
        [listedStandings, constructorStandings, raceSchedule] =
          await fetchSeason(currentSeason - 1);
      }

      const eventSchedule = getEventsSchedule(raceSchedule);
      const driverStandings =
        listedStandings && (await resolveTeams(listedStandings, eventSchedule));

      set({
        driverStandings,
        constructorStandings,
        raceSchedule,
        eventSchedule,
        isLoading: false,
      });
    } catch {
      set({ isLoading: false, isError: true });
    }
  },

  fetchUser: async () => {
    try {
      set({ user: await fetchUser() });
    } catch {
      // The calculator works without an account, so treat it as signed out.
      set({ user: null });
    }
  },

  fetchSaves: async () => {
    try {
      set({ saves: await fetchSaves() });
    } catch {
      set({ saves: null });
    }
  },

  reset: () => {
    storeSimulation(undefined);
    set({
      driverStandings: undefined,
      simulatedRaces: [],
      restoredFrom: undefined,
    });
    return get().fetchAll();
  },
}));
