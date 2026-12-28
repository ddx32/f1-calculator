import { z } from "zod";

import { getEventsSchedule } from "../api/transforms";
import {
  DriverStanding,
  RaceEvent,
  RaceTable,
  StandingsList,
  UpcomingRaceResult,
} from "../types/entities";

// Shared with the Worker, which validates snapshots before storing them.

const ConstructorSchema = z.object({
  constructorId: z.string(),
  url: z.string(),
  name: z.string(),
  nationality: z.string(),
});

const standingFields = {
  // The API leaves it out for unclassified entrants; NaN becomes null in JSON.
  position: z
    .number()
    .nullable()
    .transform((position) => position ?? NaN),
  positionText: z.string(),
  points: z.number(),
  wins: z.number(),
};

const SimulatedResultsSchema = z
  .array(z.object({ eventId: z.string(), driverIds: z.array(z.string()) }))
  .min(1);

export const SnapshotSchema = z.object({
  driverStandings: z.object({
    season: z.string(),
    round: z.number(),
    DriverStandings: z
      .array(
        z.object({
          ...standingFields,
          Driver: z.object({
            driverId: z.string(),
            permanentNumber: z.number(),
            code: z.string(),
            url: z.string(),
            givenName: z.string(),
            familyName: z.string(),
            dateOfBirth: z.string(),
            nationality: z.string(),
          }),
          Constructors: z.array(ConstructorSchema).min(1),
        }),
      )
      .min(1),
  }),
  constructorStandings: z.object({
    season: z.string(),
    round: z.number(),
    ConstructorStandings: z
      .array(z.object({ ...standingFields, Constructor: ConstructorSchema }))
      .min(1),
  }),
  raceSchedule: z.object({
    season: z.number(),
    Races: z.array(
      z.object({
        season: z.string(),
        round: z.number(),
        raceName: z.string(),
        Circuit: z.object({
          circuitId: z.string(),
          url: z.string(),
          circuitName: z.string(),
          Location: z.object({
            lat: z.number(),
            long: z.number(),
            locality: z.string(),
            country: z.string(),
          }),
        }),
        date: z.string(),
        time: z.string(),
        FirstPractice: z.coerce.date(),
        Qualifying: z.coerce.date(),
        SecondPractice: z.coerce.date().optional(),
        ThirdPractice: z.coerce.date().optional(),
        Sprint: z.coerce.date().optional(),
      }),
    ),
  }),
  results: SimulatedResultsSchema,
});

/** The real season so far, plus the finishing orders the user simulated. */
export type Snapshot = z.infer<typeof SnapshotSchema>;
type SimulatedResults = z.infer<typeof SimulatedResultsSchema>;

export const toSimulatedResults = (
  upcomingRaceResultList: UpcomingRaceResult[],
): SimulatedResults =>
  upcomingRaceResultList.map(({ RaceEvent, results }) => ({
    eventId: RaceEvent.id,
    driverIds: results.map(({ Driver }) => Driver.driverId),
  }));

/** Throws if the results don't fit the calendar and the drivers. */
function fromSimulatedResults(
  simulated: SimulatedResults,
  eventSchedule: RaceEvent[],
  driverStandings: DriverStanding[],
): UpcomingRaceResult[] {
  const drivers = new Map(
    driverStandings.map((standing) => [standing.Driver.driverId, standing]),
  );
  let previousIndex = -1;

  return simulated.map(({ eventId, driverIds }) => {
    const index = eventSchedule.findIndex((event) => event.id === eventId);
    if (index <= previousIndex) throw new Error(`Unexpected event ${eventId}`);
    previousIndex = index;

    if (
      driverIds.length !== drivers.size ||
      new Set(driverIds).size !== drivers.size
    ) {
      throw new Error(`Incomplete finishing order for ${eventId}`);
    }

    return {
      RaceEvent: eventSchedule[index],
      results: driverIds.map((driverId, position) => {
        const standing = drivers.get(driverId);
        if (!standing) throw new Error(`Unknown driver ${driverId}`);
        return {
          Driver: standing.Driver,
          Constructors: standing.Constructors,
          fastestLap: position === 0,
        };
      }),
    };
  });
}

/** Everything needed to show a saved simulation. Throws if it's inconsistent. */
export function restoreSnapshot(snapshot: Snapshot) {
  const { DriverStandings } = snapshot.driverStandings;
  const { ConstructorStandings } = snapshot.constructorStandings;
  const eventSchedule = getEventsSchedule(snapshot.raceSchedule);

  const teams = new Set(
    ConstructorStandings.map((standing) => standing.Constructor.constructorId),
  );
  for (const { Driver, Constructors } of DriverStandings) {
    if (!teams.has(Constructors[0].constructorId)) {
      throw new Error(`Unknown team for ${Driver.driverId}`);
    }
  }

  return {
    eventSchedule,
    driverStandings: DriverStandings,
    constructorStandings: ConstructorStandings,
    upcomingRaceResultList: fromSimulatedResults(
      snapshot.results,
      eventSchedule,
      DriverStandings,
    ),
  };
}

const DRAFT_KEY = "draft";
const DraftSchema = z.object({
  season: z.string(),
  round: z.number(),
  results: SimulatedResultsSchema,
});

/** Keeps the simulation while the user signs in, which opens a new tab. */
export function storeDraft(
  standings: StandingsList,
  upcomingRaceResultList: UpcomingRaceResult[],
) {
  try {
    localStorage.setItem(
      DRAFT_KEY,
      JSON.stringify({
        season: standings.season,
        round: standings.round,
        results: toSimulatedResults(upcomingRaceResultList),
      }),
    );
  } catch {
    // Storage is blocked or full: the original tab still has the simulation.
  }
}

/** Returns the draft once, unless a race has been run since. */
export function takeDraft(
  standings: StandingsList,
  eventSchedule: RaceEvent[],
): UpcomingRaceResult[] | undefined {
  try {
    const stored = localStorage.getItem(DRAFT_KEY);
    if (!stored) return undefined;
    localStorage.removeItem(DRAFT_KEY);

    const draft = DraftSchema.parse(JSON.parse(stored));
    if (draft.season !== standings.season || draft.round !== standings.round) {
      return undefined;
    }
    return fromSimulatedResults(
      draft.results,
      eventSchedule,
      standings.DriverStandings ?? [],
    );
  } catch {
    return undefined;
  }
}

export type SnapshotSource = {
  driverStandings: StandingsList;
  constructorStandings: StandingsList;
  raceSchedule: RaceTable;
  upcomingRaceResultList: UpcomingRaceResult[];
};

export const createSnapshot = ({
  upcomingRaceResultList,
  ...season
}: SnapshotSource) => ({
  ...season,
  results: toSimulatedResults(upcomingRaceResultList),
});
