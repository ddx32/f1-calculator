import { SubmitEvent, useState } from "react";

import { css } from "../../../styled-system/css";
import { requestSignInLink } from "../../api/account";
import { button, hint, input, link, stack } from "./formStyles";
import { useAction } from "./useAction";

type Props = {
  /** Called when the email is on its way. */
  onSent?: () => void;
};

export function SignInForm({ onSent }: Props) {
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
      () => {
        setSentTo(email);
        onSent?.();
      },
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
