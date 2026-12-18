import astonMartinSrc from "../svg/teams/am.svg";
import ferrariSrc from "../svg/teams/ferrari.svg";
import mclarenSrc from "../svg/teams/mclaren.svg";
import mercedesSrc from "../svg/teams/mercedes.svg";
import redbullSrc from "../svg/teams/redbull.svg";
import { Constructor } from "../types/entities";

export interface ConstructorMeta {
  constructorId: string;
  primaryColor: string;
  foreground?: string;
  background?: string;
  icon?: string;
}

const CONSTRUCTOR_DATA: ConstructorMeta[] = [
  {
    constructorId: "mercedes",
    primaryColor: "#00827D",
    foreground: "#FFFFFF",
    background: "#000000",
    icon: mercedesSrc,
  },
  {
    constructorId: "red_bull",
    primaryColor: "#3671C6",
    background: "#0A1248",
    foreground: "#FFFFFF",
    icon: redbullSrc,
  },
  {
    constructorId: "mclaren",
    primaryColor: "#FF9800",
    background: "#FF9800",
    foreground: "#FFFFFF",
    icon: mclarenSrc,
  },
  {
    constructorId: "ferrari",
    primaryColor: "#D8291B",
    foreground: "#FFFFFF",
    background: "#B9000D",
    icon: ferrariSrc,
  },
  {
    constructorId: "alphatauri",
    primaryColor: "#1f2e49",
  },
  {
    constructorId: "alpine",
    primaryColor: "#0093CC",
  },
  {
    constructorId: "aston_martin",
    primaryColor: "#00584F",
    background: "#00665E",
    foreground: "#FFFFFF",
    icon: astonMartinSrc,
  },
  {
    constructorId: "williams",
    primaryColor: "#00A0DE",
  },
  {
    constructorId: "alfa",
    primaryColor: "#720700",
  },
  {
    constructorId: "haas",
    primaryColor: "#e3e3e3",
  },
  {
    constructorId: "rb",
    primaryColor: "#6692FF",
  },
  {
    constructorId: "audi",
    primaryColor: "#F50537",
  },
  {
    constructorId: "cadillac",
    primaryColor: "#8D9196",
  },
];

export default CONSTRUCTOR_DATA;

export function getConstructorMeta(constructor: Constructor) {
  return CONSTRUCTOR_DATA.find(
    (meta) => meta.constructorId === constructor.constructorId,
  );
}

/** A team's stripe colour, or a neutral grey for teams without one. */
export function getTeamColor(constructor: Constructor | undefined) {
  return (
    (constructor && getConstructorMeta(constructor)?.primaryColor) ?? "#4E4E4E"
  );
}
