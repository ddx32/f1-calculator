import { SectionHeader } from "../../components/ui/SectionHeader";
import {
  ConstructorStanding,
  DriverStanding,
  RaceEvent,
  RaceType,
} from "../../types/entities";
import { ConstructorStandings } from "./ConstructorStandings";
import { DriverStandings } from "./DriverStandings";

type Props = {
  driverStandings: DriverStanding[];
  constructorStandings: ConstructorStanding[];
  raceSchedule: RaceEvent[];
  lastRound: RaceEvent;
  isFinal?: boolean;
  /** Real standings; passed when the shown ones include simulated races. */
  actualStandings?: {
    drivers: DriverStanding[];
    constructors: ConstructorStanding[];
  };
};

export function Standings({
  lastRound,
  raceSchedule,
  driverStandings,
  constructorStandings,
  isFinal = false,
  actualStandings,
}: Props) {
  const roundName = `${lastRound.Race.season} ${lastRound.Race.raceName}${
    lastRound.eventType === RaceType.SPRINT_RACE ? " (Sprint)" : ""
  }`;
  const title = isFinal
    ? "Final standings"
    : actualStandings
      ? "Projected standings"
      : "Standings";

  return (
    <section>
      <SectionHeader detail={`After the ${roundName}`}>{title}</SectionHeader>

      <DriverStandings
        driverStandings={driverStandings}
        raceSchedule={raceSchedule}
        lastRound={lastRound}
        previousPositions={
          actualStandings &&
          new Map(
            actualStandings.drivers.map((s) => [s.Driver.driverId, s.position]),
          )
        }
      />

      <ConstructorStandings
        constructorStandings={constructorStandings}
        raceSchedule={raceSchedule}
        lastRound={lastRound}
        previousPositions={
          actualStandings &&
          new Map(
            actualStandings.constructors.map((s) => [
              s.Constructor.constructorId,
              s.position,
            ]),
          )
        }
      />
    </section>
  );
}
