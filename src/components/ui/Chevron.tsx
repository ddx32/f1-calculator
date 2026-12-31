import { css } from "../../../styled-system/css";
import chevronSrc from "../../svg/chevron.svg";

export const Chevron = ({ expanded }: { expanded: boolean }) => (
  <img
    src={chevronSrc}
    alt=""
    className={css({
      flexShrink: 0,
      width: "0.9rem",
      transition: "transform 0.2s ease",
      _motionReduce: { transition: "none" },
    })}
    style={{ transform: expanded ? "rotate(90deg)" : undefined }}
  />
);
