import { useState } from "react";

import {
  getLastRound,
  getLastSimulatedEvent,
  isSeasonOver,
} from "../common/getRemainingEvents";
import { getStandingsAfterRounds } from "../services/standings";
import { useStore } from "../store";
import { LoadError } from "./LoadError";
import { LoadingLayout } from "./LoadingLayout";
import { NoSeasonData } from "./NoSeasonData";
import { SeasonComplete } from "./SeasonComplete";
import { Standings } from "./Standings/Standings";
import { PastRaces } from "./UpcomingRaceResults/PastRaces";
import { SaveSimulation } from "./UpcomingRaceResults/SaveSimulation";
import { UpcomingRaceResultList } from "./UpcomingRaceResults/UpcomingRaceResultList";

const NO_DATA = "There is no data available or the season has not started yet!";

export function StandingsController() {
  const raceSchedule = useStore((s) => s.raceSchedule);
  const eventSchedule = useStore((s) => s.eventSchedule);
  const driverStandings = useStore((s) => s.driverStandings);
  const constructorStandings = useStore((s) => s.constructorStandings);
  const isLoading = useStore((s) => s.isLoading);
  const isError = useStore((s) => s.isError);
  const fetchAll = useStore((s) => s.fetchAll);
  const restoredFrom = useStore((s) => s.restoredFrom);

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
    return <NoSeasonData>{NO_DATA}</NoSeasonData>;
  }

  // Restored standings are from then, so later races aren't in them.
  const lastRound = getLastRound(
    eventSchedule,
    driverStandings.round,
    restoredFrom === undefined ? now : new Date(restoredFrom),
  );
  if (!lastRound) {
    return <NoSeasonData>{NO_DATA}</NoSeasonData>;
  }

  const upcoming = upcomingRaceResultList.filter(({ actual }) => !actual);
  const lastEvent = getLastSimulatedEvent(upcomingRaceResultList) ?? lastRound;
  const hasChanges = upcomingRaceResultList.length > 0;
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
      <div>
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
            upcomingRaceResultList={upcoming}
            setUpcomingRaceResultList={setUpcomingRaceResultList}
          />
        )}
        {hasChanges && <SaveSimulation lastEvent={lastEvent} />}
        <PastRaces
          events={eventSchedule.slice(0, eventSchedule.indexOf(lastRound) + 1)}
          driverStandings={driverStandings.DriverStandings || []}
        />
      </div>

      <Standings
        lastRound={lastEvent}
        raceSchedule={eventSchedule}
        driverStandings={calculatedResults.drivers}
        constructorStandings={calculatedResults.constructors}
        isFinal={seasonOver && !hasChanges}
        actualStandings={
          hasChanges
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
