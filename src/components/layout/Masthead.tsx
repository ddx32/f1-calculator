import { css } from "../../../styled-system/css";
import { Account } from "./Account";
import { SeasonStrip } from "./SeasonStrip";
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
          maxWidth: "70rem",
          margin: "0 auto",
          padding: { base: "1rem 1rem 1.25rem", md: "1.5rem 1rem" },
        })}
      >
        <div
          className={css({
            display: "flex",
            alignItems: "flex-start",
            justifyContent: "space-between",
            gap: "1rem",
          })}
        >
          <div className={css({ minWidth: 0 })}>
            <h1
              className={css({
                fontSize: { base: "1.4rem", md: "2.1rem" },
                fontWeight: "bold",
                lineHeight: 1,
                letterSpacing: "-0.01em",
              })}
            >
              F1 Championship Calculator
            </h1>
            <p
              className={css({
                color: "thinGray",
                fontSize: { base: "0.9rem", md: "1rem" },
                marginTop: "0.4rem",
              })}
            >
              Play out the rest of the season and see who can still win the
              title.
            </p>
          </div>
          <div
            className={css({
              display: "flex",
              flexWrap: "wrap",
              justifyContent: "flex-end",
              gap: "0.5rem",
            })}
          >
            <WhatsNew />
            <Account />
          </div>
        </div>
        <SeasonStrip />
      </div>
    </header>
  );
}
