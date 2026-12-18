import { ReactNode, useState } from "react";

import { css, cx } from "../../../styled-system/css";
import { TitleChance } from "../../types/entities";
import { TitleTrophy } from "./TitleTrophy";

export type TowerRow = {
  id: string;
  position: number;
  /** Places gained (+) or lost (−) against the real standings. */
  delta?: number;
  name: ReactNode;
  accent: string;
  points: number;
  titleChance?: TitleChance;
};

const COLLAPSED_ROWS = 5;

const numeric = css({
  fontVariantNumeric: "tabular-nums",
  textAlign: "right",
  whiteSpace: "nowrap",
});

const headerCell = css({
  color: "thinGray",
  fontSize: "0.75rem",
  fontWeight: "normal",
  padding: "0 0.5rem 0.35rem",
});

function Delta({ value }: { value?: number }) {
  if (!value) return null;
  const up = value > 0;
  const label = `${up ? "Up" : "Down"} ${Math.abs(value)}`;
  return (
    <span
      title={label}
      aria-label={label}
      className={css({
        fontSize: "0.65rem",
        lineHeight: 1,
        marginRight: "0.3rem",
      })}
      style={{ color: up ? "#4CC38A" : "#E5484D" }}
    >
      {up ? "▲" : "▼"}
      {Math.abs(value)}
    </span>
  );
}

export function StandingsTower({
  title,
  noun,
  nameHeader,
  rows,
}: {
  title: string;
  /** Plural, for the "Show all" button, e.g. "drivers". */
  noun: string;
  nameHeader: string;
  rows: TowerRow[];
}) {
  const [showAll, setShowAll] = useState(false);
  const visible = showAll ? rows : rows.slice(0, COLLAPSED_ROWS);
  const leaderPoints = rows[0]?.points ?? 0;

  return (
    <div
      className={css({
        backgroundColor: "darkGray",
        padding: "0.75rem 0 0.25rem",
        marginBottom: "0.75rem",
      })}
    >
      <h3
        className={css({
          fontSize: "1.1rem",
          fontWeight: "bold",
          padding: "0 0.75rem 0.5rem",
        })}
      >
        {title}
      </h3>

      <table
        className={css({
          width: "100%",
          borderCollapse: "separate",
          borderSpacing: "0 2px",
        })}
      >
        <thead>
          <tr>
            <th className={cx(headerCell, numeric)}>Pos</th>
            <th className={cx(headerCell, css({ textAlign: "left" }))}>
              {nameHeader}
            </th>
            <th className={cx(headerCell, numeric)}>Pts</th>
            <th className={cx(headerCell, numeric)}>Gap</th>
            <th className={headerCell}>
              <span className={css({ srOnly: true })}>Title</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {visible.map((row) => {
            const secured = row.titleChance === TitleChance.SECURED;
            return (
              <tr
                key={row.id}
                className={css({
                  backgroundColor: "midGray",
                  "& > td": { padding: "0.45rem 0.5rem" },
                })}
                style={
                  secured
                    ? { backgroundColor: "rgba(225, 165, 0, 0.16)" }
                    : undefined
                }
              >
                <td
                  className={cx(
                    numeric,
                    css({ width: "3.5rem", fontWeight: "bold" }),
                  )}
                >
                  <Delta value={row.delta} />
                  <span
                    className={css({ fontSize: "1.1rem" })}
                    style={secured ? { color: "#E1A500" } : undefined}
                  >
                    {row.position}
                  </span>
                </td>
                <td
                  className={css({
                    borderLeft: "0.25rem solid",
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                    whiteSpace: "nowrap",
                    maxWidth: "0",
                    width: "100%",
                  })}
                  style={{ borderLeftColor: row.accent }}
                >
                  {row.name}
                </td>
                <td className={cx(numeric, css({ fontWeight: "bold" }))}>
                  {row.points}
                </td>
                <td className={cx(numeric, css({ color: "thinGray" }))}>
                  {row.points === leaderPoints
                    ? "–"
                    : `−${leaderPoints - row.points}`}
                </td>
                <td className={css({ width: "2rem", minWidth: "2rem" })}>
                  <TitleTrophy titleChance={row.titleChance} />
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>

      {rows.length > COLLAPSED_ROWS && (
        <button
          type="button"
          aria-expanded={showAll}
          onClick={() => setShowAll((value) => !value)}
          className={css({
            display: "block",
            width: "100%",
            padding: "0.5rem 0.75rem",
            textAlign: "left",
            color: "thinGray",
            backgroundColor: "transparent",
            border: "none",
            _hover: { color: "white" },
          })}
        >
          {showAll
            ? `Show top ${COLLAPSED_ROWS}`
            : `Show all ${rows.length} ${noun}`}
        </button>
      )}
    </div>
  );
}
