import { SubmitEvent, useState } from "react";

import { css } from "../../../styled-system/css";
import { requestSignInLink } from "../../api/account";
import { hint, input, link, primaryButton, stack } from "./formStyles";
import { StartLights } from "./StartLights";
import { useAction } from "./useAction";

const heading = css({
  fontSize: "1.4rem",
  fontWeight: "bold",
  lineHeight: 1.2,
});

export function SignInForm() {
  const [email, setEmail] = useState("");
  const [sentTo, setSentTo] = useState<string>();
  const { run, isPending, errorMessage } = useAction();

  const submit = (event: SubmitEvent) => {
    event.preventDefault();
    run(
      () => requestSignInLink(email),
      () => {
        setSentTo(email);
      },
    );
  };

  return (
    <div className={stack}>
      <StartLights isOut={sentTo !== undefined} />
      {sentTo ? (
        <div role="status" className={stack}>
          <h3 className={heading}>Your link is on its way</h3>
          <p className={css({ overflowWrap: "anywhere" })}>
            Check {sentTo} for a sign-in link. It works once and expires in 15
            minutes.
          </p>
          <button
            type="button"
            className={link}
            onClick={() => setSentTo(undefined)}
          >
            Use a different email
          </button>
        </div>
      ) : (
        <form
          onSubmit={submit}
          className={stack}
          style={{ alignItems: "stretch", width: "100%" }}
        >
          <h3 className={heading}>Save and share your predictions</h3>
          <p>
            We&apos;ll email you a link that signs you in. There is no password,
            and your first sign-in creates your account.
          </p>
          <label>
            Email
            <input
              className={input}
              style={{ width: "100%" }}
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(event) => setEmail(event.target.value)}
            />
          </label>
          {errorMessage}
          <button type="submit" className={primaryButton} disabled={isPending}>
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
      )}
    </div>
  );
}
