import { css } from "../../../styled-system/css";
import trophyPotentialSrc from "../../svg/trophy-potential.svg";
import trophySecuredSrc from "../../svg/trophy-secured.svg";
import { TitleChance } from "../../types/entities";

export function TitleTrophy({ titleChance }: { titleChance?: TitleChance }) {
  if (titleChance === TitleChance.SECURED) {
    return (
      <img
        src={trophySecuredSrc}
        alt="Champion"
        title="Championship title already secured"
        className={css({ width: "1rem", display: "block" })}
      />
    );
  }
  if (titleChance === TitleChance.POTENTIAL) {
    return (
      <img
        src={trophyPotentialSrc}
        alt="In contention"
        title="Mathematically in the title fight"
        className={css({ width: "1rem", display: "block", opacity: 0.8 })}
      />
    );
  }
  return null;
}
