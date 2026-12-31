import { css } from "../../../styled-system/css";
import { Account } from "./Account";
import { Logo } from "./Logo";
import { SeasonStrip } from "./SeasonStrip";
import { WhatsNew } from "./WhatsNew";

export function Masthead() {
  return (
    <header className={css({ backgroundColor: "black" })}>
      <div
        className={css({
          position: "relative",
          maxWidth: "70rem",
          margin: "0 auto",
          padding: "0.9rem 1rem",
        })}
      >
        <Logo />
        <p
          className={css({
            color: "thinGray",
            fontSize: { base: "0.85rem", md: "0.95rem" },
            marginTop: "0.5rem",
          })}
        >
          Play out the season and see who can still win.
        </p>
        <div
          className={css({
            position: "absolute",
            top: 0,
            right: { base: "0.9rem", md: "1.25rem" },
            display: "flex",
            gap: "0.25rem",
          })}
        >
          <WhatsNew />
          <Account />
        </div>
        <SeasonStrip />
      </div>
    </header>
  );
}
