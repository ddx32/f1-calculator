import { css } from "../../../styled-system/css";
import { getTeamColor } from "../../constants/constructorsData";
import {
  RaceType,
  UpcomingRaceResult as UpcomingRaceResultType,
} from "../../types/entities";
import { Chevron } from "../common/Chevron";
import { FinishingOrder } from "./FinishingOrder";
import { RaceResultEditor } from "./RaceResultEditor/RaceResultEditor";

export function UpcomingRaceResult({
  raceResult,
  setRaceResult,
  expanded,
  toggleExpanded,
}: {
  raceResult: UpcomingRaceResultType;
  /** Leave out to show the result read-only. */
  setRaceResult?: (result: UpcomingRaceResultType) => void;
  expanded: boolean;
  toggleExpanded: () => void;
}) {
  const { RaceEvent } = raceResult;
  const isSprint = RaceEvent.eventType === RaceType.SPRINT_RACE;

  return (
    <div
      className={css({ backgroundColor: "darkGray", marginBottom: "0.5rem" })}
    >
      <button
        type="button"
        aria-expanded={expanded}
        onClick={toggleExpanded}
        className={css({
          display: "flex",
          alignItems: "center",
          gap: "0.75rem",
          width: "100%",
          padding: "0.6rem 0.75rem",
          textAlign: "left",
          backgroundColor: "transparent",
          border: "none",
        })}
      >
        <span
          className={css({
            flexShrink: 0,
            minWidth: "3.25rem",
            padding: "0.15rem 0.4rem",
            textAlign: "center",
            fontSize: "0.8rem",
            fontWeight: "bold",
            border: "1px solid",
          })}
          style={{
            borderColor: isSprint ? "#E1A500" : "#4E4E4E",
            color: isSprint ? "#E1A500" : "#FFFFFF",
          }}
        >
          {isSprint ? "Sprint" : `R${RaceEvent.Race.round}`}
        </span>
        <span className={css({ flex: "1", minWidth: 0 })}>
          <span className={css({ display: "block", fontWeight: "bold" })}>
            {RaceEvent.Race.raceName}
          </span>
          {!expanded && (
            <span
              className={css({
                display: "flex",
                gap: "0.75rem",
                marginTop: "0.2rem",
                fontSize: "0.85rem",
                color: "thinGray",
              })}
            >
              {raceResult.results.slice(0, 3).map((result, index) => (
                <span
                  key={result.Driver.driverId}
                  className={css({
                    borderLeft: "3px solid",
                    paddingLeft: "0.35rem",
                  })}
                  style={{
                    borderLeftColor: getTeamColor(result.Constructors.at(-1)),
                  }}
                >
                  {index + 1}{" "}
                  <span className={css({ color: "white" })}>
                    {result.Driver.code}
                  </span>
                </span>
              ))}
            </span>
          )}
        </span>
        <Chevron expanded={expanded} />
      </button>

      {expanded &&
        (setRaceResult ? (
          <RaceResultEditor
            raceResult={raceResult}
            setRaceResult={setRaceResult}
          />
        ) : (
          <FinishingOrder raceResult={raceResult} />
        ))}
    </div>
  );
}
