import { useQuery } from "@tanstack/react-query";
import { SetStateAction } from "react";

import { seasonQuery } from "../../api/queries";
import {
  getLastRound,
  getLastSimulatedEvent,
  isSeasonOver,
} from "../../common/getRemainingEvents";
import { LoadError } from "../../components/layout/LoadError";
import { LoadingLayout } from "../../components/layout/LoadingLayout";
import { NoSeasonData } from "../../components/layout/NoSeasonData";
import { getStandingsAfterRounds } from "../../services/standings";
import { useStore } from "../../store";
import { SimulatedRace } from "../../types/entities";
import { SaveSimulation } from "../share/SaveSimulation";
import { Standings } from "../standings/Standings";
import { PastRaces } from "./PastRaces";
import { SeasonComplete } from "./SeasonComplete";
import { UpcomingRaceResultList } from "./UpcomingRaceResultList";

const NO_DATA = "There is no data available or the season has not started yet!";

export function StandingsController() {
  const { data: season, isPending, isError, refetch } = useQuery(seasonQuery);
  const simulatedRaces = useStore((s) => s.simulatedRaces);
  const storeSimulatedRaces = useStore((s) => s.setSimulatedRaces);

  if (isPending) {
    return <LoadingLayout />;
  }

  if (isError) {
    return <LoadError onRetry={() => refetch()} />;
  }

  const { raceSchedule, eventSchedule, driverStandings, constructorStandings } =
    season;
  const hasRequiredData =
    raceSchedule && driverStandings && constructorStandings;

  if (!hasRequiredData) {
    return <NoSeasonData>{NO_DATA}</NoSeasonData>;
  }

  const lastRound = getLastRound(eventSchedule, driverStandings);
  if (!lastRound) {
    return <NoSeasonData>{NO_DATA}</NoSeasonData>;
  }

  const setSimulatedRaces = (update: SetStateAction<SimulatedRace[]>) =>
    storeSimulatedRaces(update, {
      driverStandings,
      constructorStandings,
      raceSchedule,
    });

  const upcoming = simulatedRaces.filter((race) => race.kind === "upcoming");
  const lastEvent = getLastSimulatedEvent(simulatedRaces) ?? lastRound;
  const hasChanges = simulatedRaces.length > 0;
  const calculatedResults = {
    drivers: getStandingsAfterRounds(
      driverStandings.DriverStandings,
      simulatedRaces,
    ),
    constructors: getStandingsAfterRounds(
      constructorStandings.ConstructorStandings,
      simulatedRaces,
    ),
  };

  const seasonOver = isSeasonOver(eventSchedule, lastRound);
  const driverChampion = driverStandings.DriverStandings[0];
  const constructorChampion = constructorStandings.ConstructorStandings[0];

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
            driverStandings={driverStandings.DriverStandings}
            upcomingRaces={upcoming}
            setSimulatedRaces={setSimulatedRaces}
          />
        )}
        {hasChanges && (
          <SaveSimulation
            driverStandings={driverStandings}
            constructorStandings={constructorStandings}
            raceSchedule={raceSchedule}
            eventSchedule={eventSchedule}
            lastEvent={lastEvent}
          />
        )}
        <PastRaces
          events={eventSchedule.slice(0, eventSchedule.indexOf(lastRound) + 1)}
          driverStandings={driverStandings.DriverStandings}
          setSimulatedRaces={setSimulatedRaces}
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
                drivers: driverStandings.DriverStandings,
                constructors: constructorStandings.ConstructorStandings,
              }
            : undefined
        }
      />
    </>
  );
}
