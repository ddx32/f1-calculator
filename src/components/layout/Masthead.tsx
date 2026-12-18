import { css } from "../../../styled-system/css";
import chequeredFlagSrc from "../../svg/chequered-flag.svg";
import { WhatsNew } from "./WhatsNew";

export function Masthead() {
  return (
    <header
      className={css({
        borderBottom: "1px solid token(colors.midGray)",
      })}
    >
      <div
        className={css({
          display: "flex",
          alignItems: "center",
          gap: "1rem",
          maxWidth: "70rem",
          margin: "0 auto",
          padding: "1rem",
        })}
      >
        <img
          src={chequeredFlagSrc}
          alt=""
          className={css({
            width: { base: "2rem", md: "2.75rem" },
            flexShrink: 0,
          })}
        />
        <div className={css({ flex: 1, minWidth: 0 })}>
          <h1
            className={css({
              fontSize: { base: "1.2rem", md: "1.6rem" },
              fontWeight: "bold",
              lineHeight: 1.1,
            })}
          >
            F1 Championship Calculator
          </h1>
          <p
            className={css({
              display: { base: "none", sm: "block" },
              color: "thinGray",
              fontSize: "0.95rem",
            })}
          >
            Play out the rest of the season and see who can still win the title.
          </p>
        </div>
        <WhatsNew />
      </div>
    </header>
  );
}
