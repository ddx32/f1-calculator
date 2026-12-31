import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";

import { css, cx } from "../../../styled-system/css";
import { savesQuery } from "../../api/queries";
import { formatUnixDate } from "../../common/formatDate";
import { Mark } from "../../components/layout/Logo";
import { CopyButton } from "../../components/ui/CopyButton";
import { hint } from "../../components/ui/formStyles";
import { Icon } from "../../components/ui/Icon";
import { MAX_SAVES_PER_USER } from "../../constants/saves";
import { deleteSave, SaveSummary } from "../share/savesApi";

/** Half of the bar along the bottom of a card. */
const action = css({
  flex: "1 0 auto",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  gap: "0.4em",
  height: "2.75rem",
  padding: "0 0.4rem",
  backgroundColor: "transparent",
  color: "thinGray",
  fontSize: "0.9rem",
  fontWeight: "bold",
  transition: "background-color 0.15s, color 0.15s",
  _hover: { backgroundColor: "lightGray", color: "white" },
  _focusVisible: { outlineOffset: "-2px" },
  _disabled: { opacity: 0.6 },
  "&[data-danger=ask]:hover, &[data-danger=confirm]": {
    backgroundColor: "danger",
    color: "white",
  },
});

/** Beside the picture on phones, below it on larger screens. */
function SaveCard({ save }: { save: SaveSummary }) {
  const queryClient = useQueryClient();
  const [hasImage, setHasImage] = useState(true);
  const [isDeleting, setIsDeleting] = useState(false);
  const remove = useMutation({
    mutationFn: () => deleteSave(save.id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["saves"] }),
  });
  const path = `/s/${save.id}`;

  return (
    <li
      className={css({
        position: "relative",
        // Keeps its buttons under the dialog's sticky header.
        isolation: "isolate",
        display: "flex",
        flexDirection: { base: "row", md: "column" },
        backgroundColor: "midGray",
        outline: "2px solid transparent",
        transition: "outline-color 0.15s",
        "&:has(a:hover)": { outlineColor: "gold" },
      })}
    >
      <div
        className={css({
          flexShrink: 0,
          display: "grid",
          placeItems: "center",
          width: { base: "7.5rem", md: "100%" },
          aspectRatio: 1,
          alignSelf: "flex-start",
          backgroundColor: "black",
        })}
      >
        {hasImage ? (
          <img
            src={`${path}/image.png`}
            alt=""
            loading="lazy"
            onError={() => setHasImage(false)}
            className={css({
              width: "100%",
              height: "100%",
              objectFit: "cover",
            })}
          />
        ) : (
          // Saved without an image.
          <div className={css({ height: "35%", opacity: 0.5 })}>
            <Mark />
          </div>
        )}
      </div>
      <div
        className={css({
          flex: 1,
          minWidth: 0,
          display: "flex",
          flexDirection: "column",
        })}
      >
        <a
          href={path}
          className={css({
            fontWeight: "bold",
            padding: "0.75rem 0.75rem 0.25rem",
            lineHeight: 1.25,
            overflowWrap: "anywhere",
            // Makes the whole card clickable, under its buttons.
            _after: { content: '""', position: "absolute", inset: 0 },
          })}
        >
          {save.title}
        </a>
        <p className={cx(hint, css({ padding: "0 0.75rem 0.75rem" }))}>
          {formatUnixDate(save.createdAt)}
        </p>
        {remove.error && (
          <div className={css({ padding: "0 0.75rem 0.75rem" })}>
            <p role="alert">{remove.error.message}</p>
          </div>
        )}
        <div
          className={css({
            position: "relative",
            zIndex: 1,
            display: "flex",
            marginTop: "auto",
            borderTop: "1px solid token(colors.lightGray)",
            "& > * + *": { borderLeft: "1px solid token(colors.lightGray)" },
          })}
        >
          {isDeleting ? (
            <button
              type="button"
              className={action}
              onClick={() => setIsDeleting(false)}
            >
              Keep
            </button>
          ) : (
            <CopyButton
              className={action}
              url={window.location.origin + path}
              label={`Copy link to ${save.title}`}
            />
          )}
          <button
            type="button"
            className={action}
            data-danger={isDeleting ? "confirm" : "ask"}
            disabled={remove.isPending}
            aria-label={
              isDeleting
                ? `Permanently delete ${save.title}`
                : `Delete ${save.title}`
            }
            onClick={() => (isDeleting ? remove.mutate() : setIsDeleting(true))}
          >
            {isDeleting ? (
              "Delete forever"
            ) : (
              <>
                <Icon name="trash" />
                Delete
              </>
            )}
          </button>
        </div>
      </div>
    </li>
  );
}

export function SavedList({ email }: { email: string }) {
  const { data, isError } = useQuery(savesQuery(email));
  // After a failed refetch, the list from before could show deleted saves.
  const saves = isError ? undefined : data;

  return (
    <section aria-labelledby="saves-title">
      <div
        className={css({
          display: "flex",
          alignItems: "baseline",
          justifyContent: "space-between",
          marginBottom: "0.75rem",
        })}
      >
        <h3
          id="saves-title"
          className={css({ fontSize: "1.25rem", fontWeight: "bold" })}
        >
          Saved simulations
        </h3>
        {saves && (
          <span className={hint}>
            {saves.length} of {MAX_SAVES_PER_USER}
          </span>
        )}
      </div>
      {saves?.length ? (
        <ul
          className={css({
            display: "grid",
            gridTemplateColumns: {
              base: "minmax(0, 1fr)",
              md: "repeat(auto-fill, minmax(11rem, 1fr))",
              lg: "repeat(auto-fill, minmax(13rem, 1fr))",
            },
            gap: { base: "0.75rem", md: "1rem" },
          })}
        >
          {saves.map((save) => (
            <SaveCard key={save.id} save={save} />
          ))}
        </ul>
      ) : (
        <p
          className={css({
            padding: "2.5rem 1rem",
            border: "1px dashed token(colors.lightGray)",
            color: "thinGray",
            textAlign: "center",
          })}
        >
          {isError
            ? "Your saves didn't load. Close this and open it again to retry."
            : saves
              ? "Nothing saved yet. Simulate a race, then choose Save & share."
              : "Loading…"}
        </p>
      )}
    </section>
  );
}
