import { css } from "../../../styled-system/css";
import { useStore } from "../../store";
import { Account } from "./Account";
import { SeasonTrack, TrackSeason } from "./SeasonTrack";
import { WhatsNew } from "./WhatsNew";

/** The season the user is simulating, if it has loaded. */
function useStoreSeason(): TrackSeason | undefined {
  const driverStandings = useStore((s) => s.driverStandings);
  const raceSchedule = useStore((s) => s.raceSchedule);
  const eventSchedule = useStore((s) => s.eventSchedule);
  const upcomingRaceResultList = useStore((s) => s.upcomingRaceResultList);
  return driverStandings?.DriverStandings?.length && raceSchedule
    ? {
        driverStandings,
        raceSchedule,
        eventSchedule,
        upcomingRaceResultList,
      }
    : undefined;
}

type Props = {
  /** Shown instead of the season in the store. */
  season?: TrackSeason;
  isLoading?: boolean;
};

export function Masthead({ season, isLoading }: Props) {
  const storeSeason = useStoreSeason();
  const isStoreLoading = useStore((s) => s.isLoading);
  const shown = season ?? storeSeason;

  return (
    <header className={css({ backgroundColor: "black" })}>
      <div
        className={css({
          position: "relative",
          maxWidth: "70rem",
          margin: "0 auto",
          padding: { base: "4rem 1rem 1.25rem", md: "1.75rem 1rem 1.5rem" },
        })}
      >
        <h1
          className={css({
            fontSize: { base: "2rem", md: "clamp(2rem, 4.2vw, 3.1rem)" },
            fontWeight: "bold",
            lineHeight: 1,
            letterSpacing: "-0.02em",
            textWrap: "balance",
            transform: "skewX(-12deg)",
            transformOrigin: "bottom left",
          })}
        >
          F1 Championship Calculator
        </h1>
        <p className={css({ color: "thinGray", marginTop: "0.6rem" })}>
          Play out the rest of the season and see who can still win the title.
        </p>
        <div
          className={css({
            position: "absolute",
            top: 0,
            right: "1.25rem",
            display: "flex",
            gap: "0.25rem",
          })}
        >
          <WhatsNew />
          <Account />
        </div>
      </div>
      {(shown || isLoading || isStoreLoading) && <SeasonTrack season={shown} />}
    </header>
  );
}
