import { css, cva } from "../../../styled-system/css";

// cx() doesn't settle conflicts between classes, so whatever changes one of
// these styles is a variant of it.

export const stack = cva({
  base: {
    display: "flex",
    flexDirection: "column",
    alignItems: "flex-start",
    gap: "0.75rem",
  },
  variants: { stretch: { true: { alignItems: "stretch", width: "100%" } } },
});
export const hint = css({ color: "thinGray", fontSize: "0.9rem" });
export const link = css({ textDecoration: "underline" });
export const input = cva({
  base: {
    display: "block",
    width: "min(20rem, 100%)",
    marginTop: "0.3rem",
    padding: "0.5rem",
    backgroundColor: "black",
    border: "1px solid token(colors.lightGray)",
    color: "white",
  },
  variants: {
    layout: {
      fullWidth: { width: "100%" },
      /** Shares a row with a button. */
      inline: { flex: 1, minWidth: 0, marginTop: 0 },
    },
  },
});
export const button = cva({
  base: {
    padding: "0.5rem 1rem",
    backgroundColor: "midGray",
    border: "1px solid token(colors.lightGray)",
    _hover: { backgroundColor: "lightGray" },
    _disabled: { opacity: 0.6 },
  },
  variants: {
    danger: {
      true: {
        backgroundColor: "danger",
        _hover: { backgroundColor: "danger" },
      },
    },
  },
});
export const primaryButton = css({
  width: "100%",
  padding: "0.75rem",
  backgroundColor: "gold",
  color: "black",
  border: "none",
  fontWeight: "bold",
  _hover: { opacity: 0.9 },
  _disabled: { opacity: 0.6 },
});
