import { css } from "../../../styled-system/css";
import {
  getConstructorMeta,
  getTeamColor,
} from "../../constants/constructorsData";
import { getStandingsWithTitleChance } from "../../services/getTitleChance";
import { ConstructorStanding, RaceEvent } from "../../types/entities";
import { StandingsTower } from "./StandingsTower";

type Props = {
  constructorStandings: ConstructorStanding[];
  raceSchedule: RaceEvent[];
  lastRound: RaceEvent;
  /** Real positions by constructorId, to show movement. */
  previousPositions?: Map<string, number>;
};

export function ConstructorStandings({
  constructorStandings,
  raceSchedule,
  lastRound,
  previousPositions,
}: Props) {
  const rows = getStandingsWithTitleChance(
    constructorStandings,
    raceSchedule,
    lastRound,
  ).map((standing) => {
    const id = standing.Constructor.constructorId;
    const previous = previousPositions?.get(id);
    const icon = getConstructorMeta(standing.Constructor)?.icon;
    return {
      id,
      position: standing.position,
      delta: previous === undefined ? undefined : previous - standing.position,
      name: (
        <span
          className={css({
            display: "inline-flex",
            alignItems: "center",
            gap: "0.5rem",
            verticalAlign: "middle",
          })}
        >
          {icon && (
            <img
              src={icon}
              alt=""
              className={css({ height: "1.1rem", width: "1.6rem" })}
            />
          )}
          <strong>{standing.Constructor.name}</strong>
        </span>
      ),
      accent: getTeamColor(standing.Constructor),
      points: standing.points,
      titleChance: standing.titleChance,
    };
  });

  return (
    <StandingsTower
      title="Constructors"
      noun="teams"
      nameHeader="Team"
      rows={rows}
    />
  );
}
