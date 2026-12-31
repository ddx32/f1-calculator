import { QueryCache, QueryClient, queryOptions } from "@tanstack/react-query";

import { getLastRound } from "../common/getRemainingEvents";
import { fetchUser } from "../features/account/accountApi";
import { fetchSaves } from "../features/share/savesApi";
import { useStore } from "../store";
import {
  ConstructorStandingsResponseSchema,
  DriverStandingsResponseSchema,
  RaceScheduleResponseSchema,
} from "../types/apiSchemas";
import { DriverStandingsList, RaceEvent } from "../types/entities";
import { fetchApi, fetchRaceEntries } from "./api";
import { getEventsSchedule, keepCurrentTeams } from "./transforms";

export const createQueryClient = () =>
  new QueryClient({
    queryCache: new QueryCache({ onError: (error) => console.error(error) }),
    defaultOptions: {
      queries: {
        // The upstream API is rate limited and changes hourly at most. Failures
        // get a retry button instead.
        retry: false,
        refetchOnWindowFocus: false,
        staleTime: 60 * 60 * 1000,
        // Fail when offline, rather than wait for a connection.
        networkMode: "always",
      },
      mutations: { networkMode: "always" },
    },
  });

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

/** The real result of a race already run. */
export const raceEntriesQuery = (event: RaceEvent) =>
  queryOptions({
    queryKey: ["raceEntries", event.Race.season, event.id],
    queryFn: () => fetchRaceEntries(event),
  });

/** Finds out who drivers race for now, if any of them has changed teams. */
async function resolveTeams(
  client: QueryClient,
  driverStandings: DriverStandingsList,
  eventSchedule: RaceEvent[],
) {
  const hasSwitch = driverStandings.DriverStandings.some(
    ({ Constructors }) => Constructors.length > 1,
  );
  const lastRound = getLastRound(eventSchedule, driverStandings);
  if (!hasSwitch || !lastRound) return driverStandings;
  // The calculator still works without it, with a guess at their teams.
  const entries = await client
    .fetchQuery(raceEntriesQuery(lastRound))
    .catch(() => []);
  return keepCurrentTeams(driverStandings, entries);
}

async function fetchLatestSeason(client: QueryClient) {
  const currentSeason = new Date().getFullYear();
  let [listedStandings, constructorStandings, raceSchedule] =
    await fetchSeason(currentSeason);

  // Off-season (New Year until the first race has standings): keep
  // showing last season's final standings instead of an empty page.
  if (!listedStandings) {
    [listedStandings, constructorStandings, raceSchedule] = await fetchSeason(
      currentSeason - 1,
    );
  }

  const eventSchedule = getEventsSchedule(raceSchedule);
  return {
    driverStandings:
      listedStandings &&
      (await resolveTeams(client, listedStandings, eventSchedule)),
    constructorStandings,
    raceSchedule,
    eventSchedule,
  };
}

/** The season being simulated: the stored simulation's, or else the latest. */
export const seasonQuery = queryOptions({
  queryKey: ["season"],
  queryFn: async ({ client }) =>
    useStore.getState().restore() ?? (await fetchLatestSeason(client)),
  // Simulated races build on these standings, so they only change on a reset.
  staleTime: Infinity,
});

/** null: signed out. */
export const userQuery = queryOptions({
  queryKey: ["user"],
  // The calculator works without an account, so a failure means signed out.
  queryFn: () => fetchUser().catch(() => null),
});

/** Keyed by user, so that nobody sees the saves of whoever signed out. */
export const savesQuery = (email: string) =>
  queryOptions({
    queryKey: ["saves", email],
    queryFn: fetchSaves,
    // Each opening of the account checks for saves made since.
    staleTime: 0,
  });
