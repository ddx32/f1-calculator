import { css } from "../../../styled-system/css";

/** The five start lights. They go out when there's nothing left to wait for. */
export function StartLights({ isOut = false }: { isOut?: boolean }) {
  return (
    <div
      aria-hidden="true"
      className={css({
        display: "flex",
        justifyContent: "center",
        gap: "0.5rem",
        width: "100%",
        padding: "0 1rem 1.25rem",
        // The beam the lights hang from.
        background:
          "linear-gradient(token(colors.lightGray), token(colors.lightGray)) 0 1.5rem / 100% 0.5rem no-repeat, black",
      })}
    >
      {[0, 1, 2, 3, 4].map((light) => (
        <span
          key={light}
          className={css({
            display: "grid",
            gap: "0.4rem",
            marginTop: "0.75rem",
            padding: "0.45rem",
            backgroundColor: "#1C1C1C",
            border: "1px solid token(colors.lightGray)",
            borderRadius: "0.4rem",
          })}
        >
          {[0, 1].map((lamp) => (
            <span
              key={lamp}
              data-out={isOut}
              className={css({
                width: { base: "1.75rem", md: "2.1rem" },
                aspectRatio: 1,
                borderRadius: "50%",
                backgroundColor: "#E5140A",
                boxShadow: "0 0 0.9rem #E5140A99",
                transition: "background-color 0.15s, box-shadow 0.15s",
                "&[data-out=true]": {
                  backgroundColor: "#3A1412",
                  boxShadow: "none",
                },
              })}
            />
          ))}
        </span>
      ))}
    </div>
  );
}
