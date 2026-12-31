import {
  DriverStandingsList,
  RaceEvent,
  RaceType,
  SimulatedRace,
} from "../types/entities";

export function getRemainingEventList(
  raceSchedule: RaceEvent[],
  lastRound: RaceEvent,
) {
  const lastEventIndex = raceSchedule.findIndex((event) => {
    return (
      event.Race.round === lastRound.Race.round &&
      event.eventType === lastRound.eventType
    );
  });

  return raceSchedule.slice(lastEventIndex + 1, raceSchedule.length);
}

export function getRemainingEventCount(
  raceSchedule: RaceEvent[],
  lastRound: RaceEvent,
) {
  const remainingEvents = getRemainingEventList(raceSchedule, lastRound);

  return {
    grandsPrixRemaining: remainingEvents.filter(
      (event) => event.eventType === RaceType.GRAND_PRIX,
    ).length,
    sprintsRemaining: remainingEvents.filter(
      (event) => event.eventType === RaceType.SPRINT_RACE,
    ).length,
  };
}

export function isSeasonOver(
  raceSchedule: RaceEvent[],
  lastRound: RaceEvent | undefined,
) {
  return (
    lastRound !== undefined &&
    getRemainingEventList(raceSchedule, lastRound).length === 0
  );
}

/**
 * The last race included in the standings. After a Sprint they already have its
 * round's number, so wins tell whether the Grand Prix is in them too: only
 * Grands Prix count, and each has one winner.
 */
export function getLastRound(
  eventSchedule: RaceEvent[],
  { round, DriverStandings }: DriverStandingsList,
) {
  const grandsPrixRun = DriverStandings.reduce(
    (sum, { wins }) => sum + wins,
    0,
  );
  return eventSchedule.findLast(
    ({ Race, eventType }) =>
      Race.round < round ||
      (Race.round === round &&
        (eventType === RaceType.SPRINT_RACE ||
          !Race.Sprint ||
          grandsPrixRun >= round)),
  );
}

/** The last simulated race, leaving out edits of races already run. */
export const getLastSimulatedEvent = (simulatedRaces: SimulatedRace[]) =>
  simulatedRaces.findLast(({ kind }) => kind === "upcoming")?.RaceEvent;
