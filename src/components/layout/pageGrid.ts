import { css } from "../../../styled-system/css";

/** The columns of the main page and of a shared simulation. */
export const pageGrid = css({
  display: "grid",
  gap: "1.5rem",
  gridTemplateColumns: "repeat(auto-fit, minmax(20rem, 1fr))",
  alignItems: "start",
  maxWidth: "70rem",
  margin: "0 auto",
  padding: "1.5rem 1rem 0",
});
