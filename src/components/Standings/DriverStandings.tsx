import { css } from "../../../styled-system/css";
import { getTeamColor } from "../../constants/constructorsData";
import { getStandingsWithTitleChance } from "../../services/getTitleChance";
import { DriverStanding, RaceEvent } from "../../types/entities";
import { StandingsTower } from "./StandingsTower";

type Props = {
  driverStandings: DriverStanding[];
  raceSchedule: RaceEvent[];
  lastRound: RaceEvent;
  /** Real positions by driverId, to show movement in projected standings. */
  previousPositions?: Map<string, number>;
};

export function DriverStandings({
  driverStandings,
  raceSchedule,
  lastRound,
  previousPositions,
}: Props) {
  const rows = getStandingsWithTitleChance(
    driverStandings,
    raceSchedule,
    lastRound,
  ).map((standing) => {
    const id = standing.Driver.driverId;
    const previous = previousPositions?.get(id);
    return {
      id,
      position: standing.position,
      delta: previous === undefined ? undefined : previous - standing.position,
      name: (
        <>
          {standing.Driver.givenName}{" "}
          <strong className={css({ fontWeight: "bold" })}>
            {standing.Driver.familyName}
          </strong>
        </>
      ),
      accent: getTeamColor(standing.Constructors.at(-1)),
      points: standing.points,
      titleChance: standing.titleChance,
    };
  });

  return (
    <StandingsTower
      title="Drivers"
      noun="drivers"
      nameHeader="Driver"
      rows={rows}
    />
  );
}
