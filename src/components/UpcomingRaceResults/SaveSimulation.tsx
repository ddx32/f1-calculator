import { SubmitEvent, useRef, useState } from "react";

import { css } from "../../../styled-system/css";
import { createSave } from "../../api/saves";
import { storeDraft } from "../../services/snapshot";
import { useStore } from "../../store";
import { RaceType } from "../../types/entities";
import { Dialog } from "../common/Dialog";
import { button, hint, input, stack } from "../common/formStyles";
import { ShareLink } from "../common/ShareLink";
import { SignInForm } from "../common/SignInForm";
import { useAction } from "../common/useAction";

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
  const [savedId, setSavedId] = useState<string>();
  const { run, isPending, errorMessage } = useAction();

  if (!driverStandings || !constructorStandings || !raceSchedule) return null;

  if (savedId) {
    return (
      <div className={stack}>
        <p role="status">Saved. Anyone with this link can see it:</p>
        <ShareLink id={savedId} />
        <p className={hint}>
          Later changes to your simulation don&apos;t affect it. You can delete
          it from your account.
        </p>
      </div>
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
      ({ id }) => setSavedId(id),
    );
  };

  return (
    <form onSubmit={submit} className={stack}>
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
        Saving creates a public link showing this title, your simulated results
        and your username, if you have one.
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

      <Dialog ref={dialog} title="Save & share">
        {user ? (
          <SaveForm key={openCount} />
        ) : (
          <div className={stack}>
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
