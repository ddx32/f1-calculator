import { css } from "../../../styled-system/css";

export const stack = css({
  display: "flex",
  flexDirection: "column",
  alignItems: "flex-start",
  gap: "0.75rem",
});
export const hint = css({ color: "thinGray", fontSize: "0.9rem" });
export const link = css({ textDecoration: "underline" });
export const input = css({
  display: "block",
  width: "min(20rem, 100%)",
  marginTop: "0.3rem",
  padding: "0.5rem",
  backgroundColor: "black",
  border: "1px solid token(colors.lightGray)",
  color: "white",
});
export const button = css({
  padding: "0.5rem 1rem",
  backgroundColor: "midGray",
  border: "1px solid token(colors.lightGray)",
  _hover: { backgroundColor: "lightGray" },
  _disabled: { opacity: 0.6 },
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
