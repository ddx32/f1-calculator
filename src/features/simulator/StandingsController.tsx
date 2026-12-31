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
import { SaveSimulation } from "../share/SaveSimulation";
import { Standings } from "../standings/Standings";
import { PastRaces } from "./PastRaces";
import { SeasonComplete } from "./SeasonComplete";
import { UpcomingRaceResultList } from "./UpcomingRaceResultList";

const NO_DATA = "There is no data available or the season has not started yet!";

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

  const lastRound = getLastRound(eventSchedule, driverStandings);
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
