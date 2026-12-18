import React from "react";

import { css } from "../../../styled-system/css";

export function RemoveLastRaceResult({
  onClick,
}: {
  onClick: React.MouseEventHandler<HTMLButtonElement>;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={css({
        marginTop: "0.5rem",
        padding: "0.4rem 0",
        backgroundColor: "transparent",
        border: "none",
        color: "thinGray",
        textDecoration: "underline",
        textUnderlineOffset: "0.2em",
        _hover: { color: "white" },
      })}
    >
      Remove last race
    </button>
  );
}
