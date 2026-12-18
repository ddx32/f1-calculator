import { useState } from "react";

import { getEventDate } from "../common/getEventDate";
import { isSeasonOver } from "../common/getRemainingEvents";
import { getStandingsAfterRounds } from "../services/standings";
import { useStore } from "../store";
import { LoadError } from "./LoadError";
import { LoadingLayout } from "./LoadingLayout";
import { NoSeasonData } from "./NoSeasonData";
import { SeasonComplete } from "./SeasonComplete";
import { Standings } from "./Standings/Standings";
import { UpcomingRaceResultList } from "./UpcomingRaceResults/UpcomingRaceResultList";

export function StandingsController() {
  const raceSchedule = useStore((s) => s.raceSchedule);
  const eventSchedule = useStore((s) => s.eventSchedule);
  const driverStandings = useStore((s) => s.driverStandings);
  const constructorStandings = useStore((s) => s.constructorStandings);
  const isLoading = useStore((s) => s.isLoading);
  const isError = useStore((s) => s.isError);
  const fetchAll = useStore((s) => s.fetchAll);

  const upcomingRaceResultList = useStore((s) => s.upcomingRaceResultList);
  const setUpcomingRaceResultList = useStore(
    (s) => s.setUpcomingRaceResultList,
  );
  // Read once on mount: calling new Date() during render is impure.
  const [now] = useState(() => new Date());
  const hasRequiredData =
    raceSchedule &&
    driverStandings?.DriverStandings &&
    constructorStandings?.ConstructorStandings;

  if (isLoading) {
    return <LoadingLayout />;
  }

  if (isError) {
    return <LoadError onRetry={fetchAll} />;
  }

  if (!hasRequiredData) {
    return (
      <NoSeasonData>
        There is no data available or the season has not started yet!
      </NoSeasonData>
    );
  }

  const reversedSchedule = eventSchedule.toReversed();

  const lastRoundIndex = reversedSchedule.findIndex((event) => {
    const eventDate = getEventDate(event);
    return (
      event.Race.round <= (driverStandings?.round || 0) &&
      eventDate !== undefined &&
      eventDate <= now
    );
  });

  const lastRound = reversedSchedule[lastRoundIndex];
  const lastCalculatedRound = upcomingRaceResultList.at(-1)?.RaceEvent;
  const calculatedResults = {
    drivers: getStandingsAfterRounds(
      driverStandings.DriverStandings || [],
      upcomingRaceResultList,
    ),
    constructors: getStandingsAfterRounds(
      constructorStandings.ConstructorStandings || [],
      upcomingRaceResultList,
    ),
  };

  const seasonOver = isSeasonOver(eventSchedule, lastRound);
  const driverChampion = driverStandings.DriverStandings?.[0];
  const constructorChampion = constructorStandings.ConstructorStandings?.[0];

  return (
    <>
      {seasonOver && driverChampion && constructorChampion ? (
        <SeasonComplete
          eventSchedule={eventSchedule}
          driverChampion={driverChampion}
          constructorChampion={constructorChampion}
        />
      ) : (
        <UpcomingRaceResultList
          raceSchedule={eventSchedule}
          lastRound={lastRound}
          driverStandings={driverStandings.DriverStandings || []}
          upcomingRaceResultList={upcomingRaceResultList}
          setUpcomingRaceResultList={setUpcomingRaceResultList}
        />
      )}

      <Standings
        lastRound={lastCalculatedRound || lastRound}
        raceSchedule={eventSchedule}
        driverStandings={calculatedResults.drivers}
        constructorStandings={calculatedResults.constructors}
        isFinal={seasonOver}
        actualStandings={
          upcomingRaceResultList.length > 0
            ? {
                drivers: driverStandings.DriverStandings ?? [],
                constructors: constructorStandings.ConstructorStandings ?? [],
              }
            : undefined
        }
      />
    </>
  );
}
