import { z } from "zod";

const baseUrl = "/api";

const apiPaths = {
  driverStandings: "driverstandings",
  constructorStandings: "constructorstandings",
  raceSchedule: "races",
} as const;

export type ApiEndpoint = keyof typeof apiPaths;

export async function fetchApi<T>(
  endpoint: ApiEndpoint,
  season: number,
  schema: z.ZodType<T>,
): Promise<T> {
  const response = await fetch(`${baseUrl}/${season}/${apiPaths[endpoint]}/`);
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
