import { z } from "zod";

// The API's responses, converted to the types the app uses (entities.ts). Only
// fields the app reads are required, so a gap in the others can't break it.
// Saved simulations build on these shapes too: see services/snapshot.ts.

/** The API sends numbers as strings. */
const NumericSchema = z.string().transform(Number);

export const DriverSchema = z.object({
  driverId: z.string(),
  permanentNumber: NumericSchema.optional(),
  code: z.string(),
  url: z.string().optional(),
  givenName: z.string(),
  familyName: z.string(),
  dateOfBirth: z.string().optional(),
  nationality: z.string().optional(),
});

export const ConstructorSchema = z.object({
  constructorId: z.string(),
  url: z.string().optional(),
  name: z.string(),
  nationality: z.string().optional(),
});

const LocationSchema = z.object({
  lat: z.coerce.number().optional(),
  long: z.coerce.number().optional(),
  locality: z.string().optional(),
  country: z.string().optional(),
});

const CircuitSchema = z.object({
  circuitId: z.string().optional(),
  url: z.string().optional(),
  circuitName: z.string().optional(),
  Location: LocationSchema.optional(),
});

const SessionSchema = z
  .object({ date: z.string(), time: z.string().optional() })
  .transform(({ date, time }) => new Date(time ? `${date}T${time}` : date));

export const RaceSchema = z.object({
  season: z.string(),
  round: NumericSchema,
  raceName: z.string(),
  Circuit: CircuitSchema.optional(),
  date: z.string().optional(),
  time: z.string().optional(),
  FirstPractice: SessionSchema.optional(),
  Qualifying: SessionSchema.optional(),
  SecondPractice: SessionSchema.optional(),
  ThirdPractice: SessionSchema.optional(),
  Sprint: SessionSchema.optional(),
});

export const RaceTableSchema = z.object({
  season: NumericSchema,
  Races: z.array(RaceSchema),
});

export const StandingSchema = z.object({
  // Left out for unclassified entrants, who get NaN.
  position: z.string().optional().transform(Number),
  positionText: z.string().optional(),
  points: NumericSchema,
  wins: NumericSchema,
});

export const DriverStandingSchema = StandingSchema.extend({
  Driver: DriverSchema,
  Constructors: z.array(ConstructorSchema),
});

export const ConstructorStandingSchema = StandingSchema.extend({
  Constructor: ConstructorSchema,
});

export const DriverStandingsListSchema = z.object({
  season: z.string().optional(),
  round: NumericSchema,
  DriverStandings: z.array(DriverStandingSchema),
});

export const ConstructorStandingsListSchema = z.object({
  season: z.string().optional(),
  round: NumericSchema,
  ConstructorStandings: z.array(ConstructorStandingSchema),
});

// Responses

/** Gives undefined for a season without standings yet. */
const standingsResponse = <T extends z.ZodType>(list: T) =>
  z
    .object({
      MRData: z.object({
        StandingsTable: z.looseObject({ StandingsLists: z.array(list) }),
      }),
    })
    .transform(({ MRData }) => MRData.StandingsTable.StandingsLists.at(0));

export const DriverStandingsResponseSchema = standingsResponse(
  DriverStandingsListSchema,
);

export const ConstructorStandingsResponseSchema = standingsResponse(
  ConstructorStandingsListSchema,
);

export const RaceScheduleResponseSchema = z
  .object({ MRData: z.object({ RaceTable: RaceTableSchema }) })
  .transform(({ MRData }) => MRData.RaceTable);

const RaceEntrySchema = z.object({
  points: z.coerce.number(),
  Driver: z.object({ driverId: z.string() }),
  Constructor: ConstructorSchema,
});

export const RaceResultsResponseSchema = z.object({
  MRData: z.object({
    RaceTable: z.object({
      Races: z.array(
        z.object({
          Results: z.array(RaceEntrySchema).optional(),
          SprintResults: z.array(RaceEntrySchema).optional(),
        }),
      ),
    }),
  }),
});

export type RaceEntry = z.infer<typeof RaceEntrySchema>;

// What the API sends, before conversion
export type IRace = z.input<typeof RaceSchema>;
export type IDriverStandings = z.input<typeof DriverStandingsResponseSchema>;
export type IConstructorStandings = z.input<
  typeof ConstructorStandingsResponseSchema
>;
export type IRaceSchedule = z.input<typeof RaceScheduleResponseSchema>;
export type IRaceResults = z.input<typeof RaceResultsResponseSchema>;
