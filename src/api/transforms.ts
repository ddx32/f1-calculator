import { RaceEntry } from "../types/apiSchemas";
import {
  DriverStanding,
  DriverStandingsList,
  EditedRace,
  RaceEvent,
  RaceTable,
  RaceType,
} from "../types/entities";

/**
 * The API lists every team a driver has raced for this season, in the order
 * they joined, which doesn't say where they are now: they may have gone back.
 * Keeps only the team from the latest race, or the last listed for drivers who
 * weren't in it.
 */
export function keepCurrentTeams(
  standings: DriverStandingsList,
  latestEntries: RaceEntry[],
): DriverStandingsList {
  const teams = new Map(
    latestEntries.map(({ Driver, Constructor }) => [
      Driver.driverId,
      Constructor,
    ]),
  );
  return {
    ...standings,
    DriverStandings: standings.DriverStandings.map((standing) => {
      const team = teams.get(standing.Driver.driverId);
      return {
        ...standing,
        Constructors: team ? [team] : standing.Constructors.slice(-1),
      };
    }),
  };
}

/** Starts from the real order. Throws if the result doesn't fit the standings. */
export function transformRaceResults(
  entries: RaceEntry[],
  RaceEvent: RaceEvent,
  driverStandings: DriverStanding[],
): EditedRace {
  const actual = entries.map(({ Driver, Constructor, points }) => {
    const standing = driverStandings.find(
      (standing) => standing.Driver.driverId === Driver.driverId,
    );
    if (!standing) throw new Error(`Unknown driver ${Driver.driverId}`);
    return {
      Driver: standing.Driver,
      // The team they drove for in this race.
      Constructors: [Constructor],
      points,
    };
  });
  return { kind: "edited", RaceEvent, results: actual, actual };
}

export function getEventsSchedule(raceSchedule: RaceTable): RaceEvent[] {
  return raceSchedule.Races.reduce((eventList: RaceEvent[], current) => {
    const id = current.round.toString();

    if (current.Sprint) {
      eventList.push({
        Race: current,
        eventType: RaceType.SPRINT_RACE,
        id: id + "-s",
      });
    }

    eventList.push({
      Race: current,
      eventType: RaceType.GRAND_PRIX,
      id,
    });
    return eventList;
  }, []);
}
