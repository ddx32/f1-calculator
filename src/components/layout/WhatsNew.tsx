import { Fragment, useState } from "react";

import { css } from "../../../styled-system/css";
import changelog from "../../changelog.md?raw";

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

/** Turns [text](url) into links. Only web addresses, so never javascript: ones. */
const withLinks = (text: string) =>
  text.split(/(\[[^\]]+\]\(https?:[^)]+\))/).map((part) => {
    const link = /^\[(.+)\]\((https?:.+)\)$/.exec(part);
    return link ? (
      <a key={part} href={link[2]}>
        {link[1]}
      </a>
    ) : (
      part
    );
  });

// Only the Markdown that the changelog uses: "### " headings, each with a
// "- " list, and links. Other markup shows up as plain text.
const releases = changelog
  .split(/^### /m)
  .slice(1)
  .map((release) => {
    const [heading, ...changes] = release.split(/^- /m);
    return (
      <Fragment key={heading}>
        <h3>{heading}</h3>
        <ul>
          {changes.map((change) => (
            <li key={change}>{withLinks(change)}</li>
          ))}
        </ul>
      </Fragment>
    );
  });

/** The start of the changelog, which expands to all of it. */
export function WhatsNew() {
  const [expanded, setExpanded] = useState(false);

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
        <div
          id="changelog"
          className={content}
          data-expanded={expanded}
          // Tabbing to a link in the hidden part shows it.
          onFocus={() => setExpanded(true)}
        >
          {releases}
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
      </div>
    </section>
  );
}
