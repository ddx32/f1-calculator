import { useMutation } from "@tanstack/react-query";
import { SubmitEvent, useMemo, useState } from "react";

import { css } from "../../../styled-system/css";
import { getEventName } from "../../common/getEventName";
import {
  hint,
  input,
  primaryButton,
  stack,
} from "../../components/ui/formStyles";
import { SnapshotSource } from "../../services/snapshot";
import { useStore } from "../../store";
import { RaceEvent } from "../../types/entities";
import { addSaveImage, createSave } from "./savesApi";
import { getShareImageData, ShareStyle } from "./shareImage";
import { SharePanel } from "./SharePanel";

export type SaveFormProps = Omit<SnapshotSource, "simulatedRaces"> & {
  eventSchedule: RaceEvent[];
  /** The last race run or simulated. */
  lastEvent: RaceEvent;
};

export function SaveForm({
  driverStandings,
  constructorStandings,
  raceSchedule,
  eventSchedule,
  lastEvent,
}: SaveFormProps) {
  const simulatedRaces = useStore((s) => s.simulatedRaces);
  const [title, setTitle] = useState(() =>
    `${lastEvent.Race.season} after the ${getEventName(lastEvent, " Sprint")}`.slice(
      0,
      80,
    ),
  );
  const image = useMemo(
    () =>
      getShareImageData(title.trim(), {
        eventSchedule,
        driverStandings: driverStandings.DriverStandings,
        constructorStandings: constructorStandings.ConstructorStandings,
        simulatedRaces,
        lastEvent,
      }),
    [
      title,
      eventSchedule,
      driverStandings,
      constructorStandings,
      simulatedRaces,
      lastEvent,
    ],
  );

  const save = useMutation({
    mutationFn: async (style: ShareStyle) => {
      const { id } = await createSave(title, {
        driverStandings,
        constructorStandings,
        raceSchedule,
        simulatedRaces,
      });
      // Before showing the link, so its first preview has the image.
      await addSaveImage(id, style, image);
      return id;
    },
  });

  const submit = (event: SubmitEvent, style: ShareStyle) => {
    event.preventDefault();
    save.mutate(style);
  };

  return (
    <SharePanel
      id={save.data}
      data={image}
      renderSaveForm={(style) => (
        <form onSubmit={(event) => submit(event, style)} className={stack()}>
          <label className={css({ width: "100%", fontWeight: "bold" })}>
            Title
            <input
              className={input({ layout: "fullWidth" })}
              required
              maxLength={80}
              disabled={save.isPending}
              value={title}
              onChange={(event) => setTitle(event.target.value)}
            />
          </label>
          {save.error && <p role="alert">{save.error.message}</p>}
          <button
            type="submit"
            className={primaryButton}
            disabled={save.isPending}
          >
            {save.isPending ? "Saving…" : "Save and get a link"}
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
