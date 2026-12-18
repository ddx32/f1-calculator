import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";

import { css } from "../../../../styled-system/css";
import { getTeamColor } from "../../../constants/constructorsData";
import { getPointsPerRace } from "../../../services/pointsCalculations";
import { RaceResult, RaceType } from "../../../types/entities";

const resultRow = css({
  display: "flex",
  alignItems: "center",
  gap: "0.5rem",
  backgroundColor: "midGray",
  padding: "0.4rem 0.5rem",
  marginBottom: "2px",
  cursor: "grab",
  touchAction: "none",
  _active: { cursor: "grabbing" },
});

export function ResultRow({
  result,
  index,
  raceType,
}: {
  result: RaceResult;
  index: number;
  raceType: RaceType;
}) {
  const position = index + 1;
  const pointsGained = getPointsPerRace(index, raceType);

  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: result.Driver.driverId });

  return (
    <div
      ref={setNodeRef}
      style={{
        transform: CSS.Transform.toString(transform),
        transition,
        position: "relative",
        zIndex: isDragging ? 1 : undefined,
        boxShadow: isDragging
          ? "0 0.5rem 1.5rem rgba(0, 0, 0, 0.5)"
          : undefined,
      }}
      {...attributes}
      {...listeners}
      className={resultRow}
    >
      <span aria-hidden="true" className={css({ color: "lightGray" })}>
        ⠿
      </span>
      <span
        className={css({
          flex: "1.5rem 0 0",
          textAlign: "right",
          fontWeight: "bold",
          fontVariantNumeric: "tabular-nums",
        })}
      >
        {position}
      </span>
      <span
        className={css({
          flex: "1",
          borderLeft: "0.25rem solid",
          paddingLeft: "0.5rem",
        })}
        style={{ borderLeftColor: getTeamColor(result.Constructors.at(-1)) }}
      >
        {result.Driver.givenName} {result.Driver.familyName}
      </span>
      <span
        className={css({
          color: "gold",
          fontWeight: "bold",
          fontVariantNumeric: "tabular-nums",
        })}
      >
        {pointsGained > 0 && `+${pointsGained}`}
      </span>
    </div>
  );
}
