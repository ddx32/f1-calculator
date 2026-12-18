import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, test } from "vitest";

import {
  RaceResult,
  RaceType,
  UpcomingRaceResult,
} from "../../../types/entities";
import { RaceResultEditor } from "./RaceResultEditor";

const raceResult = (eventType: RaceType): UpcomingRaceResult =>
  ({
    RaceEvent: { eventType },
    results: Array.from({ length: 12 }, (_, i) => ({
      Driver: {
        driverId: `d${i}`,
        givenName: "Driver",
        familyName: `${i + 1}`,
      },
      Constructors: [],
    })) as unknown as RaceResult[],
  }) as UpcomingRaceResult;

const rows = () =>
  screen
    .getAllByRole("button")
    .filter((el) => el.getAttribute("aria-roledescription") === "sortable");

test.each([
  [RaceType.GRAND_PRIX, 10],
  [RaceType.SPRINT_RACE, 8],
])("%s shows the %i points finishers, then everyone", async (type, scoring) => {
  const user = userEvent.setup();
  render(
    <RaceResultEditor raceResult={raceResult(type)} setRaceResult={() => {}} />,
  );

  expect(rows()).toHaveLength(scoring);
  await user.click(screen.getByRole("button", { name: "Show all 12 drivers" }));
  expect(rows()).toHaveLength(12);
  await user.click(
    screen.getByRole("button", { name: `Show the top ${scoring} only` }),
  );
  expect(rows()).toHaveLength(scoring);
});
