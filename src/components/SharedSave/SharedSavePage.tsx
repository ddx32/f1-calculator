import { useEffect, useState } from "react";

import { css } from "../../../styled-system/css";
import { fetchSharedSave } from "../../api/saves";
import { formatUnixDate } from "../../common/formatDate";
import { getShareImageData } from "../../services/shareImage";
import { restoreSnapshot } from "../../services/snapshot";
import { getStandingsAfterRounds } from "../../services/standings";
import { SectionHeader } from "../common/SectionHeader";
import { SharePanel } from "../common/SharePanel";
import { Footer } from "../Footer";
import { Masthead } from "../layout/Masthead";
import { LoadError } from "../LoadError";
import { LoadingLayout } from "../LoadingLayout";
import { NoSeasonData } from "../NoSeasonData";
import { Standings } from "../Standings/Standings";
import { UpcomingRaceResult } from "../UpcomingRaceResults/UpcomingRaceResult";

async function load(id: string) {
  const save = await fetchSharedSave(id);
  if (!save) return null;
  const simulation = restoreSnapshot(save.snapshot);
  return {
    ...save,
    ...simulation,
    image: getShareImageData(save.title, simulation),
  };
}

type Save = NonNullable<Awaited<ReturnType<typeof load>>>;

function SharedSave({ id, save }: { id: string; save: Save }) {
  const [expanded, setExpanded] = useState<string>();
  const { driverStandings, constructorStandings, upcomingRaceResultList } =
    save;

  return (
    <>
      <section>
        <SectionHeader
          detail={`Predicted${save.username ? ` by ${save.username}` : ""} on ${formatUnixDate(save.createdAt)}`}
        >
          {save.title}
        </SectionHeader>
        {upcomingRaceResultList.map((raceResult) => {
          const { id } = raceResult.RaceEvent;
          return (
            <UpcomingRaceResult
              key={id}
              raceResult={raceResult}
              expanded={id === expanded}
              toggleExpanded={() =>
                setExpanded(id === expanded ? undefined : id)
              }
            />
          );
        })}
        <a
          href="/"
          className={css({
            display: "block",
            padding: "0.75rem",
            backgroundColor: "gold",
            color: "black",
            textAlign: "center",
            fontWeight: "bold",
            _hover: { opacity: 0.9 },
          })}
        >
          Make your own prediction
        </a>
        <details
          className={css({
            marginTop: "0.5rem",
            padding: "0.75rem",
            backgroundColor: "darkGray",
          })}
        >
          <summary className={css({ cursor: "pointer", fontWeight: "bold" })}>
            Share this prediction
          </summary>
          <div className={css({ paddingTop: "0.75rem" })}>
            <SharePanel id={id} data={save.image} />
          </div>
        </details>
      </section>

      <Standings
        lastRound={upcomingRaceResultList.at(-1)!.RaceEvent}
        raceSchedule={save.eventSchedule}
        driverStandings={getStandingsAfterRounds(
          driverStandings,
          upcomingRaceResultList,
        )}
        constructorStandings={getStandingsAfterRounds(
          constructorStandings,
          upcomingRaceResultList,
        )}
        actualStandings={{
          drivers: driverStandings,
          constructors: constructorStandings,
        }}
      />
    </>
  );
}

export function SharedSavePage({ id }: { id: string }) {
  /** undefined: loading; null: not found. */
  const [save, setSave] = useState<Save | null>();
  const [isError, setIsError] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    load(id).then(setSave, () => setIsError(true));
  }, [id, attempt]);

  const retry = () => {
    setIsError(false);
    setAttempt((count) => count + 1);
  };

  return (
    <>
      <Masthead />
      <main
        className={css({
          display: "grid",
          gap: "1.5rem",
          gridTemplateColumns: "repeat(auto-fit, minmax(20rem, 1fr))",
          alignItems: "start",
          maxWidth: "70rem",
          margin: "0 auto",
          padding: "1.5rem 1rem 0",
        })}
      >
        {isError ? (
          <LoadError onRetry={retry} />
        ) : save ? (
          <SharedSave id={id} save={save} />
        ) : save === null ? (
          <NoSeasonData>
            This simulation doesn&apos;t exist or was deleted.
          </NoSeasonData>
        ) : (
          <LoadingLayout />
        )}
      </main>
      <Footer />
    </>
  );
}
