import { css } from "../../../styled-system/css";
import { CopyButton } from "../../components/ui/CopyButton";
import { input } from "../../components/ui/formStyles";

export function ShareLink({ id }: { id: string }) {
  const url = `${window.location.origin}/s/${id}`;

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
        className={input({ layout: "inline" })}
        aria-label="Public link"
        readOnly
        value={url}
        onFocus={(event) => event.target.select()}
      />
      <CopyButton url={url} />
    </div>
  );
}
