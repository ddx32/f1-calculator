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
          padding: { base: "4.25rem 1rem 1.25rem", md: "1.75rem 1rem 1.5rem" },
        })}
      >
        <Logo />
        <p className={css({ color: "thinGray", marginTop: "0.9rem" })}>
          Play out the rest of the season and see who can still win the title.
        </p>
        <div
          className={css({
            position: "absolute",
            top: 0,
            right: "1.25rem",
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
