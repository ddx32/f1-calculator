import React from "react";

import { css } from "../../../styled-system/css";

export function AddNextRaceResults({
  raceName,
  onClick,
}: {
  raceName: string;
  onClick: React.MouseEventHandler<HTMLButtonElement>;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={css({
        display: "flex",
        alignItems: "center",
        gap: "0.75rem",
        width: "100%",
        padding: "0.75rem",
        textAlign: "left",
        backgroundColor: "transparent",
        border: "1px dashed token(colors.lightGray)",
        _hover: { borderColor: "thinGray", backgroundColor: "darkGray" },
      })}
    >
      <span
        aria-hidden="true"
        className={css({
          display: "grid",
          placeItems: "center",
          flexShrink: 0,
          width: "2rem",
          height: "2rem",
          backgroundColor: "white",
          color: "black",
          fontSize: "1.4rem",
          fontWeight: "bold",
          lineHeight: 1,
        })}
      >
        +
      </span>
      <span>
        <strong className={css({ display: "block" })}>Add next race</strong>
        <span className={css({ color: "thinGray", fontSize: "0.9rem" })}>
          {raceName}
        </span>
      </span>
    </button>
  );
}
