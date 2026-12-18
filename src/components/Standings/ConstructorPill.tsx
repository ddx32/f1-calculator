import { css } from "../../../styled-system/css";
import { getConstructorMeta } from "../../constants/constructorsData";
import { ConstructorStanding } from "../../types/entities";

const pill = css({
  padding: "0.25rem 0.5rem",
  marginRight: "0.3rem",
  fontSize: "0.9rem",
  display: "flex",
  alignItems: "center",
  gap: "0.5rem",

  "& img": {
    width: "100%",
    height: "2rem",
    maxWidth: "2.5rem",
  },
});

type Props = {
  constructorStanding: ConstructorStanding;
};

export function ConstructorPill({ constructorStanding }: Props) {
  const constructorMeta = getConstructorMeta(constructorStanding.Constructor);
  if (!constructorMeta) {
    return null;
  }

  const { icon } = constructorMeta;

  return (
    <div
      className={pill}
      style={{
        backgroundColor: constructorMeta.background,
        color: constructorMeta.foreground,
      }}
    >
      <div className={css({ fontSize: "1.2rem" })}>
        {constructorStanding.position}
      </div>
      {icon ? (
        <img src={icon} alt={constructorStanding.Constructor.name} />
      ) : null}
    </div>
  );
}
