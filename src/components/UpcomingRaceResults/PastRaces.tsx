import { SubmitEvent, useState } from "react";

import { css } from "../../../styled-system/css";
import { fetchApi } from "../../api/api";
import { transformRaceResults } from "../../api/transforms";
import { isEdited } from "../../services/standings";
import { useStore } from "../../store";
import { RaceResultsResponseSchema } from "../../types/apiSchemas";
import {
  DriverStanding,
  RaceEvent,
  RaceType,
  UpcomingRaceResult as UpcomingRaceResultType,
} from "../../types/entities";
import { Chevron } from "../common/Chevron";
import { button, hint } from "../common/formStyles";
import { SectionHeader } from "../common/SectionHeader";
import { UpcomingRaceResult } from "./UpcomingRaceResult";

const GROUPS = [
  { label: "Grands Prix", type: RaceType.GRAND_PRIX },
  { label: "Sprints", type: RaceType.SPRINT_RACE },
];

const inCalendarOrder = (
  { RaceEvent: a }: UpcomingRaceResultType,
  { RaceEvent: b }: UpcomingRaceResultType,
) =>
  a.Race.round - b.Race.round ||
  // A Sprint comes before its Grand Prix.
  Number(b.eventType === RaceType.SPRINT_RACE) -
    Number(a.eventType === RaceType.SPRINT_RACE);

/** Lets the user change the results of races already run, picked one by one. */
export function PastRaces({
  events,
  driverStandings,
}: {
  events: RaceEvent[];
  driverStandings: DriverStanding[];
}) {
  const raceResultList = useStore((s) => s.upcomingRaceResultList);
  const setRaceResultList = useStore((s) => s.setUpcomingRaceResultList);
  const edited = raceResultList.filter(({ actual }) => actual);

  const [expandedId, setExpandedId] = useState<string>();
  /** Real results of the races picked here; undefined: loading; null: failed. */
  const [picked, setPicked] = useState<
    Record<string, UpcomingRaceResultType | null | undefined>
  >({});

  const isListed = ({ id }: RaceEvent) =>
    id in picked || edited.some(({ RaceEvent }) => RaceEvent.id === id);
  const unlisted = events.filter((event) => !isListed(event)).toReversed();

  const setRaceResult = (result: UpcomingRaceResultType) => {
    const { id } = result.RaceEvent;
    // Stays listed even when dragged back to the real order.
    setPicked((all) => ({ ...all, [id]: result }));
    setRaceResultList((list) =>
      [
        ...list.filter(({ RaceEvent }) => RaceEvent.id !== id),
        ...(isEdited(result) ? [result] : []),
      ].sort(inCalendarOrder),
    );
  };

  const remove = ({ id }: RaceEvent) => {
    setPicked((all) =>
      Object.fromEntries(Object.entries(all).filter(([key]) => key !== id)),
    );
    setRaceResultList((list) =>
      list.filter(({ RaceEvent }) => RaceEvent.id !== id),
    );
  };

  // One race at a time: the API limits how many requests it takes.
  const load = async (event: RaceEvent) => {
    setPicked((all) => ({ ...all, [event.id]: undefined }));
    let result: UpcomingRaceResultType | null = null;
    try {
      const data = await fetchApi(
        event.eventType === RaceType.SPRINT_RACE
          ? "sprintResults"
          : "raceResults",
        Number(event.Race.season),
        RaceResultsResponseSchema,
        event.Race.round,
      );
      result = transformRaceResults(data, event, driverStandings);
    } catch (error) {
      console.error(error);
    }
    // It may have been removed in the meantime.
    setPicked((all) =>
      event.id in all ? { ...all, [event.id]: result } : all,
    );
  };

  const pick = (submitted: SubmitEvent<HTMLFormElement>) => {
    submitted.preventDefault();
    const id = new FormData(submitted.currentTarget).get("race");
    const event = unlisted.find((event) => event.id === id);
    if (!event) return;
    setExpandedId(event.id);
    load(event);
  };

  return (
    <section className={css({ marginTop: "1.5rem" })}>
      <SectionHeader detail="Change a real result to see what it would have meant">
        Past races
      </SectionHeader>

      {events.filter(isListed).map((event) => {
        const raceResult =
          edited.find(({ RaceEvent }) => RaceEvent.id === event.id) ??
          picked[event.id];
        const isExpanded = expandedId === event.id;

        return (
          <UpcomingRaceResult
            key={event.id}
            raceResult={raceResult ?? { RaceEvent: event, results: [] }}
            setRaceResult={setRaceResult}
            expanded={isExpanded}
            toggleExpanded={() =>
              setExpandedId(isExpanded ? undefined : event.id)
            }
            onRemove={() => remove(event)}
          >
            {!raceResult && (
              <div className={css({ padding: "0 0.75rem 0.75rem" })}>
                {picked[event.id] === null ? (
                  <div role="alert">
                    <p className={css({ marginBottom: "0.5rem" })}>
                      Couldn&apos;t load this result.
                    </p>
                    <button
                      type="button"
                      className={button}
                      onClick={() => load(event)}
                    >
                      Try again
                    </button>
                  </div>
                ) : (
                  <p role="status" className={hint}>
                    Loading the result…
                  </p>
                )}
              </div>
            )}
          </UpcomingRaceResult>
        );
      })}

      {unlisted.length > 0 && (
        <form
          onSubmit={pick}
          className={css({
            padding: "0.75rem",
            border: "1px dashed token(colors.lightGray)",
          })}
        >
          <label htmlFor="past-race" className={css({ fontWeight: "bold" })}>
            Edit a past race
          </label>
          <div
            className={css({
              display: "flex",
              gap: "0.5rem",
              marginTop: "0.5rem",
            })}
          >
            <div
              className={css({
                position: "relative",
                flex: 1,
                minWidth: 0,
                "& img": {
                  position: "absolute",
                  right: "0.75rem",
                  top: "calc(50% - 0.8rem)",
                  height: "1.6rem",
                  width: "0.6rem",
                  pointerEvents: "none",
                },
              })}
            >
              <select
                // Back to the placeholder after each pick.
                key={unlisted.length}
                id="past-race"
                name="race"
                required
                defaultValue=""
                className={css({
                  appearance: "none",
                  width: "100%",
                  height: "100%",
                  padding: "0.5rem 2.25rem 0.5rem 0.75rem",
                  backgroundColor: "midGray",
                  border: "1px solid token(colors.lightGray)",
                  borderRadius: 0,
                  color: "white",
                  textOverflow: "ellipsis",
                  cursor: "pointer",
                  _hover: { borderColor: "thinGray" },
                })}
              >
                <option value="" disabled>
                  Choose a race
                </option>
                {GROUPS.map(({ label, type }) => {
                  const group = unlisted.filter(
                    ({ eventType }) => eventType === type,
                  );
                  return (
                    group.length > 0 && (
                      <optgroup key={label} label={label}>
                        {group.map(({ id, Race }) => (
                          <option key={id} value={id}>
                            R{Race.round} {Race.raceName}
                            {type === RaceType.SPRINT_RACE && " (Sprint)"}
                          </option>
                        ))}
                      </optgroup>
                    )
                  );
                })}
              </select>
              <Chevron expanded />
            </div>
            <button type="submit" className={button}>
              Edit
            </button>
          </div>
        </form>
      )}
    </section>
  );
}
