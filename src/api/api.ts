import { z } from "zod";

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
