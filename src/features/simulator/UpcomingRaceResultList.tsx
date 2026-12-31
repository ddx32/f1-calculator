import { SetStateAction, useState } from "react";

import { getEventName } from "../../common/getEventName";
import {
  getRemainingEventCount,
  getRemainingEventList,
} from "../../common/getRemainingEvents";
import { SectionHeader } from "../../components/ui/SectionHeader";
import {
  DriverStanding,
  RaceEvent,
  SimulatedRace,
  UpcomingRace,
} from "../../types/entities";
import { AddNextRaceResults } from "./AddNextRaceResults";
import { RemoveLastRaceResult } from "./RemoveLastRaceResult";
import { SimulatedRaceCard } from "./SimulatedRaceCard";

type Props = {
  lastRound: RaceEvent;
  raceSchedule: RaceEvent[];
  driverStandings: DriverStanding[];
  upcomingRaces: UpcomingRace[];
  /** Gets the edited past races too, before the upcoming ones. */
  setSimulatedRaces: (update: SetStateAction<SimulatedRace[]>) => void;
};

export function UpcomingRaceResultList({
  lastRound,
  raceSchedule,
  driverStandings,
  upcomingRaces,
  setSimulatedRaces,
}: Props) {
  const previousEvent = upcomingRaces.at(-1)?.RaceEvent || lastRound;
  const upcomingRaceEvent = getRemainingEventList(
    raceSchedule,
    previousEvent,
  )[0];
  const [currentExpanded, setCurrentExpanded] = useState<number | null>(null);

  const { grandsPrixRemaining, sprintsRemaining } = getRemainingEventCount(
    raceSchedule,
    lastRound,
  );
  const remaining = [
    `${grandsPrixRemaining} ${grandsPrixRemaining === 1 ? "Grand Prix" : "Grands Prix"}`,
    sprintsRemaining > 0 &&
      `${sprintsRemaining} ${sprintsRemaining === 1 ? "Sprint" : "Sprints"}`,
  ]
    .filter(Boolean)
    .join(" and ");

  const getRaceResult = (raceEvent: RaceEvent): UpcomingRace => {
    return {
      kind: "upcoming",
      RaceEvent: raceEvent,
      results: driverStandings.map((standing) => ({
        Driver: standing.Driver,
        Constructors: standing.Constructors,
      })),
    };
  };

  const addNextRace = () => {
    const nextRaceResult = getRaceResult(upcomingRaceEvent);
    setSimulatedRaces((prevState) => [...prevState, nextRaceResult]);
    setCurrentExpanded(upcomingRaces.length);
  };

  const removeLastRace = () => {
    setSimulatedRaces((prevState) => {
      const updatedList = [...prevState];
      updatedList.pop();
      return updatedList;
    });
  };

  const toggleExpanded = (index: number) => () => {
    const expanded = index === currentExpanded ? null : index;
    setCurrentExpanded(expanded);
  };

  const setRaceResult = (result: SimulatedRace) =>
    setSimulatedRaces((prevState) =>
      prevState.map((current) =>
        current.RaceEvent.id === result.RaceEvent.id ? result : current,
      ),
    );

  return (
    <section>
      <SectionHeader detail={`${remaining} to go`}>
        Upcoming races
      </SectionHeader>
      {upcomingRaces.length > 0 &&
        upcomingRaces.map((raceResult, index) => (
          <SimulatedRaceCard
            key={raceResult.RaceEvent.id}
            raceResult={raceResult}
            setRaceResult={setRaceResult}
            expanded={index === currentExpanded}
            toggleExpanded={toggleExpanded(index)}
          />
        ))}

      {upcomingRaceEvent && (
        <AddNextRaceResults
          raceName={`${upcomingRaceEvent.Race.season} ${getEventName(upcomingRaceEvent)}`}
          onClick={addNextRace}
        />
      )}

      {upcomingRaces.length > 0 && (
        <RemoveLastRaceResult onClick={removeLastRace} />
      )}
    </section>
  );
}
