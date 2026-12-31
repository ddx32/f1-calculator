import { RaceEvent, RaceType, UpcomingRaceResult } from "../types/entities";
import { getEventDate } from "./getEventDate";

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

/** The last race that is both run and in the standings. */
export function getLastRound(
  eventSchedule: RaceEvent[],
  standingsRound: number,
  now: Date,
) {
  return eventSchedule.findLast((event) => {
    const eventDate = getEventDate(event);
    return (
      event.Race.round <= standingsRound &&
      eventDate !== undefined &&
      eventDate <= now
    );
  });
}

/** The last simulated race, leaving out edits of races already run. */
export const getLastSimulatedEvent = (raceResultList: UpcomingRaceResult[]) =>
  raceResultList.findLast(({ actual }) => !actual)?.RaceEvent;
