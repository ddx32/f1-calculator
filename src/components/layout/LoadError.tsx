import { css } from "../../../styled-system/css";

export function LoadError({
  title = "Couldn't load the standings",
  message = "The race data service didn't respond as expected. It's usually back within a few minutes.",
  action = "Try again",
  onRetry,
}: {
  title?: string;
  message?: string;
  action?: string;
  onRetry: () => void;
}) {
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
      <strong className={css({ fontSize: "1.5rem" })}>{title}</strong>
      <p className={css({ color: "thinGray" })}>{message}</p>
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
        {action}
      </button>
    </div>
  );
}
