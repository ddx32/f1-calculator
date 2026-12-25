import { useState } from "react";

import { css } from "../../../styled-system/css";
import { deleteSave, SaveSummary } from "../../api/saves";
import { formatUnixDate } from "../../common/formatDate";
import { useStore } from "../../store";
import { button, hint, link } from "../common/formStyles";
import { useAction } from "../common/useAction";

function SavedRow({ save }: { save: SaveSummary }) {
  const fetchSaves = useStore((s) => s.fetchSaves);
  const [isDeleting, setIsDeleting] = useState(false);
  const { run, isPending, errorMessage } = useAction();

  return (
    <li
      className={css({
        display: "flex",
        flexWrap: "wrap",
        alignItems: "center",
        gap: "0.5rem",
        padding: "0.4rem 0",
        borderBottom: "1px solid token(colors.midGray)",
      })}
    >
      <span
        className={css({
          flex: "1 1 12rem",
          minWidth: 0,
          overflowWrap: "anywhere",
        })}
      >
        <a className={link} href={`/s/${save.id}`}>
          {save.title}
        </a>{" "}
        <span className={hint}>{formatUnixDate(save.createdAt)}</span>
      </span>
      {isDeleting && (
        <button
          type="button"
          className={button}
          onClick={() => setIsDeleting(false)}
        >
          Keep
        </button>
      )}
      <button
        type="button"
        className={button}
        disabled={isPending}
        aria-label={
          isDeleting
            ? `Permanently delete ${save.title}`
            : `Delete ${save.title}`
        }
        onClick={() =>
          isDeleting
            ? run(() => deleteSave(save.id), fetchSaves)
            : setIsDeleting(true)
        }
      >
        {isDeleting ? "Permanently delete" : "Delete"}
      </button>
      {errorMessage}
    </li>
  );
}

export function SavedList() {
  const saves = useStore((s) => s.saves);

  return (
    <section className={css({ width: "100%" })}>
      <h3 className={css({ fontWeight: "bold" })}>My saves</h3>
      {saves?.length ? (
        <ul>
          {saves.map((save) => (
            <SavedRow key={save.id} save={save} />
          ))}
        </ul>
      ) : (
        <p className={hint}>
          {saves === null
            ? "Your saves didn't load. Close this and open it again to retry."
            : saves
              ? "Nothing saved yet. Simulate a race, then choose Save & share."
              : "Loading…"}
        </p>
      )}
    </section>
  );
}
