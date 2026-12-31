import { css } from "../../../styled-system/css";

type Props = {
  onClick: () => void;
  /** Path of a 24×24 outline icon. */
  icon: string;
  children: string;
};

/** A slab hanging from the top edge, slanted like the title. */
export function MastheadButton({ onClick, icon, children }: Props) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={css({
        position: "relative",
        isolation: "isolate",
        display: "flex",
        alignItems: "center",
        gap: "0.5rem",
        height: "2.75rem",
        padding: { base: "0 0.8rem", md: "0 1rem" },
        backgroundColor: "transparent",
        border: "none",
        fontWeight: "bold",
        fontSize: "0.95rem",
        _before: {
          content: '""',
          position: "absolute",
          inset: 0,
          zIndex: -1,
          backgroundColor: "midGray",
          borderBottom: "3px solid token(colors.gold)",
          transform: "skewX(-12deg)",
          transition: "background-color 0.15s",
        },
        _hover: { color: "black", _before: { backgroundColor: "gold" } },
      })}
    >
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinejoin="round"
        strokeLinecap="round"
        className={css({ flexShrink: 0, width: "1.2rem", height: "1.2rem" })}
      >
        <path d={icon} />
      </svg>
      <span
        // Only a long username gets cut.
        className={css({
          maxWidth: { base: "4.25rem", md: "14rem" },
          overflow: "hidden",
          textOverflow: "ellipsis",
          whiteSpace: "nowrap",
        })}
      >
        {children}
      </span>
    </button>
  );
}
