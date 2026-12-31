import { useState } from "react";

import { button } from "./formStyles";

type Props = {
  url: string;
  /** For screen readers, when several are on screen. */
  label?: string;
};

export function CopyButton({ url, label }: Props) {
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
    } catch {
      // Not allowed: the link can still be copied by hand.
    }
  };

  return (
    <button
      type="button"
      className={button}
      style={{ flexShrink: 0 }}
      aria-label={copied ? undefined : label}
      onClick={copy}
    >
      <span aria-live="polite">{copied ? "Copied" : "Copy link"}</span>
    </button>
  );
}
