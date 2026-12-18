import {
  closestCenter,
  DndContext,
  DragEndEvent,
  KeyboardSensor,
  MouseSensor,
  TouchSensor,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { useState } from "react";

import { css } from "../../../../styled-system/css";
import { getPointsPerRace } from "../../../services/pointsCalculations";
import { UpcomingRaceResult } from "../../../types/entities";
import { ResultRow } from "./ResultRow";

export function RaceResultEditor({
  raceResult,
  setRaceResult,
}: {
  raceResult: UpcomingRaceResult;
  setRaceResult: (result: UpcomingRaceResult) => void;
}) {
  const sensors = useSensors(
    useSensor(MouseSensor),
    useSensor(TouchSensor, {
      activationConstraint: {
        delay: 250,
        tolerance: 5,
      },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  );

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;

    if (over && active.id !== over.id) {
      const oldIndex = raceResult.results.findIndex(
        (result) => result.Driver.driverId === active.id,
      );
      const newIndex = raceResult.results.findIndex(
        (result) => result.Driver.driverId === over.id,
      );

      const updatedOrder = arrayMove(raceResult.results, oldIndex, newIndex);

      setRaceResult({
        ...raceResult,
        results: updatedOrder,
      });
    }
  };

  const [showAll, setShowAll] = useState(false);
  const raceType = raceResult.RaceEvent.eventType;
  const scoring = raceResult.results.findIndex(
    (_, index) => getPointsPerRace(index, raceType) === 0,
  );
  const canCollapse = scoring !== -1;
  const visible =
    canCollapse && !showAll
      ? raceResult.results.slice(0, scoring)
      : raceResult.results;
  const items = visible.map((result) => result.Driver.driverId);

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCenter}
      onDragEnd={handleDragEnd}
    >
      <SortableContext items={items} strategy={verticalListSortingStrategy}>
        <div className={css({ padding: "0 0.75rem 0.75rem" })}>
          <p
            className={css({
              color: "thinGray",
              paddingBottom: "0.4rem",
              fontSize: "0.85rem",
            })}
          >
            Drag drivers into finishing order, or focus a row and use Space and
            the arrow keys.
          </p>
          {visible.map((result, index) => (
            <ResultRow
              key={result.Driver.driverId}
              result={result}
              index={index}
              raceType={raceType}
            />
          ))}
          {canCollapse && (
            <button
              type="button"
              aria-expanded={showAll}
              onClick={() => setShowAll((value) => !value)}
              className={css({
                display: "block",
                width: "100%",
                paddingTop: "0.5rem",
                textAlign: "left",
                color: "thinGray",
                backgroundColor: "transparent",
                border: "none",
                _hover: { color: "white" },
              })}
            >
              {showAll
                ? `Show the top ${scoring} only`
                : `Show all ${raceResult.results.length} drivers`}
            </button>
          )}
        </div>
      </SortableContext>
    </DndContext>
  );
}
