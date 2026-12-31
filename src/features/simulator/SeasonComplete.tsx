import { ReactNode } from "react";

import { css } from "../../../styled-system/css";
import { SectionHeader } from "../../components/ui/SectionHeader";
import { getConstructorMeta } from "../../constants/constructorsData";
import chequeredFlagSrc from "../../svg/chequered-flag.svg";
import trophySrc from "../../svg/trophy-secured.svg";
import {
  ConstructorStanding,
  DriverStanding,
  RaceEvent,
  RaceType,
} from "../../types/entities";

const chequeredStrip = css({
  height: "0.75rem",
  backgroundImage: "repeating-conic-gradient(#fff 0 25%, #171717 0 50%)",
  backgroundSize: "0.75rem 0.75rem",
});

const label = css({
  display: "flex",
  alignItems: "center",
  gap: "0.4rem",
  color: "gold",
  fontSize: "0.8rem",
  fontWeight: "bold",
  letterSpacing: "0.12em",
  textTransform: "uppercase",
  marginBottom: "0.3rem",

  "& img": { width: "0.9rem" },
});

function Champion({
  title,
  accent,
  name,
  detail,
  points,
}: {
  title: string;
  accent: string;
  name: ReactNode;
  detail: string;
  points: number;
}) {
  return (
    <div>
      <div className={label}>
        <img src={trophySrc} alt="" />
        {title}
      </div>
      <div
        className={css({
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: "1rem",
          backgroundColor: "midGray",
          borderLeft: "0.3rem solid",
          padding: "0.5rem 0.75rem",
        })}
        style={{ borderLeftColor: accent }}
      >
        <div>
          <div className={css({ fontSize: "1.2rem", fontWeight: "bold" })}>
            {name}
          </div>
          <div className={css({ color: "thinGray", fontSize: "0.9rem" })}>
            {detail}
          </div>
        </div>
        <div className={css({ textAlign: "right", lineHeight: 1 })}>
          <div className={css({ fontSize: "1.6rem", fontWeight: "bold" })}>
            {points}
          </div>
          <div className={css({ color: "thinGray", fontSize: "0.75rem" })}>
            PTS
          </div>
        </div>
      </div>
    </div>
  );
}

function plural(count: number, word: string) {
  return `${count} ${word}${count === 1 ? "" : "s"}`;
}

type Props = {
  eventSchedule: RaceEvent[];
  driverChampion: DriverStanding;
  constructorChampion: ConstructorStanding;
};

export function SeasonComplete({
  eventSchedule,
  driverChampion,
  constructorChampion,
}: Props) {
  const season = Number(eventSchedule[0].Race.season);
  const grandsPrix = eventSchedule.filter(
    (event) => event.eventType === RaceType.GRAND_PRIX,
  ).length;
  const sprints = eventSchedule.length - grandsPrix;

  const driverTeam = driverChampion.Constructors[0];
  const driverAccent =
    (driverTeam && getConstructorMeta(driverTeam)?.primaryColor) ?? "#E1A500";
  const constructorAccent =
    getConstructorMeta(constructorChampion.Constructor)?.primaryColor ??
    "#E1A500";

  return (
    <section>
      <SectionHeader detail="Every race has been run">
        Season complete
      </SectionHeader>
      <div className={css({ backgroundColor: "darkGray" })}>
        <div className={chequeredStrip} />

        <div
          className={css({
            padding: "1.25rem 1rem 1rem",
            display: "grid",
            gap: "1.25rem",
          })}
        >
          <div
            className={css({
              display: "flex",
              alignItems: "center",
              gap: "1rem",
            })}
          >
            <img
              src={chequeredFlagSrc}
              alt=""
              className={css({
                width: "4.5rem",
                flexShrink: 0,
                transformOrigin: "20% 90%",
                animation: "flagWave 1.6s ease-in-out infinite alternate",
                _motionReduce: { animation: "none" },
              })}
            />
            <div>
              <div className={label}>Chequered flag</div>
              <h2
                className={css({
                  fontSize: "1.6rem",
                  lineHeight: 1.1,
                  marginBottom: "0.3rem",
                })}
              >
                That&apos;s a wrap on {season}
              </h2>
              <div className={css({ color: "thinGray" })}>
                {grandsPrix} {grandsPrix === 1 ? "Grand Prix" : "Grands Prix"}
                {sprints > 0 && ` and ${plural(sprints, "Sprint")}`} in the
                books.
              </div>
            </div>
          </div>

          <Champion
            title="Drivers' champion"
            accent={driverAccent}
            name={`${driverChampion.Driver.givenName} ${driverChampion.Driver.familyName}`}
            detail={[driverTeam?.name, plural(driverChampion.wins, "win")]
              .filter(Boolean)
              .join(" · ")}
            points={driverChampion.points}
          />

          <Champion
            title="Constructors' champion"
            accent={constructorAccent}
            name={constructorChampion.Constructor.name}
            detail={plural(constructorChampion.wins, "win")}
            points={constructorChampion.points}
          />

          <p
            className={css({
              color: "thinGray",
              borderTop: "1px solid token(colors.lightGray)",
              paddingTop: "0.75rem",
            })}
          >
            The final standings are locked in. See you in {season + 1}!
          </p>
        </div>
      </div>
    </section>
  );
}
