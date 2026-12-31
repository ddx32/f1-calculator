import { SubmitEvent, useEffect, useRef, useState } from "react";

import { css } from "../../../styled-system/css";
import {
  deleteAccount,
  setUsername,
  signOut,
  User,
  verifySignInLink,
} from "../../api/account";
import { useStore } from "../../store";
import { Dialog } from "../common/Dialog";
import { button, hint, input, link, stack } from "../common/formStyles";
import { SignInForm } from "../common/SignInForm";
import { useAction } from "../common/useAction";
import { MastheadButton } from "./MastheadButton";
import { SavedList } from "./SavedList";

/** A click is needed so that email scanners opening the link don't use it up. */
function ConfirmSignIn({
  token,
  onSignedIn,
  onCancel,
}: {
  token: string;
  onSignedIn: () => void;
  onCancel: () => void;
}) {
  const fetchUser = useStore((s) => s.fetchUser);
  const { run, isPending, errorMessage } = useAction();

  const confirm = () =>
    run(
      () => verifySignInLink(token),
      async () => {
        await fetchUser();
        onSignedIn();
      },
    );

  return (
    <div className={stack}>
      <p>You opened a sign-in link. Continue to sign in on this device.</p>
      {errorMessage}
      <button
        type="button"
        className={button}
        disabled={isPending}
        onClick={confirm}
      >
        Continue
      </button>
      <button type="button" className={link} onClick={onCancel}>
        Request a new link
      </button>
    </div>
  );
}

function AccountSettings({ user }: { user: User }) {
  const fetchUser = useStore((s) => s.fetchUser);
  const [username, setUsernameInput] = useState(user.username ?? "");
  const [isDeleting, setIsDeleting] = useState(false);
  const { run, isPending, errorMessage } = useAction();

  const save = (event: SubmitEvent) => {
    event.preventDefault();
    run(() => setUsername(username || null), fetchUser);
  };

  return (
    <div className={stack}>
      <p>Signed in as {user.email}</p>
      <SavedList />
      <form onSubmit={save} className={stack}>
        <label className={css({ width: "100%" })}>
          Username (optional)
          <input
            className={input}
            autoComplete="username"
            pattern="[A-Za-z0-9_]{3,20}"
            title="3 to 20 letters, digits or underscores"
            value={username}
            onChange={(event) => setUsernameInput(event.target.value)}
          />
        </label>
        <p className={hint}>
          3 to 20 letters, digits or underscores. Usernames are public; your
          email never is.
        </p>
        <button
          type="submit"
          className={button}
          disabled={isPending || username === (user.username ?? "")}
        >
          Save username
        </button>
      </form>
      {errorMessage}
      <div
        className={css({ display: "flex", flexWrap: "wrap", gap: "0.75rem" })}
      >
        <button
          type="button"
          className={button}
          disabled={isPending}
          onClick={() => run(signOut, fetchUser)}
        >
          Sign out
        </button>
        {isDeleting ? (
          <>
            <button
              type="button"
              className={button}
              disabled={isPending}
              onClick={() => run(deleteAccount, fetchUser)}
            >
              Permanently delete my account and saves
            </button>
            <button
              type="button"
              className={button}
              onClick={() => setIsDeleting(false)}
            >
              Keep it
            </button>
          </>
        ) : (
          <button
            type="button"
            className={button}
            onClick={() => setIsDeleting(true)}
          >
            Delete account
          </button>
        )}
      </div>
    </div>
  );
}

export function Account() {
  const dialog = useRef<HTMLDialogElement>(null);
  const user = useStore((s) => s.user);
  const fetchUser = useStore((s) => s.fetchUser);
  const [token, setToken] = useState(
    () => /^#signin=([0-9a-f]{64})$/.exec(window.location.hash)?.[1],
  );

  const [usedLink, setUsedLink] = useState(false);
  const hasSimulation = useStore((s) => s.upcomingRaceResultList.length > 0);
  const fetchSaves = useStore((s) => s.fetchSaves);

  useEffect(() => {
    fetchUser();
  }, [fetchUser]);

  // Signing in to save a simulation ends in a new tab, which loads it from this
  // browser: show it.
  useEffect(() => {
    if (usedLink && hasSimulation) dialog.current?.close();
  }, [usedLink, hasSimulation]);

  useEffect(() => {
    if (!token) return;
    // Keep the token out of the browser history.
    window.history.replaceState(null, "", window.location.pathname);
    if (!dialog.current?.open) dialog.current?.showModal();
  }, [token]);

  const open = () => {
    if (user) fetchSaves();
    dialog.current?.showModal();
  };

  return (
    <>
      <MastheadButton
        onClick={open}
        // A racing helmet.
        icon="M3 19v-6a9 9 0 0 1 18-1h-8.500a2 2 0 0 0-2 2v1.500a2 2 0 0 0 2 2H21V19a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1zM21 12v5.500"
      >
        {user ? (user.username ?? "Account") : "Sign in"}
      </MastheadButton>

      <Dialog ref={dialog} title={user && !token ? "Your account" : "Sign in"}>
        {token ? (
          <ConfirmSignIn
            token={token}
            onSignedIn={() => {
              setToken(undefined);
              setUsedLink(true);
              fetchSaves();
            }}
            onCancel={() => setToken(undefined)}
          />
        ) : user ? (
          <AccountSettings key={user.email} user={user} />
        ) : (
          <SignInForm />
        )}
      </Dialog>
    </>
  );
}
