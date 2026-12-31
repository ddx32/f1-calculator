import { useQueryClient } from "@tanstack/react-query";

import { css } from "../../../styled-system/css";
import { seasonQuery } from "../../api/queries";
import { button, hint } from "../../components/ui/formStyles";
import { useStore } from "../../store";

/** Says that the page shows this browser's copy, not the latest data. */
export function RestoredNotice() {
  const restoredFrom = useStore((s) => s.restoredFrom);
  const reset = useStore((s) => s.reset);
  const queryClient = useQueryClient();
  if (restoredFrom === undefined) return null;

  const date = new Date(restoredFrom).toLocaleString("en-GB", {
    day: "numeric",
    month: "long",
    hour: "2-digit",
    minute: "2-digit",
  });

  const loadLatest = () => {
    reset();
    queryClient.resetQueries(seasonQuery);
  };

  return (
    <section
      aria-label="Restored simulation"
      className={css({
        // Lines up with the content below.
        width: "calc(100% - 2rem)",
        maxWidth: "68rem",
        margin: "1.5rem auto 0",
        display: "flex",
        flexWrap: "wrap",
        alignItems: "center",
        justifyContent: "space-between",
        gap: "0.75rem 1.5rem",
        padding: "0.75rem 1rem",
        backgroundColor: "darkGray",
        borderLeft: "4px solid token(colors.gold)",
      })}
    >
      <div>
        <p className={css({ fontWeight: "bold" })}>
          Your simulation from {date} is back
        </p>
        <p className={hint}>
          It was kept in this browser, with the standings from when you started
          it. Reset to clear it and load the latest ones.
        </p>
      </div>
      <button type="button" className={button()} onClick={loadLatest}>
        Reset
      </button>
    </section>
  );
}
