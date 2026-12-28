import { SubmitEvent, useRef, useState } from "react";

import { css, cx } from "../../../styled-system/css";
import { addSaveImage, createSave } from "../../api/saves";
import { getShareImageData, ShareImageData } from "../../services/shareImage";
import { storeDraft } from "../../services/snapshot";
import { useStore } from "../../store";
import { RaceType } from "../../types/entities";
import { Dialog } from "../common/Dialog";
import { button, hint, input, stack } from "../common/formStyles";
import { SharePanel } from "../common/SharePanel";
import { SignInForm } from "../common/SignInForm";
import { useAction } from "../common/useAction";

const narrow = css({ maxWidth: "36rem", margin: "0 auto" });

function SaveForm() {
  const driverStandings = useStore((s) => s.driverStandings);
  const constructorStandings = useStore((s) => s.constructorStandings);
  const raceSchedule = useStore((s) => s.raceSchedule);
  const upcomingRaceResultList = useStore((s) => s.upcomingRaceResultList);
  const lastEvent = upcomingRaceResultList.at(-1)?.RaceEvent;
  const [title, setTitle] = useState(() =>
    lastEvent
      ? `${lastEvent.Race.season} after the ${lastEvent.Race.raceName}${
          lastEvent.eventType === RaceType.SPRINT_RACE ? " Sprint" : ""
        }`.slice(0, 80)
      : "",
  );
  const eventSchedule = useStore((s) => s.eventSchedule);
  const [saved, setSaved] = useState<{ id: string; image: ShareImageData }>();
  const { run, isPending, errorMessage } = useAction();

  if (!driverStandings || !constructorStandings || !raceSchedule) return null;

  if (saved) {
    return (
      <SharePanel id={saved.id} data={saved.image}>
        <p role="status">
          Saved. Later changes to your simulation don&apos;t affect it, and you
          can delete it from your account.
        </p>
      </SharePanel>
    );
  }

  const submit = (event: SubmitEvent) => {
    event.preventDefault();
    run(
      () =>
        createSave(title, {
          driverStandings,
          constructorStandings,
          raceSchedule,
          upcomingRaceResultList,
        }),
      async ({ id }) => {
        const image = getShareImageData(title.trim(), {
          eventSchedule,
          driverStandings: driverStandings.DriverStandings ?? [],
          constructorStandings: constructorStandings.ConstructorStandings ?? [],
          upcomingRaceResultList,
        });
        // Before showing the link, so its first preview has the image.
        await addSaveImage(id, image);
        setSaved({ id, image });
      },
    );
  };

  return (
    <form onSubmit={submit} className={cx(stack, narrow)}>
      <label className={css({ width: "100%" })}>
        Title
        <input
          className={input}
          required
          maxLength={80}
          value={title}
          onChange={(event) => setTitle(event.target.value)}
        />
      </label>
      <p className={hint}>
        Saves are public: the page shows this title, your simulated results and
        your username, if you have one.
      </p>
      {errorMessage}
      <button type="submit" className={button} disabled={isPending}>
        Save and get a link
      </button>
    </form>
  );
}

export function SaveSimulation() {
  const dialog = useRef<HTMLDialogElement>(null);
  const user = useStore((s) => s.user);
  const driverStandings = useStore((s) => s.driverStandings);
  const upcomingRaceResultList = useStore((s) => s.upcomingRaceResultList);
  // Each opening starts afresh, so a changed simulation can be saved again.
  const [openCount, setOpenCount] = useState(0);

  const open = () => {
    setOpenCount((count) => count + 1);
    dialog.current?.showModal();
  };

  return (
    <>
      <button
        type="button"
        onClick={open}
        className={css({
          width: "100%",
          marginTop: "0.5rem",
          padding: "0.75rem",
          backgroundColor: "gold",
          color: "black",
          border: "none",
          fontWeight: "bold",
          _hover: { opacity: 0.9 },
        })}
      >
        Save &amp; share
      </button>

      <Dialog ref={dialog} title="Save & share" isFullScreen>
        {user ? (
          <SaveForm key={openCount} />
        ) : (
          <div className={cx(stack, narrow)}>
            <p>
              Sign in to save this simulation and get a link to share. It will
              be waiting when you open the emailed link in this browser.
            </p>
            <SignInForm
              onSent={() =>
                driverStandings &&
                storeDraft(driverStandings, upcomingRaceResultList)
              }
            />
          </div>
        )}
      </Dialog>
    </>
  );
}
