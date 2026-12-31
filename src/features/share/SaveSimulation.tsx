import { useQuery } from "@tanstack/react-query";
import { lazy, useRef, useState } from "react";

import { css, cx } from "../../../styled-system/css";
import { userQuery } from "../../api/queries";
import { Dialog } from "../../components/ui/Dialog";
import { primaryButton, stack } from "../../components/ui/formStyles";
import { LazyContent } from "../../components/ui/LazyContent";
import { SignInForm } from "../account/SignInForm";
import type { SaveFormProps } from "./SaveForm";

const SaveForm = lazy(() =>
  import("./SaveForm").then((module) => ({ default: module.SaveForm })),
);

const narrow = css({ maxWidth: "36rem", margin: "0 auto" });

export function SaveSimulation(props: SaveFormProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  const { data: user } = useQuery(userQuery);
  // Each opening starts afresh, so a changed simulation can be saved again.
  const [isOpen, setIsOpen] = useState(false);

  const open = () => {
    setIsOpen(true);
    dialog.current?.showModal();
  };

  return (
    <>
      <button
        type="button"
        onClick={open}
        className={cx(primaryButton, css({ marginTop: "0.5rem" }))}
      >
        Save &amp; share
      </button>

      <Dialog
        ref={dialog}
        title="Save & share"
        isFullScreen
        onClose={() => setIsOpen(false)}
      >
        {user ? (
          isOpen && (
            <LazyContent>
              <SaveForm {...props} />
            </LazyContent>
          )
        ) : (
          <div className={cx(stack(), narrow)}>
            <p>
              Sign in to save this simulation and get a link to share. It will
              be waiting when you open the emailed link in this browser.
            </p>
            <SignInForm />
          </div>
        )}
      </Dialog>
    </>
  );
}
