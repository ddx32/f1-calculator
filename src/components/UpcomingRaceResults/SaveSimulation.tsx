import { SubmitEvent, useMemo, useRef, useState } from "react";

import { css, cx } from "../../../styled-system/css";
import { addSaveImage, createSave } from "../../api/saves";
import { getShareImageData, ShareStyle } from "../../services/shareImage";
import { useStore } from "../../store";
import { RaceEvent, RaceType } from "../../types/entities";
import { Dialog } from "../common/Dialog";
import { hint, input, stack } from "../common/formStyles";
import { SharePanel } from "../common/SharePanel";
import { SignInForm } from "../common/SignInForm";
import { useAction } from "../common/useAction";

const narrow = css({ maxWidth: "36rem", margin: "0 auto" });

const primary = css({
  width: "100%",
  padding: "0.75rem",
  backgroundColor: "gold",
  color: "black",
  border: "none",
  fontWeight: "bold",
  _hover: { opacity: 0.9 },
  _disabled: { opacity: 0.6 },
});

/** lastEvent: the last race run or simulated. */
function SaveForm({ lastEvent }: { lastEvent: RaceEvent }) {
  const driverStandings = useStore((s) => s.driverStandings);
  const constructorStandings = useStore((s) => s.constructorStandings);
  const raceSchedule = useStore((s) => s.raceSchedule);
  const upcomingRaceResultList = useStore((s) => s.upcomingRaceResultList);
  const [title, setTitle] = useState(() =>
    `${lastEvent.Race.season} after the ${lastEvent.Race.raceName}${
      lastEvent.eventType === RaceType.SPRINT_RACE ? " Sprint" : ""
    }`.slice(0, 80),
  );
  const eventSchedule = useStore((s) => s.eventSchedule);
  const [savedId, setSavedId] = useState<string>();
  const { run, isPending, errorMessage } = useAction();
  const image = useMemo(
    () =>
      getShareImageData(title.trim(), {
        eventSchedule,
        driverStandings: driverStandings?.DriverStandings ?? [],
        constructorStandings: constructorStandings?.ConstructorStandings ?? [],
        upcomingRaceResultList,
        lastEvent,
      }),
    [
      title,
      eventSchedule,
      driverStandings,
      constructorStandings,
      upcomingRaceResultList,
      lastEvent,
    ],
  );

  if (!driverStandings || !constructorStandings || !raceSchedule) return null;

  const submit = (event: SubmitEvent, style: ShareStyle) => {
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
        // Before showing the link, so its first preview has the image.
        await addSaveImage(id, style, image);
        setSavedId(id);
      },
    );
  };

  return (
    <SharePanel
      id={savedId}
      data={image}
      renderSaveForm={(style) => (
        <form onSubmit={(event) => submit(event, style)} className={stack}>
          <label className={css({ width: "100%", fontWeight: "bold" })}>
            Title
            <input
              className={input}
              style={{ width: "100%" }}
              required
              maxLength={80}
              disabled={isPending}
              value={title}
              onChange={(event) => setTitle(event.target.value)}
            />
          </label>
          {errorMessage}
          <button type="submit" className={primary} disabled={isPending}>
            {isPending ? "Saving…" : "Save and get a link"}
          </button>
          <p className={hint}>
            Saves are public: the page shows this title, your simulated results
            and your username, if you have one.
          </p>
        </form>
      )}
    />
  );
}

export function SaveSimulation({ lastEvent }: { lastEvent: RaceEvent }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const user = useStore((s) => s.user);
  // Each opening starts afresh, so a changed simulation can be saved again.
  const [isOpen, setIsOpen] = useState(false);

  const open = () => {
    setIsOpen(true);
    dialog.current?.showModal();
  };

  return (
    <>
      <button
        type="button"
        onClick={open}
        className={primary}
        style={{ marginTop: "0.5rem" }}
      >
        Save &amp; share
      </button>

      <Dialog
        ref={dialog}
        title="Save & share"
        isFullScreen
        onClose={() => setIsOpen(false)}
      >
        {user ? (
          isOpen && <SaveForm lastEvent={lastEvent} />
        ) : (
          <div className={cx(stack, narrow)}>
            <p>
              Sign in to save this simulation and get a link to share. It will
              be waiting when you open the emailed link in this browser.
            </p>
            <SignInForm />
          </div>
        )}
      </Dialog>
    </>
  );
}
