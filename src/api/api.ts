import { z } from "zod";

import { RaceResultsResponseSchema } from "../types/apiSchemas";
import { RaceEvent, RaceType } from "../types/entities";

const baseUrl = "/api";

const apiPaths = {
  driverStandings: "driverstandings",
  constructorStandings: "constructorstandings",
  raceSchedule: "races",
  raceResults: "results",
  sprintResults: "sprint",
} as const;

export type ApiEndpoint = keyof typeof apiPaths;

export async function fetchApi<T>(
  endpoint: ApiEndpoint,
  season: number,
  schema: z.ZodType<T>,
  round?: number,
): Promise<T> {
  const path = round === undefined ? season : `${season}/${round}`;
  const response = await fetch(`${baseUrl}/${path}/${apiPaths[endpoint]}/`);
  if (!response.ok) {
    throw new Error(`${response.status} ${response.statusText}: ${endpoint}`);
  }
  const data = await response.json();

  try {
    return schema.parse(data);
  } catch (error) {
    console.error(error);
    throw error;
  }
}

/** The real result, in finishing order. Throws if it isn't published. */
export async function fetchRaceEntries({ id, Race, eventType }: RaceEvent) {
  const isSprint = eventType === RaceType.SPRINT_RACE;
  const data = await fetchApi(
    isSprint ? "sprintResults" : "raceResults",
    Number(Race.season),
    RaceResultsResponseSchema,
    Race.round,
  );
  const race = data.MRData.RaceTable.Races[0];
  const entries = isSprint ? race?.SprintResults : race?.Results;
  if (!entries?.length) throw new Error(`No results for ${id}`);
  return entries;
}
