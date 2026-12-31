import { RaceEvent, RaceType } from "../types/entities";

/** The race's name, with a suffix that tells a Sprint from its Grand Prix. */
export const getEventName = (
  { Race, eventType }: RaceEvent,
  sprintSuffix = " (Sprint)",
) =>
  `${Race.raceName}${eventType === RaceType.SPRINT_RACE ? sprintSuffix : ""}`;
