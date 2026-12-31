import { useState } from "react";

import { css, cx } from "../../../styled-system/css";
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
        alignItems: "stretch",
        gap: "0.5rem",
        width: "100%",
      })}
    >
      <input
        className={cx(input, css({ flex: 1, minWidth: 0 }))}
        style={{ marginTop: 0 }}
        aria-label="Public link"
        readOnly
        value={url}
        onFocus={(event) => event.target.select()}
      />
      <button
        type="button"
        className={cx(button, css({ flexShrink: 0 }))}
        onClick={copy}
      >
        <span aria-live="polite">{copied ? "Copied" : "Copy link"}</span>
      </button>
    </div>
  );
}
