import { css } from "../../../styled-system/css";
import trophyPotentialSrc from "../../svg/trophy-potential.svg";
import trophySecuredSrc from "../../svg/trophy-secured.svg";

const steps = [
  {
    title: "Add the next race",
    body: "Every remaining Grand Prix and Sprint, in calendar order. Each one starts in championship order.",
  },
  {
    title: "Set the finishing order",
    body: "Drag drivers into place. Points follow the official scoring for Grands Prix and Sprints.",
  },
  {
    title: "Read the title fight",
    body: (
      <>
        Standings, gaps and arrows update as you go. An outlined trophy{" "}
        <img
          src={trophyPotentialSrc}
          alt=""
          className={css({
            display: "inline",
            width: "0.9rem",
            verticalAlign: "-0.1em",
          })}
        />{" "}
        means a driver or team can still win; a gold one{" "}
        <img
          src={trophySecuredSrc}
          alt=""
          className={css({
            display: "inline",
            width: "0.9rem",
            verticalAlign: "-0.1em",
          })}
        />{" "}
        means the title is decided.
      </>
    ),
  },
];

export function HowItWorks() {
  return (
    <section
      aria-labelledby="how-it-works-title"
      className={css({
        maxWidth: "70rem",
        margin: "2rem auto 0",
        padding: "0 1rem",
      })}
    >
      <div
        className={css({
          position: "relative",
          padding: { base: "13.5rem 1rem 1.25rem", md: "2rem 1.5rem" },
          backgroundColor: "darkGray",
          overflow: "hidden",
          // The photo gets its own box (above on mobile, the right side on
          // desktop) and covers it at any size; the copy sits above it.
          _before: {
            content: '""',
            position: "absolute",
            inset: { base: "0 0 auto 0", md: "0 0 0 auto" },
            width: { base: "100%", md: "65%" },
            height: { base: "15rem", md: "auto" },
            backgroundImage: {
              base: "linear-gradient(180deg, rgba(41,41,41,0) 60%, #292929), url(/race.jpg)",
              md: "linear-gradient(90deg, #292929, rgba(41,41,41,0.6) 15%, rgba(41,41,41,0) 35%), url(/race.jpg)",
            },
            backgroundRepeat: "no-repeat",
            backgroundSize: "100% 100%, cover",
            // The cars sit at 30–73% across and 47–85% down the photo.
            backgroundPosition: "0 0, 52% 72%",
          },
          "& > *": { position: "relative" },
        })}
      >
        <h2
          id="how-it-works-title"
          className={css({
            fontSize: "1.5rem",
            fontWeight: "bold",
            lineHeight: 1.15,
            maxWidth: "22ch",
          })}
        >
          Work out what it takes to win the championship
        </h2>
        <p
          className={css({
            color: "thinGray",
            maxWidth: "38rem",
            marginTop: "0.5rem",
          })}
        >
          What&apos;s the minimum a driver needs to stay in contention? Which
          results clinch the constructors&apos; title? Try them out.
        </p>

        <ol
          className={css({
            display: "grid",
            gridTemplateColumns: {
              base: "1fr",
              md: "repeat(3, minmax(0, 1fr))",
            },
            gap: { base: "1rem", md: "1.5rem" },
            marginTop: "1.5rem",
            maxWidth: { md: "32rem" },
          })}
        >
          {steps.map((step, index) => (
            <li
              key={step.title}
              className={css({
                borderTop: "2px solid token(colors.lightGray)",
                paddingTop: "0.75rem",
              })}
            >
              <span
                className={css({
                  display: "block",
                  color: "gold",
                  fontSize: "1.75rem",
                  fontWeight: "bold",
                  lineHeight: 1,
                })}
              >
                {index + 1}
              </span>
              <h3 className={css({ fontWeight: "bold", marginTop: "0.4rem" })}>
                {step.title}
              </h3>
              <p
                className={css({
                  color: "thinGray",
                  fontSize: "0.9rem",
                  marginTop: "0.2rem",
                })}
              >
                {step.body}
              </p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
