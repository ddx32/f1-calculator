import { useEffect, useState } from "react";
import Markdown from "react-markdown";

import { css } from "../../styled-system/css";
import { useStore } from "../store";
import { button } from "./common/formStyles";

const content = css({
  padding: "1rem 1rem 0",
  "&[data-expanded=false]": {
    maxHeight: "11rem",
    overflow: "hidden",
    maskImage: "linear-gradient(black 35%, transparent)",
  },
  "& h3": {
    fontSize: "1.05rem",
    fontWeight: "bold",
    color: "gold",
    marginTop: "1.25rem",
    _first: { marginTop: 0 },
  },
  "& ul": { listStyleType: "square", marginLeft: "1.25rem" },
  "& li": { margin: "0.4rem 0", maxWidth: "75ch" },
  "& a": { textDecoration: "underline" },
});

/** The start of the changelog, which expands to all of it. */
export function WhatsNew() {
  const changelog = useStore((s) => s.changelog);
  const fetchChangelog = useStore((s) => s.fetchChangelog);
  const [expanded, setExpanded] = useState(false);

  useEffect(() => {
    fetchChangelog();
  }, [fetchChangelog]);

  return (
    <section
      aria-labelledby="whats-new-title"
      className={css({
        maxWidth: "70rem",
        margin: "2rem auto 0",
        padding: "0 1rem",
      })}
    >
      <h2
        id="whats-new-title"
        className={css({ fontSize: "1.25rem", marginBottom: "0.5rem" })}
      >
        What&apos;s new
      </h2>
      <div className={css({ backgroundColor: "darkGray" })}>
        {changelog ? (
          <>
            <div
              id="changelog"
              className={content}
              data-expanded={expanded}
              // Tabbing to a link in the hidden part shows it.
              onFocus={() => setExpanded(true)}
            >
              <Markdown>{changelog}</Markdown>
            </div>
            <button
              type="button"
              aria-expanded={expanded}
              aria-controls="changelog"
              onClick={() => setExpanded(!expanded)}
              className={css({
                width: "100%",
                padding: "0.75rem 1rem",
                backgroundColor: "transparent",
                border: "none",
                color: "thinGray",
                textAlign: "left",
                _hover: { color: "white" },
              })}
            >
              {expanded ? "Show less" : "Show all changes"}
            </button>
          </>
        ) : changelog === null ? (
          <div role="alert" className={css({ padding: "1rem" })}>
            <p className={css({ marginBottom: "0.75rem" })}>
              The list of changes didn&apos;t load.
            </p>
            <button type="button" className={button} onClick={fetchChangelog}>
              Try again
            </button>
          </div>
        ) : (
          <p className={css({ padding: "1rem", color: "thinGray" })}>
            Loading changes…
          </p>
        )}
      </div>
    </section>
  );
}
