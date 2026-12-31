import { css, cx } from "../../../styled-system/css";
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
        className={cx(input, css({ flex: 1, minWidth: 0 }))}
        style={{ marginTop: 0 }}
        aria-label="Public link"
        readOnly
        value={url}
        onFocus={(event) => event.target.select()}
      />
      <CopyButton url={url} />
    </div>
  );
}
