import { useState } from "react";

import { css } from "../../../styled-system/css";
import { getLastEvent } from "../../common/getLastEvent";
import { getReadableColor } from "../../services/shareImage";
import { getStandingsAfterRounds } from "../../services/standings";
import { getTitleRace } from "../../services/titleRace";
import {
  RaceEvent,
  RaceTable,
  StandingsList,
  UpcomingRaceResult,
} from "../../types/entities";

export type TrackSeason = {
  driverStandings: StandingsList;
  raceSchedule: RaceTable;
  eventSchedule: RaceEvent[];
  upcomingRaceResultList: UpcomingRaceResult[];
};

const LANES = 5;

const track = css({
  "--lane": { base: "1.75rem", md: "2.25rem" },
  // Behind the car, so the label always fits.
  "--start": { base: "8.5rem", md: "11rem" },
  position: "relative",
  overflow: "hidden",
  backgroundColor: "#29292D",
  // Dashes between the lanes.
  backgroundImage:
    "repeating-linear-gradient(90deg, #29292D 0 1.5rem, transparent 1.5rem 3rem), repeating-linear-gradient(transparent 0 calc(var(--lane) - 1px), #6A6A70 calc(var(--lane) - 1px) var(--lane))",
});

const finishLine = css({
  position: "absolute",
  insetBlock: 0,
  right: { base: "0.75rem", md: "4vw" },
  width: { base: "0.875rem", md: "1.125rem" },
  background:
    "repeating-conic-gradient(#FFFFFF 0 25%, #000000 0 50%) 0 0 / 0.875rem 0.875rem",
  md: { backgroundSize: "1.125rem 1.125rem" },
});

const lane = css({
  position: "absolute",
  top: 0,
  left: 0,
  // Cars stop with the nose on the line.
  right: { base: "1.625rem", md: "calc(4vw + 1.125rem)" },
  height: "var(--lane)",
  transition: "transform 0.9s cubic-bezier(0.3, 0, 0.2, 1)",
  _motionReduce: { transition: "none" },
});

const run = css({
  display: "flex",
  alignItems: "center",
  height: "100%",
  animation: "launch 1.6s cubic-bezier(0.2, 0.7, 0.1, 1) backwards",
  transition: "width 0.9s cubic-bezier(0.3, 0, 0.2, 1)",
  _motionReduce: { animation: "none", transition: "none" },
});

const trail = css({
  flex: 1,
  minWidth: 0,
  display: "flex",
  justifyContent: "flex-end",
  alignItems: "center",
  gap: "0.5rem",
  height: "62%",
  marginRight: "-0.4rem",
  paddingRight: "0.9rem",
  overflow: "hidden",
  whiteSpace: "nowrap",
  fontSize: { base: "0.8rem", md: "1rem" },
  fontWeight: "bold",
  lineHeight: 1,
});

/** A Formula 1 car from above, facing right. */
function Car({ color }: { color: string }) {
  return (
    <svg
      viewBox="0 0 112 40"
      className={css({ flexShrink: 0, height: "88%", position: "relative" })}
    >
      <g fill="#0A0A0A" stroke="#77777D" strokeWidth="1">
        <rect x="12" y="1" width="23" height="10" rx="2.5" />
        <rect x="12" y="29" width="23" height="10" rx="2.5" />
        <rect x="77" y="2" width="19" height="8.5" rx="2.5" />
        <rect x="77" y="29.5" width="19" height="8.5" rx="2.5" />
      </g>
      <path
        d="M24 10v20M86 10v20"
        stroke="#B4B4B4"
        strokeWidth="2"
        fill="none"
      />
      <g fill={color} stroke="#0A0A0A" strokeWidth="1">
        <rect x="1" y="7" width="8" height="26" rx="1.5" />
        <path d="M8 16.5h20L42 8.500h18l9 7 32 1.500v6l-32 1.500-9 7H42l-14-8H8z" />
        <path d="M101 4c6 2 9 7 9 16s-3 14-9 16z" />
      </g>
      <ellipse cx="60" cy="20" rx="8.500" ry="4.500" fill="#0A0A0A" />
      <circle cx="58" cy="20" r="3" fill="#FFFFFF" />
    </svg>
  );
}

