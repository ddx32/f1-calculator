import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { lazy, useEffect, useRef, useState } from "react";

import { userQuery } from "../../api/queries";
import { MastheadButton } from "../../components/layout/MastheadButton";
import { Dialog } from "../../components/ui/Dialog";
import { link, primaryButton, stack } from "../../components/ui/formStyles";
import { LazyContent } from "../../components/ui/LazyContent";
import { useStore } from "../../store";
import { verifySignInLink } from "./accountApi";
import { SignInForm } from "./SignInForm";

const AccountScreen = lazy(() =>
  import("./AccountScreen").then((module) => ({
    default: module.AccountScreen,
  })),
);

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
  const queryClient = useQueryClient();
  const confirm = useMutation({
    mutationFn: () => verifySignInLink(token),
    onSuccess: async () => {
      await queryClient.invalidateQueries(userQuery);
      onSignedIn();
    },
  });

  return (
    <div className={stack()}>
      <p>You opened a sign-in link. Continue to sign in on this device.</p>
      {confirm.error && <p role="alert">{confirm.error.message}</p>}
      <button
        type="button"
        className={primaryButton}
        disabled={confirm.isPending}
        onClick={() => confirm.mutate()}
      >
        Continue
      </button>
      <button type="button" className={link} onClick={onCancel}>
        Request a new link
      </button>
    </div>
  );
}

export function Account() {
  const dialog = useRef<HTMLDialogElement>(null);
  const { data: user } = useQuery(userQuery);
  const [token, setToken] = useState(
    () => /^#signin=([0-9a-f]{64})$/.exec(window.location.hash)?.[1],
  );

  const [usedLink, setUsedLink] = useState(false);
  const hasSimulation = useStore((s) => s.simulatedRaces.length > 0);
  // Each opening mounts the account afresh, which loads the latest saves. A
  // sign-in link opens it straight away.
  const [isOpen, setIsOpen] = useState(token !== undefined);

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
    setIsOpen(true);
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

      <Dialog
        ref={dialog}
        title={user && !token ? "Your account" : "Sign in"}
        isFullScreen={Boolean(user && !token)}
        onClose={() => setIsOpen(false)}
      >
        {token ? (
          <ConfirmSignIn
            token={token}
            onSignedIn={() => {
              setToken(undefined);
              setUsedLink(true);
            }}
            onCancel={() => setToken(undefined)}
          />
        ) : user ? (
          isOpen && (
            <LazyContent>
              <AccountScreen key={user.email} user={user} />
            </LazyContent>
          )
        ) : (
          <SignInForm />
        )}
      </Dialog>
    </>
  );
}
