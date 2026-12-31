import {
  IConstructorStanding,
  IConstructorStandings,
  IDriverStanding,
  IDriverStandings,
  IRace,
  IRaceResultEntry,
  IRaceSchedule,
  ITime,
} from "../types/apiSchemas";
import {
  DriverStanding,
  RaceEvent,
  RaceTable,
  RaceType,
  StandingsList,
  UpcomingRaceResult,
} from "../types/entities";

export function transformDriverStandings(data: IDriverStandings) {
  if (!data?.MRData?.StandingsTable?.StandingsLists?.length) {
    return;
  }

  const [standingsList] = data.MRData.StandingsTable.StandingsLists;

  const driverStandings: StandingsList = {
    ...standingsList,
    round: Number(standingsList?.round),
    DriverStandings: standingsList.DriverStandings.map(
      (standing: IDriverStanding) => ({
        ...standing,
        points: Number(standing.points),
        position: Number(standing.position),
        positionText: standing.positionText,
        wins: Number(standing.wins),
        Driver: {
          ...standing.Driver,
          permanentNumber: Number(standing.Driver.permanentNumber),
        },
      }),
    ),
  };

  return driverStandings;
}

export function transformConstructorStandings(data?: IConstructorStandings) {
  if (!data?.MRData?.StandingsTable?.StandingsLists?.length) {
    return;
  }

  const [standingsList] = data.MRData.StandingsTable.StandingsLists;

  const constructorStandings: StandingsList = {
    ...standingsList,
    round: Number(standingsList.round),
    ConstructorStandings: standingsList.ConstructorStandings.map(
      (standing: IConstructorStanding) => ({
        ...standing,
        position: Number(standing.position),
        points: Number(standing.points),
        wins: Number(standing.wins),
      }),
    ),
  };

  return constructorStandings;
}

function dateTimeToDate(dateTime: ITime): Date {
  return new Date(`${dateTime.date}T${dateTime.time}`);
}

export function transformRaceSchedule(
  responseData: IRaceSchedule,
): RaceTable | undefined {
  if (!Array.isArray(responseData?.MRData?.RaceTable?.Races)) {
    return;
  }

  const raceTable = responseData.MRData.RaceTable;

  return {
    ...raceTable,
    season: Number(raceTable.season),
    Races: raceTable.Races.map((race: IRace) => ({
      ...race,
      round: Number(race.round),
      FirstPractice: dateTimeToDate(race.FirstPractice),
      Qualifying: dateTimeToDate(race.Qualifying),
      SecondPractice: race.SecondPractice
        ? dateTimeToDate(race.SecondPractice)
        : undefined,
      ThirdPractice: race.ThirdPractice
        ? dateTimeToDate(race.ThirdPractice)
        : undefined,
      Sprint: race.Sprint ? dateTimeToDate(race.Sprint) : undefined,
      Circuit: {
        ...race.Circuit,
        Location: {
          ...race.Circuit.Location,
          lat: Number(race.Circuit.Location.lat),
          long: Number(race.Circuit.Location.long),
        },
      },
    })),
  };
}

/**
 * The API lists every team a driver has raced for this season, in the order
 * they joined, which doesn't say where they are now: they may have gone back.
 * Keeps only the team from the latest race, or the last listed for drivers who
 * weren't in it.
 */
export function keepCurrentTeams(
  standings: StandingsList,
  latestEntries: IRaceResultEntry[],
): StandingsList {
  const teams = new Map(
    latestEntries.map(({ Driver, Constructor }) => [
      Driver.driverId,
      Constructor,
    ]),
  );
  return {
    ...standings,
    DriverStandings: standings.DriverStandings?.map((standing) => {
      const team = teams.get(standing.Driver.driverId);
      return {
        ...standing,
        Constructors: team ? [team] : standing.Constructors.slice(-1),
      };
    }),
  };
}

/** Throws if the result doesn't fit the standings. */
export function transformRaceResults(
  entries: IRaceResultEntry[],
  RaceEvent: RaceEvent,
  driverStandings: DriverStanding[],
): UpcomingRaceResult {
  const actual = entries.map(({ Driver, Constructor, points }, index) => {
    const standing = driverStandings.find(
      (standing) => standing.Driver.driverId === Driver.driverId,
    );
    if (!standing) throw new Error(`Unknown driver ${Driver.driverId}`);
    return {
      Driver: standing.Driver,
      // The team they drove for in this race.
      Constructors: [Constructor],
      fastestLap: index === 0,
      points,
    };
  });
  return { RaceEvent, results: actual, actual };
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
