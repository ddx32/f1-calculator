import { css } from "../../../styled-system/css";

const KEY = 20;
const STEP = 23;
/** The right-hand column, as on a calculator. */
const SYMBOLS = ["M5 10h10M10 5v10", "M5 10h10", "M5 7h10M5 13h10"];

/** A calculator's keypad that is also a chequered flag. */
export function Mark() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 89 66"
      className={css({ flexShrink: 0, height: "100%" })}
    >
      {SYMBOLS.flatMap((symbol, row) =>
        [0, 1, 2, 3].map((column) => {
          const isWhite = (row + column) % 2 === 0;
          const isEquals = row === 2 && column === 3;
          return (
            <g
              key={`${row}-${column}`}
              transform={`translate(${column * STEP} ${row * STEP})`}
            >
              <rect
                width={KEY}
                height={KEY}
                rx="2"
                fill={isEquals ? "#E1A500" : isWhite ? "#FFFFFF" : "#3D3D3D"}
              />
              {column === 3 && (
                <path
                  d={symbol}
                  stroke={isWhite || isEquals ? "#000000" : "#FFFFFF"}
                  strokeWidth="2.5"
                />
              )}
            </g>
          );
        }),
      )}
    </svg>
  );
}

export function Logo() {
  return (
    <h1
      className={css({
        display: "flex",
        alignItems: "center",
        gap: "0.28em",
        // Everything below scales with it.
        fontSize: { base: "min(2.4rem, 9.4vw)", md: "3.2rem" },
        height: "1.12em",
        fontWeight: "bold",
        lineHeight: 1,
        whiteSpace: "nowrap",
        transform: "skewX(-12deg)",
        transformOrigin: "bottom left",
      })}
    >
      <Mark />
      <span>
        {/* Sized to make both lines equally wide. */}
        <span
          className={css({
            display: "block",
            fontSize: "0.452em",
            lineHeight: 0.8,
            marginBottom: "0.26em",
          })}
        >
          F1 Championship
        </span>{" "}
        <span
          className={css({
            display: "block",
            fontSize: "0.72em",
            lineHeight: 0.8,
          })}
        >
          Calculator
        </span>
      </span>
    </h1>
  );
}
