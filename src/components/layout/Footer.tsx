import { css } from "../../../styled-system/css";

const currentYear = new Date().getFullYear();

const link = css({
  color: "thinGray",
  textDecoration: "underline",
  textUnderlineOffset: "0.2em",
  _hover: { color: "white" },
});

export function Footer() {
  return (
    <footer
      className={css({
        display: "flex",
        flexWrap: "wrap",
        gap: "0.5rem 1.5rem",
        maxWidth: "70rem",
        margin: "2rem auto 0",
        padding: "1.5rem 1rem 2rem",
        borderTop: "1px solid token(colors.midGray)",
        color: "thinGray",
        fontSize: "0.9rem",
      })}
    >
      <span>
        &copy; {currentYear}{" "}
        <a className={link} href="https://filipruzicka.com">
          Filip Růžička
        </a>
      </span>
      <a
        className={link}
        href="https://github.com/ddx32/f1-calculator"
        target="_blank"
        rel="noreferrer"
      >
        Source code on GitHub
      </a>
      <span>
        Data from the{" "}
        <a
          className={link}
          href="https://github.com/jolpica/jolpica-f1"
          target="_blank"
          rel="noreferrer"
        >
          jolpica-f1 API
        </a>
      </span>
      <a className={link} href="/privacy.html">
        Privacy
      </a>
    </footer>
  );
}
