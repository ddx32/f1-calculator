import { css } from "../../../styled-system/css";

type Props = { onClick: () => void; children: string };

export function MastheadButton({ onClick, children }: Props) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={css({
        flexShrink: 0,
        padding: "0.4rem 0.8rem",
        backgroundColor: "transparent",
        border: "1px solid token(colors.lightGray)",
        color: "thinGray",
        fontSize: "0.9rem",
        _hover: { color: "white", borderColor: "thinGray" },
      })}
    >
      {children}
    </button>
  );
}
