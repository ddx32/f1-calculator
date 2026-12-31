import { useState } from "react";

import { css, cx } from "../../../styled-system/css";
import { button } from "./formStyles";
import { Icon } from "./Icon";

type Props = {
  url: string;
  /** For screen readers, when several are on screen. */
  label?: string;
  className?: string;
};

export function CopyButton({ url, label, className = button }: Props) {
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
      className={cx(
        className,
        css({ display: "flex", alignItems: "center", gap: "0.4em" }),
      )}
      style={{ flexShrink: 0 }}
      aria-label={copied ? undefined : label}
      onClick={copy}
    >
      <Icon name={copied ? "check" : "link"} />
      <span aria-live="polite">{copied ? "Copied" : "Copy link"}</span>
    </button>
  );
}
