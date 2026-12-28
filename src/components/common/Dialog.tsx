import { ReactNode, RefObject, useId } from "react";

import { css } from "../../../styled-system/css";

type Props = {
  /** Open it with ref.current.showModal(). */
  ref: RefObject<HTMLDialogElement | null>;
  title: string;
  isFullScreen?: boolean;
  onClose?: () => void;
  children: ReactNode;
};

export function Dialog({
  ref,
  title,
  isFullScreen = false,
  onClose,
  children,
}: Props) {
  const titleId = useId();

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      aria-labelledby={titleId}
      className={css({
        width: isFullScreen ? "100%" : "min(40rem, calc(100% - 2rem))",
        maxWidth: "none",
        height: isFullScreen ? "100dvh" : "fit-content",
        maxHeight: isFullScreen ? "none" : "min(40rem, calc(100% - 2rem))",
        overscrollBehavior: "contain",
        margin: "auto",
        padding: 0,
        border: "none",
        backgroundColor: "darkGray",
        color: "white",
        _backdrop: { backgroundColor: "rgba(0, 0, 0, 0.7)" },
      })}
    >
      <div
        className={css({
          position: "sticky",
          top: 0,
          zIndex: 1,
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          padding: "1rem",
          backgroundColor: "darkGray",
          borderBottom: "1px solid token(colors.lightGray)",
        })}
      >
        <h2
          id={titleId}
          className={css({ fontSize: "1.25rem", fontWeight: "bold" })}
        >
          {title}
        </h2>
        <form method="dialog">
          <button
            type="submit"
            className={css({
              padding: "0.3rem 0.7rem",
              backgroundColor: "midGray",
              border: "none",
              _hover: { backgroundColor: "lightGray" },
            })}
          >
            Close
          </button>
        </form>
      </div>
      <div className={css({ padding: "1rem" })}>{children}</div>
    </dialog>
  );
}
