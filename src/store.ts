import { SetStateAction } from "react";
import { create } from "zustand";

import { fetchUser, User } from "./api/account";
import { fetchApi, fetchRaceEntries } from "./api/api";
import { fetchSaves, SaveSummary } from "./api/saves";
import {
  getEventsSchedule,
  keepCurrentTeams,
  transformConstructorStandings,
  transformDriverStandings,
  transformRaceSchedule,
} from "./api/transforms";
import { getLastRound } from "./common/getRemainingEvents";
import { loadSimulation, storeSimulation } from "./services/snapshot";
import {
  ConstructorStandingsResponseSchema,
  DriverStandingsResponseSchema,
  RaceScheduleResponseSchema,
} from "./types/apiSchemas";
import {
  RaceEvent,
  RaceTable,
  StandingsList,
  UpcomingRaceResult,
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
  driverStandings: StandingsList,
  eventSchedule: RaceEvent[],
) {
  const hasSwitch = driverStandings.DriverStandings?.some(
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
  driverStandings: StandingsList | undefined;
  constructorStandings: StandingsList | undefined;
  raceSchedule: RaceTable | undefined;
  eventSchedule: RaceEvent[];
  /** Races the user has simulated, in calendar order. Edited races that have
   * already been run come first, and have `actual`. */
  upcomingRaceResultList: UpcomingRaceResult[];
  setUpcomingRaceResultList: (
    update: SetStateAction<UpcomingRaceResult[]>,
  ) => void;
  /** undefined: not requested; "": loading; null: failed. */
  changelog: string | null | undefined;
  /** undefined: not known yet; null: signed out. */
  user: User | null | undefined;
  /** undefined: loading; null: failed. */
  saves: SaveSummary[] | null | undefined;
  isLoading: boolean;
  isError: boolean;
  fetchAll: () => Promise<void>;
  fetchChangelog: () => Promise<void>;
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
  upcomingRaceResultList: [],
  setUpcomingRaceResultList: (update) => {
    set((state) => ({
      upcomingRaceResultList:
        typeof update === "function"
          ? update(state.upcomingRaceResultList)
          : update,
    }));
    const { driverStandings, constructorStandings, raceSchedule } = get();
    if (driverStandings && constructorStandings && raceSchedule) {
      storeSimulation({
        driverStandings,
        constructorStandings,
        raceSchedule,
        upcomingRaceResultList: get().upcomingRaceResultList,
      });
    }
  },
  restoredFrom: undefined,
  changelog: undefined,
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
      let [driverData, constructorData, raceData] =
        await fetchSeason(currentSeason);

      // Off-season (New Year until the first race has standings): keep
      // showing last season's final standings instead of an empty page.
      if (!driverData.MRData.StandingsTable.StandingsLists.length) {
        [driverData, constructorData, raceData] = await fetchSeason(
          currentSeason - 1,
        );
      }

      const listedStandings = transformDriverStandings(driverData);
      const constructorStandings =
        transformConstructorStandings(constructorData);
      const raceSchedule = transformRaceSchedule(raceData);
      const eventSchedule = raceSchedule ? getEventsSchedule(raceSchedule) : [];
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

  fetchChangelog: async () => {
    // Skip while loading ("") or loaded; retry after a failure (null).
    if (typeof get().changelog === "string") return;
    set({ changelog: "" });

    try {
      const response = await fetch("/changelog.md");
      if (!response.ok) throw new Error(`${response.status} changelog`);
      const text = await response.text();
      set({ changelog: text });
    } catch {
      set({ changelog: null });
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
      upcomingRaceResultList: [],
      restoredFrom: undefined,
    });
    return get().fetchAll();
  },
}));
