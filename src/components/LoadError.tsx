import { css } from "../../styled-system/css";

export function LoadError({ onRetry }: { onRetry: () => void }) {
  return (
    <div
      role="alert"
      className={css({
        gridColumn: "1 / -1",
        display: "grid",
        justifyItems: "center",
        gap: "0.75rem",
        padding: "2rem 1rem",
        backgroundColor: "darkGray",
        textAlign: "center",
      })}
    >
      <strong className={css({ fontSize: "1.5rem" })}>
        Couldn&apos;t load the standings
      </strong>
      <p className={css({ color: "thinGray" })}>
        The race data service didn&apos;t respond as expected. It&apos;s usually
        back within a few minutes.
      </p>
      <button
        type="button"
        onClick={onRetry}
        className={css({
          backgroundColor: "lightGray",
          color: "white",
          fontWeight: "bold",
          padding: "0.5rem 1.25rem",
          cursor: "pointer",
          _hover: { backgroundColor: "midGray" },
          _focusVisible: { outline: "2px solid white", outlineOffset: "2px" },
        })}
      >
        Try again
      </button>
    </div>
  );
}
