import { isConstructorStanding, isDriverStanding } from "../common/typeGuards";
import {
  RaceResult,
  RaceType,
  SimulatedRace,
  Standing,
} from "../types/entities";
import { getPointsForPlace } from "./pointsCalculations";

function sortPositions<T extends Standing>(entrants: T[]) {
  return entrants.sort((a, b) => {
    const pointsComparison = b.points - a.points;

    if (pointsComparison === 0) {
      return b.wins - a.wins;
    }

    return pointsComparison;
  });
}

/** Adds the race's points and wins, or takes them away with a sign of -1. */
function applyResults<T extends Standing>(
  standings: T[],
  race: SimulatedRace,
  results: RaceResult[],
  sign: 1 | -1,
): T[] {
  // The championship counts Grand Prix wins only.
  const isGrandPrix = race.RaceEvent.eventType === RaceType.GRAND_PRIX;

  return results.reduce((standings, currentResult, position) => {
    const standingIndex = standings.findIndex((standing) => {
      if (isDriverStanding(standing)) {
        return standing.Driver.driverId === currentResult.Driver.driverId;
      }

      if (isConstructorStanding(standing)) {
        return (
          standing.Constructor.constructorId ===
          currentResult.Constructors[0].constructorId
        );
      }

      return false;
    });

    const standing = standings[standingIndex];
    const wins = position === 0 && isGrandPrix ? 1 : 0;
    return standings.with(standingIndex, {
      ...standing,
      points: standing.points + sign * getPointsForPlace(race, position),
      wins: standing.wins + sign * wins,
    });
  }, standings);
}

function getStandingsAfterRound<T extends Standing>(
  standings: T[],
  race: SimulatedRace,
): T[] {
  // The real standings already include races that have been run.
  const before =
    race.kind === "edited"
      ? applyResults(standings, race, race.actual, -1)
      : standings;
  return applyResults(before, race, race.results, 1);
}

/** Whether a race already run has a different finishing order. */
export const isReordered = (race: SimulatedRace) =>
  race.kind === "edited" &&
  race.actual.some(
    ({ Driver }, index) =>
      Driver.driverId !== race.results[index].Driver.driverId,
  );

export function getStandingsAfterRounds<T extends Standing>(
  currentStandings: T[],
  simulatedRaces: SimulatedRace[],
) {
  const finalStandings: T[] = simulatedRaces.reduce(
    getStandingsAfterRound,
    currentStandings,
  );

  const sortedPositions = sortPositions(finalStandings);
  return sortedPositions.map((standing, index) => ({
    ...standing,
    position: index + 1,
    positionText: (index + 1).toString(),
  }));
}
