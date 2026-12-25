import { SubmitEvent, useEffect, useRef, useState } from "react";

import { css } from "../../../styled-system/css";
import {
  deleteAccount,
  requestSignInLink,
  setUsername,
  signOut,
  User,
  verifySignInLink,
} from "../../api/account";
import { useStore } from "../../store";
import { Dialog } from "../common/Dialog";
import { MastheadButton } from "./MastheadButton";

const stack = css({
  display: "flex",
  flexDirection: "column",
  alignItems: "flex-start",
  gap: "0.75rem",
});
const hint = css({ color: "thinGray", fontSize: "0.9rem" });
const link = css({ textDecoration: "underline" });
const input = css({
  display: "block",
  width: "min(20rem, 100%)",
  marginTop: "0.3rem",
  padding: "0.5rem",
  backgroundColor: "black",
  border: "1px solid token(colors.lightGray)",
  color: "white",
});
const button = css({
  padding: "0.5rem 1rem",
  backgroundColor: "midGray",
  border: "1px solid token(colors.lightGray)",
  _hover: { backgroundColor: "lightGray" },
  _disabled: { opacity: 0.6 },
});

/** Runs one request at a time and keeps its error message. */
function useAction() {
  const [error, setError] = useState<string>();
  const [isPending, setIsPending] = useState(false);

  const run = async (
    action: () => Promise<string | undefined>,
    onSuccess: () => void | Promise<void>,
  ) => {
    setIsPending(true);
    const message = await action();
    setError(message);
    if (message === undefined) await onSuccess();
    setIsPending(false);
  };

  return {
    run,
    isPending,
    errorMessage: error && <p role="alert">{error}</p>,
  };
}

function SignInForm() {
  const [email, setEmail] = useState("");
  const [sentTo, setSentTo] = useState<string>();
  const { run, isPending, errorMessage } = useAction();

  if (sentTo) {
    return (
      <p role="status">
        Check {sentTo} for a sign-in link. It works once and expires in 15
        minutes.
      </p>
    );
  }

  const submit = (event: SubmitEvent) => {
    event.preventDefault();
    run(
      () => requestSignInLink(email),
      () => setSentTo(email),
    );
  };

  return (
    <form onSubmit={submit} className={stack}>
      <p>
        We&apos;ll email you a link that signs you in. There is no password, and
        your first sign-in creates your account.
      </p>
      <label className={css({ width: "100%" })}>
        Email
        <input
          className={input}
          type="email"
          autoComplete="email"
          required
          value={email}
          onChange={(event) => setEmail(event.target.value)}
        />
      </label>
      {errorMessage}
      <button type="submit" className={button} disabled={isPending}>
        Email me a link
      </button>
      <p className={hint}>
        See{" "}
        <a className={link} href="/privacy.html">
          what we store
        </a>
        .
      </p>
    </form>
  );
}

/** A click is needed so that email scanners opening the link don't use it up. */
function ConfirmSignIn({
  token,
  onDone,
}: {
  token: string;
  onDone: () => void;
}) {
  const fetchUser = useStore((s) => s.fetchUser);
  const { run, isPending, errorMessage } = useAction();

  const confirm = () =>
    run(
      () => verifySignInLink(token),
      async () => {
        await fetchUser();
        onDone();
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
      <button type="button" className={link} onClick={onDone}>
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
              Permanently delete my account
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

  useEffect(() => {
    fetchUser();
  }, [fetchUser]);

  useEffect(() => {
    if (!token) return;
    // Keep the token out of the browser history.
    window.history.replaceState(null, "", window.location.pathname);
    if (!dialog.current?.open) dialog.current?.showModal();
  }, [token]);

  return (
    <>
      <MastheadButton onClick={() => dialog.current?.showModal()}>
        {user ? (user.username ?? "Account") : "Sign in"}
      </MastheadButton>

      <Dialog ref={dialog} title={user && !token ? "Your account" : "Sign in"}>
        {token ? (
          <ConfirmSignIn token={token} onDone={() => setToken(undefined)} />
        ) : user ? (
          <AccountSettings key={user.email} user={user} />
        ) : (
          <SignInForm />
        )}
      </Dialog>
    </>
  );
}
