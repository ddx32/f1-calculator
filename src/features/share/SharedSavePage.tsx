import { useEffect, useRef, useState } from "react";

import { css } from "../../../styled-system/css";
import { formatUnixDate } from "../../common/formatDate";
import {
  getLastRound,
  getLastSimulatedEvent,
} from "../../common/getRemainingEvents";
import { Footer } from "../../components/layout/Footer";
import { LoadError } from "../../components/layout/LoadError";
import { LoadingLayout } from "../../components/layout/LoadingLayout";
import { Masthead } from "../../components/layout/Masthead";
import { NoSeasonData } from "../../components/layout/NoSeasonData";
import { Dialog } from "../../components/ui/Dialog";
import { SectionHeader } from "../../components/ui/SectionHeader";
import { restoreSnapshot } from "../../services/snapshot";
import { getStandingsAfterRounds } from "../../services/standings";
import { UpcomingRaceResult } from "../simulator/UpcomingRaceResult";
import { Standings } from "../standings/Standings";
import { fetchSharedSave } from "./savesApi";
import { getShareImageData } from "./shareImage";
import { SharePanel } from "./SharePanel";

async function load(id: string) {
  const save = await fetchSharedSave(id);
  if (!save) return null;
  const restored = restoreSnapshot(save.snapshot);
  const lastEvent =
    getLastSimulatedEvent(restored.upcomingRaceResultList) ??
    getLastRound(restored.eventSchedule, save.snapshot.driverStandings);
  if (!lastEvent) return null;
  const simulation = { ...restored, lastEvent };
  return {
    ...save,
    ...simulation,
    image: getShareImageData(save.title, simulation),
  };
}

type Save = NonNullable<Awaited<ReturnType<typeof load>>>;

function SharedSave({ id, save }: { id: string; save: Save }) {
  const [expanded, setExpanded] = useState<string>();
  const dialog = useRef<HTMLDialogElement>(null);
  // Most visitors only look, so the images wait until someone shares.
  const [hasShared, setHasShared] = useState(false);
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
        <button
          type="button"
          onClick={() => {
            setHasShared(true);
            dialog.current?.showModal();
          }}
          className={css({
            width: "100%",
            marginTop: "0.5rem",
            padding: "0.75rem",
            backgroundColor: "transparent",
            border: "1px solid token(colors.lightGray)",
            fontWeight: "bold",
            _hover: { backgroundColor: "darkGray" },
          })}
        >
          Share this prediction
        </button>
        <Dialog ref={dialog} title="Share this prediction" isFullScreen>
          {hasShared && <SharePanel id={id} data={save.image} />}
        </Dialog>
      </section>

      <Standings
        lastRound={save.lastEvent}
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
