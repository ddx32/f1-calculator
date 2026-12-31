import { POINTS_PER_POSITION } from "../constants/scoring";
import { RaceType, UpcomingRaceResult } from "../types/entities";

export function getPointsPerRace(
  index: number,
  raceType = RaceType.GRAND_PRIX,
): number {
  const positionPoints =
    raceType === RaceType.GRAND_PRIX
      ? POINTS_PER_POSITION.fullGrandPrix[index]
      : POINTS_PER_POSITION.sprintRace[index];

  if (raceType === RaceType.SPRINT_RACE) {
    return positionPoints || 0;
  }

  if (index < 10) {
    return positionPoints || 0;
  }

  return 0;
}

/** Points for a place in this race. Races already run keep what each place
 * really paid, which can differ from the usual, e.g. in a shortened race. */
export const getPointsForPlace = (
  { RaceEvent, actual }: UpcomingRaceResult,
  index: number,
): number =>
  actual ? actual[index].points : getPointsPerRace(index, RaceEvent.eventType);
