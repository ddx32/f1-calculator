import { getTeamColor } from "../constants/constructorsData";
import { DriverStanding, RaceEvent } from "../types/entities";
import { getRemainingDriverPoints } from "./getTitleChance";

/**
 * The top drivers as cars on a track. The finish line is the most points the
 * leader can still reach, so the leader gets there when the season ends.
 */
export function getTitleRace(
  standings: DriverStanding[],
  eventSchedule: RaceEvent[],
  lastEvent: RaceEvent,
) {
  const finish =
    (standings[0]?.points ?? 0) +
    getRemainingDriverPoints(eventSchedule, lastEvent);

  return {
    finish,
    cars: standings.slice(0, 5).map(({ Driver, Constructors, points }) => ({
      id: Driver.driverId,
      code: Driver.code || Driver.familyName.slice(0, 3).toUpperCase(),
      color: getTeamColor(Constructors.at(-1)),
      points,
      /** 0 at the start, 1 on the finish line. */
      progress: finish ? points / finish : 0,
    })),
  };
}
