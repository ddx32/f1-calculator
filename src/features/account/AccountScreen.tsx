import { useMutation, useQueryClient } from "@tanstack/react-query";
import { SubmitEvent, useState } from "react";

import { css } from "../../../styled-system/css";
import { userQuery } from "../../api/queries";
import { Mark } from "../../components/layout/Logo";
import { button } from "../../components/ui/formStyles";
import { deleteAccount, setUsername, signOut, User } from "./accountApi";
import { SavedList } from "./SavedList";

const licenceButton = css({
  padding: "0.5rem 0.9rem",
  border: "1px solid black",
  fontWeight: "bold",
  "&[type=submit]": { backgroundColor: "black", color: "white" },
  _hover: { backgroundColor: "gold", color: "black" },
  _disabled: { opacity: 0.35, pointerEvents: "none" },
});

/** Runs a request that changes the user, one at a time. */
function useUserUpdate() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (request: () => Promise<unknown>) => request(),
    onSuccess: () => queryClient.invalidateQueries(userQuery),
  });
}

/** The profile, as the licence a racing driver carries. */
function Licence({ user }: { user: User }) {
  const [username, setUsernameInput] = useState(user.username ?? "");
  const update = useUserUpdate();

  const save = (event: SubmitEvent) => {
    event.preventDefault();
    update.mutate(() => setUsername(username || null));
  };

  return (
    <section
      aria-label="Profile"
      className={css({
        overflow: "hidden",
        borderRadius: "0.9rem",
        backgroundColor: "#F2F2F0",
        color: "black",
        "& :focus-visible": { outlineColor: "black" },
      })}
    >
      <div
        className={css({
          display: "flex",
          alignItems: "center",
          gap: "0.75rem",
          height: "3.25rem",
          padding: "0.6rem 1rem",
          backgroundColor: "black",
          borderBottom: "4px solid token(colors.gold)",
          color: "white",
          fontWeight: "bold",
        })}
      >
        <Mark />
        Fan licence
      </div>
      <div className={css({ padding: "1rem" })}>
        <div className={css({ display: "flex", gap: "1rem" })}>
          <svg
            aria-hidden="true"
            viewBox="0 0 64 72"
            className={css({ flexShrink: 0, width: "4.5rem" })}
          >
            <rect width="64" height="72" rx="4" fill="#D5D5D1" />
            <path d="M8 72c1-10 10-14 24-14s23 4 24 14z" fill="#292929" />
            <path
              d="M12 38c0-15 8-24 21-24 12 0 20 8 20 20v3H34c-3 0-5 2-5 5v5c0 3 2 5 5 5h19v3c0 3-2 5-5 5H21c-6 0-9-9-9-22z"
              fill="#E1A500"
            />
            <path d="M31 14h6v23h-6z" fill="#FFFFFF" />
            <path
              d="M34 37h19v15H34c-3 0-5-2-5-5v-5c0-3 2-5 5-5z"
              fill="#000000"
            />
          </svg>
          <div className={css({ minWidth: 0, alignSelf: "center" })}>
            <p
              className={css({
                fontSize: "1.5rem",
                fontWeight: "bold",
                lineHeight: 1.1,
                overflowWrap: "anywhere",
              })}
            >
              {user.username ?? "No username yet"}
            </p>
            <p
              className={css({
                marginTop: "0.3rem",
                color: "inkGray",
                fontSize: "0.9rem",
                overflowWrap: "anywhere",
              })}
            >
              Signed in as {user.email}
            </p>
          </div>
        </div>
        <form onSubmit={save} className={css({ marginTop: "1.25rem" })}>
          <label className={css({ fontWeight: "bold" })}>
            Username (optional)
            <input
              className={css({
                display: "block",
                width: "100%",
                marginTop: "0.2rem",
                padding: "0.5rem",
                backgroundColor: "white",
                border: "1px solid #77777D",
                fontWeight: "normal",
              })}
              autoComplete="username"
              pattern="[A-Za-z0-9_]{3,20}"
              title="3 to 20 letters, digits or underscores"
              value={username}
              onChange={(event) => setUsernameInput(event.target.value)}
            />
          </label>
          <p
            className={css({
              margin: "0.4rem 0 0.9rem",
              color: "inkGray",
              fontSize: "0.85rem",
            })}
          >
            3 to 20 letters, digits or underscores. Usernames are public; your
            email never is.
          </p>
          {update.error && <p role="alert">{update.error.message}</p>}
          <div
            className={css({
              display: "flex",
              flexWrap: "wrap",
              justifyContent: "space-between",
              gap: "0.5rem",
            })}
          >
            <button
              type="submit"
              className={licenceButton}
              disabled={update.isPending || username === (user.username ?? "")}
            >
              Save username
            </button>
            <button
              type="button"
              className={licenceButton}
              disabled={update.isPending}
              onClick={() => update.mutate(signOut)}
            >
              Sign out
            </button>
          </div>
        </form>
      </div>
    </section>
  );
}

/** Fenced off by a kerb, as what's behind it can't be undone. */
function DeleteAccount() {
  const [isDeleting, setIsDeleting] = useState(false);
  const update = useUserUpdate();

  return (
    <section
      aria-labelledby="delete-account-title"
      className={css({
        padding: "1rem 1rem 1rem 1.75rem",
        backgroundColor: "#1C1C1C",
        backgroundImage:
          "repeating-linear-gradient(#D8291B 0 1.25rem, #FFFFFF 1.25rem 2.5rem)",
        backgroundRepeat: "no-repeat",
        backgroundSize: "0.6rem 100%",
      })}
    >
      <h3 id="delete-account-title" className={css({ fontWeight: "bold" })}>
        Delete your account
      </h3>
      <p
        className={css({
          margin: "0.25rem 0 0.75rem",
          color: "thinGray",
          fontSize: "0.9rem",
        })}
      >
        Deletes your account and saved simulations straight away. Their links
        stop working, and this can&apos;t be undone.
      </p>
      {update.error && <p role="alert">{update.error.message}</p>}
      <div
        className={css({ display: "flex", flexWrap: "wrap", gap: "0.5rem" })}
      >
        {isDeleting ? (
          <>
            <button
              type="button"
              className={button({ danger: true })}
              disabled={update.isPending}
              onClick={() => update.mutate(deleteAccount)}
            >
              Permanently delete my account and saves
            </button>
            <button
              type="button"
              className={button()}
              onClick={() => setIsDeleting(false)}
            >
              Keep it
            </button>
          </>
        ) : (
          <button
            type="button"
            className={button()}
            onClick={() => setIsDeleting(true)}
          >
            Delete account
          </button>
        )}
      </div>
    </section>
  );
}

export function AccountScreen({ user }: { user: User }) {
  return (
    <div
      className={css({
        display: "grid",
        gridTemplateColumns: {
          base: "minmax(0, 1fr)",
          md: "20rem minmax(0, 1fr)",
        },
        gridTemplateRows: { md: "auto 1fr" },
        gap: { base: "2rem", md: "1.5rem 2.5rem" },
        alignItems: "start",
        maxWidth: "70rem",
        margin: "0 auto",
        // The saves sit beside the other two, which stack.
        md: { "& > :nth-child(2)": { gridColumn: 2, gridRow: "1 / 3" } },
      })}
    >
      <Licence user={user} />
      <SavedList email={user.email} />
      <DeleteAccount />
    </div>
  );
}
