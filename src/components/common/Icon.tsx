import { css } from "../../../styled-system/css";

/** Outline icons on a 24×24 grid. */
const PATHS = {
  link: "M10 14a5 5 0 0 0 7.500.500l3-3a5 5 0 0 0-7-7l-1.700 1.700M14 10a5 5 0 0 0-7.500-.500l-3 3a5 5 0 0 0 7 7l1.700-1.700",
  check: "M4 12.500l5.500 5.500L20 6.500",
  trash:
    "M4 6.500h16M9 6.500V4h6v2.500M6 6.500l1 14h10l1-14M10 11v5.500M14 11v5.500",
};

export function Icon({ name }: { name: keyof typeof PATHS }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={css({ flexShrink: 0, width: "1.1em", height: "1.1em" })}
    >
      <path d={PATHS[name]} />
    </svg>
  );
}
