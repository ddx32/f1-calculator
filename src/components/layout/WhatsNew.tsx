import { useRef } from "react";
import Markdown from "react-markdown";

import { css } from "../../../styled-system/css";
import { useStore } from "../../store";
import { Dialog } from "../common/Dialog";
import { MastheadButton } from "./MastheadButton";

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
      <MastheadButton
        onClick={open}
        // A megaphone.
        icon="M3 10v4h4l9 5V5l-9 5zM7 14l1.500 6h3L10 15.700M19.500 9.500a4 4 0 0 1 0 5"
      >
        What&apos;s new
      </MastheadButton>

      <Dialog ref={dialog} title="What's new">
        <div
          className={css({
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
      </Dialog>
    </>
  );
}
