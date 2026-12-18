import { useRef } from "react";
import Markdown from "react-markdown";

import { css } from "../../../styled-system/css";
import { useStore } from "../../store";

export function WhatsNew() {
  const dialog = useRef<HTMLDialogElement>(null);
  const changelog = useStore((s) => s.changelog);
  const fetchChangelog = useStore((s) => s.fetchChangelog);

  const open = () => {
    fetchChangelog();
    dialog.current?.showModal();
  };

  return (
    <>
      <button
        type="button"
        onClick={open}
        className={css({
          flexShrink: 0,
          padding: "0.4rem 0.8rem",
          backgroundColor: "transparent",
          border: "1px solid token(colors.lightGray)",
          color: "thinGray",
          fontSize: "0.9rem",
          _hover: { color: "white", borderColor: "thinGray" },
        })}
      >
        What&apos;s new
      </button>

      <dialog
        ref={dialog}
        aria-labelledby="whats-new-title"
        className={css({
          width: "min(40rem, calc(100% - 2rem))",
          maxHeight: "min(40rem, calc(100% - 2rem))",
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
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            padding: "1rem",
            backgroundColor: "darkGray",
            borderBottom: "1px solid token(colors.lightGray)",
          })}
        >
          <h2
            id="whats-new-title"
            className={css({ fontSize: "1.25rem", fontWeight: "bold" })}
          >
            What&apos;s new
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

        <div
          className={css({
            padding: "1rem",
            "& h3": {
              fontSize: "1.05rem",
              fontWeight: "bold",
              color: "gold",
              marginTop: "1rem",
              _first: { marginTop: 0 },
            },
            "& ul": { listStyleType: "square", marginLeft: "1.25rem" },
            "& li": { margin: "0.4rem 0" },
            "& a": { textDecoration: "underline" },
          })}
        >
          {changelog ? (
            <Markdown>{changelog}</Markdown>
          ) : (
            <p className={css({ color: "thinGray" })}>
              {changelog === null
                ? "The list of changes didn't load. Close this and open it again to retry."
                : "Loading changes…"}
            </p>
          )}
        </div>
      </dialog>
    </>
  );
}
