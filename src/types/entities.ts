import { z } from "zod";

import {
  ConstructorSchema,
  ConstructorStandingSchema,
  ConstructorStandingsListSchema,
  DriverSchema,
  DriverStandingSchema,
  DriverStandingsListSchema,
  RaceSchema,
  RaceTableSchema,
  StandingSchema,
} from "./apiSchemas";

export type Driver = z.infer<typeof DriverSchema>;
export type Constructor = z.infer<typeof ConstructorSchema>;

export enum TitleChance {
  SECURED = "SECURED",
  POTENTIAL = "POTENTIAL",
  NONE = "NONE",
}

/** Added by getStandingsWithTitleChance. */
type TitleFields = {
  maximumPoints?: number;
  maximumWins?: number;
  titleChance?: TitleChance;
};

export type Standing = z.infer<typeof StandingSchema> & TitleFields;
export type DriverStanding = z.infer<typeof DriverStandingSchema> & TitleFields;
export type ConstructorStanding = z.infer<typeof ConstructorStandingSchema> &
  TitleFields;

export type DriverStandingsList = z.infer<typeof DriverStandingsListSchema>;
export type ConstructorStandingsList = z.infer<
  typeof ConstructorStandingsListSchema
>;

export type Race = z.infer<typeof RaceSchema>;
export type RaceTable = z.infer<typeof RaceTableSchema>;

export interface RaceResult {
  Driver: Driver;
  Constructors: Constructor[];
}

export enum RaceType {
  GRAND_PRIX,
  SPRINT_RACE,
}

export interface RaceEvent {
  Race: Race;
  eventType: RaceType;
  id: string;
}

interface RaceWithResults {
  RaceEvent: RaceEvent;
  /** The user's finishing order. */
  results: RaceResult[];
}

/** A race still to come. */
export interface UpcomingRace extends RaceWithResults {
  kind: "upcoming";
}

/** A race already run, picked to change its result. */
export interface EditedRace extends RaceWithResults {
  kind: "edited";
  /** The real result, in finishing order. */
  actual: (RaceResult & { points: number })[];
}

export type SimulatedRace = UpcomingRace | EditedRace;