/** One kerb block per round: raced, simulated by the user, or still to come. */
function Kerb({
  races,
  raced,
  simulatedTo,
}: {
  races: RaceTable["Races"];
  raced: number;
  simulatedTo: number;
}) {
  return (
    <div
      aria-hidden="true"
      className={css({ display: "flex", height: "0.75rem" })}
    >
      {races.map(({ round, raceName }) => (
        <span
          key={round}
          title={`Round ${round}: ${raceName}`}
          data-state={
            round <= raced
              ? "raced"
              : round <= simulatedTo
                ? "simulated"
                : "remaining"
          }
          className={css({
            flex: 1,
            backgroundColor: "#46464C",
            _even: { backgroundColor: "#333338" },
            "&[data-state=raced]": {
              backgroundColor: "#D8291B",
              _even: { backgroundColor: "white" },
            },
            "&[data-state=simulated]": {
              backgroundColor: "gold",
              _even: { backgroundColor: "#FFE08A" },
            },
          })}
        />
      ))}
    </div>
  );
}

function TitleRace({ season }: { season: TrackSeason }) {
  const { driverStandings, eventSchedule, upcomingRaceResultList } = season;
  // Read once on mount: calling new Date() during render is impure.
  const [now] = useState(() => new Date());
  const { Races } = season.raceSchedule;
  const lastEvent =
    upcomingRaceResultList.at(-1)?.RaceEvent ??
    getLastEvent(eventSchedule, driverStandings.round, now);
  if (!lastEvent) return null;

  const { cars, finish } = getTitleRace(
    getStandingsAfterRounds(
      driverStandings.DriverStandings ?? [],
      upcomingRaceResultList,
    ),
    eventSchedule,
    lastEvent,
  );
  const raced = driverStandings.round;
  const simulatedTo = Math.max(
    raced,
    upcomingRaceResultList.at(-1)?.RaceEvent.Race.round ?? 0,
  );
  const simulated = simulatedTo - raced;

  return (
    <>
      {/* The standings below say the same in text. */}
      <div
        aria-hidden="true"
        className={track}
        style={{ height: `calc(var(--lane) * ${LANES})` }}
      >
        <div className={finishLine} />
        {cars
          .map((car, position) => ({ ...car, position }))
          // In a fixed order, as moving an element would restart its animation.
          .sort((a, b) => a.id.localeCompare(b.id))
          .map(({ id, code, color, points, progress, position }) => (
            <div
              key={id}
              className={lane}
              style={{ transform: `translateY(${position * 100}%)` }}
            >
              <div
                className={run}
                style={{
                  width: `calc(var(--start) + (100% - var(--start)) * ${progress})`,
                  animationDelay: `${position * 90}ms`,
                }}
              >
                <div
                  className={trail}
                  style={{
                    color: getReadableColor(color),
                    backgroundImage: `linear-gradient(90deg, transparent, ${color} calc(100% - 5.5rem))`,
                  }}
                >
                  <span>{code}</span>
                  <span>{points}</span>
                </div>
                <Car color={color} />
              </div>
            </div>
          ))}
      </div>
      <Kerb races={Races} raced={raced} simulatedTo={simulatedTo} />
      <div
        className={css({
          display: "flex",
          flexWrap: "wrap",
          justifyContent: "space-between",
          gap: "0.1rem 1rem",
          maxWidth: "70rem",
          margin: "0 auto",
          padding: "0.6rem 1rem 0.75rem",
          fontSize: "0.85rem",
          color: "thinGray",
        })}
      >
        <span>{season.raceSchedule.season} season</span>
        <span
          className={css({
            order: { base: 1, md: 0 },
            width: { base: "100%", md: "auto" },
          })}
        >
          {finish > cars[0].points
            ? `Finish line: ${finish} points, the leader's maximum`
            : `The leader finishes on ${finish} points`}
        </span>
        <span aria-live="polite">
          {`Round ${raced} of ${Races.length}${simulated ? `, ${simulated} simulated` : ""}`}
        </span>
      </div>
    </>
  );
}

/** The title fight as a race. Without a season, an empty track. */
export function SeasonTrack({ season }: { season: TrackSeason | undefined }) {
  if (season) return <TitleRace season={season} />;
  return (
    <div
      aria-hidden="true"
      className={css({ paddingBottom: { base: "4.500rem", md: "3.250rem" } })}
    >
      <div className={track} style={{ height: `calc(var(--lane) * ${LANES})` }}>
        <div className={finishLine} />
      </div>
    </div>
  );
}
