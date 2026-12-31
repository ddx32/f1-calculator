import { RaceEvent } from "../types/entities";
import { getEventDate } from "./getEventDate";

/** The last event that counts towards the standings after the given round. */
export const getLastEvent = (
  eventSchedule: RaceEvent[],
  standingsRound: number,
  now: Date,
): RaceEvent | undefined =>
  eventSchedule.findLast((event) => {
    const date = getEventDate(event);
    return (
      event.Race.round <= standingsRound && date !== undefined && date <= now
    );
  });
