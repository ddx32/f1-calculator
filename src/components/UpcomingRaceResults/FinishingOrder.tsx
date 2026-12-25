import { css } from "../../../styled-system/css";
import { getTeamColor } from "../../constants/constructorsData";
import { getPointsPerRace } from "../../services/pointsCalculations";
import { UpcomingRaceResult } from "../../types/entities";

export function FinishingOrder({
  raceResult,
}: {
  raceResult: UpcomingRaceResult;
}) {
  return (
    <ol className={css({ padding: "0 0.75rem 0.75rem" })}>
      {raceResult.results.map(({ Driver, Constructors }, index) => {
        const points = getPointsPerRace(index, raceResult.RaceEvent.eventType);
        return (
          <li
            key={Driver.driverId}
            className={css({
              display: "flex",
              gap: "0.5rem",
              marginBottom: "2px",
              padding: "0.4rem 0.5rem",
              backgroundColor: "midGray",
              fontVariantNumeric: "tabular-nums",
            })}
          >
            <span
              className={css({
                flex: "1.5rem 0 0",
                textAlign: "right",
                fontWeight: "bold",
              })}
            >
              {index + 1}
            </span>
            <span
              className={css({
                flex: "1",
                borderLeft: "0.25rem solid",
                paddingLeft: "0.5rem",
              })}
              style={{ borderLeftColor: getTeamColor(Constructors.at(-1)) }}
            >
              {Driver.givenName} {Driver.familyName}
            </span>
            {points > 0 && (
              <span className={css({ color: "gold", fontWeight: "bold" })}>
                +{points}
              </span>
            )}
          </li>
        );
      })}
    </ol>
  );
}
