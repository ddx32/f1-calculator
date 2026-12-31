import { css, cx } from "../../../styled-system/css";
import { useStore } from "../../store";

const segment = css({
  flex: 1,
  height: "0.4rem",
  transition: "background-color 0.3s",
  _motionReduce: { transition: "none" },
});

/** One segment per round: raced, simulated by the user, or still to come. */
export function SeasonStrip() {
  const raceSchedule = useStore((s) => s.raceSchedule);
  const standingsRound = useStore((s) => s.driverStandings?.round);
  const lastSimulated = useStore(
    (s) => s.upcomingRaceResultList.at(-1)?.RaceEvent.Race.round,
  );

  const races = raceSchedule?.Races ?? [];
  if (!raceSchedule || races.length === 0) return null;

  const raced = Number(standingsRound ?? 0);
  const simulatedTo = Math.max(raced, Number(lastSimulated ?? 0));
  const simulated = simulatedTo - raced;
  const summary = `Round ${raced} of ${races.length}${
    simulated ? `, ${simulated} simulated` : ""
  }`;

  return (
    <div className={css({ marginTop: "1.25rem" })}>
      <div
        className={css({
          display: "flex",
          justifyContent: "space-between",
          gap: "1rem",
          fontSize: "0.8rem",
          color: "thinGray",
          marginBottom: "0.4rem",
        })}
      >
        <span>{raceSchedule.season} season</span>
        <span aria-live="polite">{summary}</span>
      </div>
      <div aria-hidden="true" className={css({ display: "flex", gap: "2px" })}>
        {races.map((race) => {
          const round = Number(race.round);
          const state =
            round <= raced
              ? "raced"
              : round <= simulatedTo
                ? "simulated"
                : "remaining";
          return (
            <span
              key={race.round}
              data-state={state}
              title={`Round ${race.round}: ${race.raceName}`}
              className={cx(
                segment,
                css({
                  backgroundColor: "lightGray",
                  "&[data-state=raced]": { backgroundColor: "#D9D9D9" },
                  "&[data-state=simulated]": {
                    backgroundColor: "transparent",
                    backgroundImage:
                      "repeating-linear-gradient(135deg, token(colors.gold) 0 2px, transparent 2px 5px)",
                  },
                }),
              )}
            />
          );
        })}
      </div>
    </div>
  );
}
