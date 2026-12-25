import { useState } from "react";

import { css } from "../../../styled-system/css";
import { button, input } from "./formStyles";

export function ShareLink({ id }: { id: string }) {
  const [copied, setCopied] = useState(false);
  const url = `${window.location.origin}/s/${id}`;

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
    } catch {
      // Not allowed: the link can still be selected and copied by hand.
    }
  };

  return (
    <div
      className={css({
        display: "flex",
        flexWrap: "wrap",
        alignItems: "flex-end",
        gap: "0.5rem",
        width: "100%",
      })}
    >
      <input
        className={input}
        aria-label="Public link"
        readOnly
        value={url}
        onFocus={(event) => event.target.select()}
      />
      <button type="button" className={button} onClick={copy}>
        <span aria-live="polite">{copied ? "Copied" : "Copy link"}</span>
      </button>
    </div>
  );
}
