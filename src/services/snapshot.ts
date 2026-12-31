import { z } from "zod";

import { getEventsSchedule } from "../api/transforms";
import {
  ConstructorSchema,
  ConstructorStandingSchema,
  ConstructorStandingsListSchema,
  DriverSchema,
  DriverStandingSchema,
  DriverStandingsListSchema,
  RaceSchema,
} from "../types/apiSchemas";
import {
  ConstructorStanding,
  ConstructorStandingsList,
  DriverStanding,
  DriverStandingsList,
  RaceEvent,
  RaceTable,
  SimulatedRace,
} from "../types/entities";

// Shared with the Worker, which validates snapshots before storing them.

// They hold the converted season as JSON, so numbers are numbers and dates are
// ISO strings. Existing saves have this format: only ever loosen it.

const standingFields = {
  // The API leaves it out for unclassified entrants; NaN becomes null in JSON.
  position: z
    .number()
    .nullable()
    .transform((position) => position ?? NaN),
  points: z.number(),
  wins: z.number(),
};

const SimulatedResultsSchema = z
  .array(
    z.object({
      eventId: z.string(),
      driverIds: z.array(z.string()),
      // Only for edited races that had already been run: the real result.
      actual: z
        .array(
          z.object({
            driverId: z.string(),
            constructorId: z.string(),
            points: z.number(),
          }),
        )
        .optional(),
    }),
  )
  .min(1);

const SessionSchema = z.coerce.date().optional();

export const SnapshotSchema = z.object({
  driverStandings: DriverStandingsListSchema.extend({
    round: z.number(),
    DriverStandings: z
      .array(
        DriverStandingSchema.extend({
          ...standingFields,
          Driver: DriverSchema.extend({
            permanentNumber: z.number().optional(),
          }),
          Constructors: z.array(ConstructorSchema).min(1),
        }),
      )
      .min(1),
  }),
  constructorStandings: ConstructorStandingsListSchema.extend({
    round: z.number(),
    ConstructorStandings: z
      .array(ConstructorStandingSchema.extend(standingFields))
      .min(1),
  }),
  raceSchedule: z.object({
    season: z.number(),
    Races: z.array(
      RaceSchema.extend({
        round: z.number(),
        FirstPractice: SessionSchema,
        Qualifying: SessionSchema,
        SecondPractice: SessionSchema,
        ThirdPractice: SessionSchema,
        Sprint: SessionSchema,
      }),
    ),
  }),
  results: SimulatedResultsSchema,
});

/** The real season so far, plus the finishing orders the user simulated. */
export type Snapshot = z.infer<typeof SnapshotSchema>;
type SimulatedResults = z.infer<typeof SimulatedResultsSchema>;

const toSimulatedResults = (
  simulatedRaces: SimulatedRace[],
): SimulatedResults =>
  simulatedRaces.map((race) => ({
    eventId: race.RaceEvent.id,
    driverIds: race.results.map(({ Driver }) => Driver.driverId),
    actual:
      race.kind === "edited"
        ? race.actual.map(({ Driver, Constructors, points }) => ({
            driverId: Driver.driverId,
            constructorId: Constructors[0].constructorId,
            points,
          }))
        : undefined,
  }));

/** Throws if the results don't fit the calendar, the drivers and the teams. */
function fromSimulatedResults(
  simulated: SimulatedResults,
  eventSchedule: RaceEvent[],
  driverStandings: DriverStanding[],
  constructorStandings: ConstructorStanding[],
): SimulatedRace[] {
  const drivers = new Map(
    driverStandings.map((standing) => [standing.Driver.driverId, standing]),
  );
  const teams = new Map(
    constructorStandings.map(({ Constructor }) => [
      Constructor.constructorId,
      Constructor,
    ]),
  );
  let previousIndex = -1;

  return simulated.map(({ eventId, driverIds, actual: actualIds }) => {
    const index = eventSchedule.findIndex((event) => event.id === eventId);
    if (index <= previousIndex) throw new Error(`Unexpected event ${eventId}`);
    previousIndex = index;

    const actual = actualIds?.map(({ driverId, constructorId, points }) => {
      const standing = drivers.get(driverId);
      const team = teams.get(constructorId);
      if (!standing || !team) throw new Error(`Unknown entry ${driverId}`);
      return {
        Driver: standing.Driver,
        Constructors: [team],
        points,
      };
    });
    // Not everyone in the standings started every race that has been run.
    const entrants = actual
      ? new Map(actual.map((entry) => [entry.Driver.driverId, entry]))
      : drivers;

    if (
      driverIds.length !== (actual?.length ?? drivers.size) ||
      driverIds.length !== entrants.size ||
      new Set(driverIds).size !== entrants.size
    ) {
      throw new Error(`Incomplete finishing order for ${eventId}`);
    }

    const race = {
      RaceEvent: eventSchedule[index],
      results: driverIds.map((driverId) => {
        const entrant = entrants.get(driverId);
        if (!entrant) throw new Error(`Unknown driver ${driverId}`);
        return {
          Driver: entrant.Driver,
          Constructors: entrant.Constructors,
        };
      }),
    };
    return actual
      ? { ...race, kind: "edited", actual }
      : { ...race, kind: "upcoming" };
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
    simulatedRaces: fromSimulatedResults(
      snapshot.results,
      eventSchedule,
      DriverStandings,
      ConstructorStandings,
    ),
  };
}

export type SnapshotSource = {
  driverStandings: DriverStandingsList;
  constructorStandings: ConstructorStandingsList;
  raceSchedule: RaceTable;
  simulatedRaces: SimulatedRace[];
};

export const createSnapshot = ({
  simulatedRaces,
  ...season
}: SnapshotSource) => ({
  ...season,
  results: toSimulatedResults(simulatedRaces),
});
