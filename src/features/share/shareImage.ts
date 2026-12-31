import { getTeamColor } from "../../constants/constructorsData";
import { getStandingsWithTitleChance } from "../../services/getTitleChance";
import { getStandingsAfterRounds } from "../../services/standings";
import {
  ConstructorStanding,
  DriverStanding,
  RaceEvent,
  RaceType,
  TitleChance,
  UpcomingRaceResult,
} from "../../types/entities";

export const SHARE_FORMATS = {
  story: { label: "Story", width: 1080, height: 1920 },
  square: { label: "Square", width: 1080, height: 1080 },
} as const;
export type ShareFormat = keyof typeof SHARE_FORMATS;

type Row = {
  name: string;
  /** Used where the full name doesn't fit. */
  shortName: string;
  color: string;
  points: number;
  isChampion: boolean;
};
export type ShareImageData = {
  title: string;
  detail: string;
  drivers: Row[];
  constructors: Row[];
};

export function getShareImageData(
  title: string,
  simulation: {
    eventSchedule: RaceEvent[];
    driverStandings: DriverStanding[];
    constructorStandings: ConstructorStanding[];
    upcomingRaceResultList: UpcomingRaceResult[];
    /** The last race run or simulated. */
    lastEvent: RaceEvent;
  },
): ShareImageData {
  const { eventSchedule, upcomingRaceResultList, lastEvent } = simulation;
  const project = <T extends DriverStanding | ConstructorStanding>(
    standings: T[],
  ) =>
    getStandingsWithTitleChance(
      getStandingsAfterRounds(standings, upcomingRaceResultList),
      eventSchedule,
      lastEvent,
    );
  const toRow = (
    name: string,
    shortName: string,
    color: string,
    { points, titleChance }: DriverStanding | ConstructorStanding,
  ) => ({
    name,
    shortName,
    color,
    points,
    isChampion: titleChance === TitleChance.SECURED,
  });

  return {
    title,
    detail: `Projected standings after the ${lastEvent.Race.season} ${lastEvent.Race.raceName}${
      lastEvent.eventType === RaceType.SPRINT_RACE ? " Sprint" : ""
    }`,
    drivers: project(simulation.driverStandings).map((standing) =>
      toRow(
        `${standing.Driver.givenName} ${standing.Driver.familyName}`,
        standing.Driver.familyName,
        getTeamColor(standing.Constructors[0]),
        standing,
      ),
    ),
    constructors: project(simulation.constructorStandings).map((standing) =>
      toRow(
        standing.Constructor.name,
        standing.Constructor.name,
        getTeamColor(standing.Constructor),
        standing,
      ),
    ),
  };
}

const WHITE = "#FFFFFF";
const BLACK = "#000000";
const GOLD = "#E1A500";

type Box = { x: number; y: number; width: number; height: number };

type Style = {
  label: string;
  text: string;
  muted: string;
  accent: string;
  /** The leader's team colour is there to tint it. */
  drawBackground: (
    ctx: CanvasRenderingContext2D,
    width: number,
    height: number,
    leaderColor: string,
  ) => void;
  /** Draws a row without its text, and returns the text colours. */
  drawRow: (
    ctx: CanvasRenderingContext2D,
    row: Row,
    box: Box,
  ) => { text: string; accent: string };
};

function fill(
  ctx: CanvasRenderingContext2D,
  color: string,
  x: number,
  y: number,
  width: number,
  height: number,
) {
  ctx.fillStyle = color;
  ctx.fillRect(x, y, width, height);
}

/** Black or white, whichever reads better on a #RRGGBB background. */
export function getReadableColor(background: string) {
  const [red, green, blue] = [1, 3, 5].map((start) => {
    const channel = parseInt(background.slice(start, start + 2), 16) / 255;
    return channel <= 0.04045
      ? channel / 12.92
      : ((channel + 0.055) / 1.055) ** 2.4;
  });
  const luminance = 0.2126 * red + 0.7152 * green + 0.0722 * blue;
  return luminance > 0.179 ? BLACK : WHITE;
}

const defineStyles = <T extends string>(styles: Record<T, Style>) => styles;

export const SHARE_STYLES = defineStyles({
  tower: {
    label: "Timing tower",
    text: WHITE,
    muted: "#B4B4B4",
    accent: GOLD,
    drawBackground(ctx, width, height) {
      fill(ctx, "#171717", 0, 0, width, height);
      fill(ctx, GOLD, 0, 0, width, 16);
    },
    drawRow(ctx, row, { x, y, width, height }) {
      fill(ctx, row.isChampion ? "#4A3C16" : "#313131", x, y, width, height);
      fill(ctx, row.color, x + height, y, 8, height);
      return { text: WHITE, accent: row.isChampion ? GOLD : WHITE };
    },
  },
  livery: {
    label: "Livery",
    text: WHITE,
    muted: "#C9CCD6",
    accent: WHITE,
    drawBackground(ctx, width, height, leaderColor) {
      fill(ctx, "#10131C", 0, 0, width, height);
      // Speed stripes in the leader's colour, in the top corner.
      ctx.fillStyle = leaderColor;
      [0, 90, 150].forEach((offset, index) => {
        const stripe = 60 - index * 20;
        ctx.beginPath();
        ctx.moveTo(width - 40 - offset, 0);
        ctx.lineTo(width - 40 - offset + stripe, 0);
        ctx.lineTo(width - 40 - offset + stripe - 14, 44);
        ctx.lineTo(width - 40 - offset - 14, 44);
        ctx.fill();
      });
    },
    drawRow(ctx, row, { x, y, width, height }) {
      const slant = height * 0.25;
      ctx.fillStyle = row.color;
      ctx.beginPath();
      ctx.moveTo(x + slant, y);
      ctx.lineTo(x + width, y);
      ctx.lineTo(x + width - slant, y + height);
      ctx.lineTo(x, y + height);
      ctx.fill();
      const color = getReadableColor(row.color);
      return { text: color, accent: color };
    },
  },
  spotlight: {
    label: "Spotlight",
    text: WHITE,
    muted: "#C4C8D2",
    accent: WHITE,
    drawBackground(ctx, width, height, leaderColor) {
      fill(ctx, "#07090F", 0, 0, width, height);
      // Steps, as browsers dither gradients, which makes the PNG too big to upload.
      const steps = 64;
      for (let step = 1; step <= steps; step++) {
        const strength = (70 * step) / steps;
        ctx.fillStyle = `color-mix(in srgb, ${leaderColor} ${strength}%, #07090F)`;
        ctx.beginPath();
        ctx.arc(
          width / 2,
          0,
          height * 0.8 * (1 - (step - 1) / steps),
          0,
          2 * Math.PI,
        );
        ctx.fill();
      }
    },
    drawRow(ctx, row, { x, y, width, height }) {
      ctx.fillStyle = row.isChampion ? WHITE : "#FFFFFF1F";
      ctx.beginPath();
      ctx.roundRect(x, y, width, height, height / 2);
      ctx.fill();
      ctx.fillStyle = row.color;
      ctx.beginPath();
      ctx.arc(x + height + 4, y + height / 2, height * 0.13, 0, 2 * Math.PI);
      ctx.fill();
      const color = row.isChampion ? BLACK : WHITE;
      return { text: color, accent: color };
    },
  },
  print: {
    label: "Print",
    text: "#141414",
    muted: "#5C574C",
    accent: "#B3261E",
    drawBackground(ctx, width, height) {
      fill(ctx, "#F3EFE6", 0, 0, width, height);
      fill(ctx, "#141414", MARGIN, 20, CONTENT_WIDTH, 8);
    },
    drawRow(ctx, row, { x, y, width, height }) {
      if (row.isChampion) fill(ctx, "#141414", x, y, width, height);
      else fill(ctx, "#CFC8B8", x, y + height, width, 2);
      fill(ctx, row.color, x + height, y + height * 0.2, 12, height * 0.6);
      const color = row.isChampion ? "#F3EFE6" : "#141414";
      return { text: color, accent: color };
    },
  },
  neon: {
    label: "Neon",
    text: WHITE,
    muted: "#B9A8D9",
    accent: "#FF4FD8",
    drawBackground(ctx, width, height) {
      fill(ctx, "#0D0518", 0, 0, width, height);
      fill(ctx, "#FF4FD8", 0, 0, width, 6);
      fill(ctx, "#29E7FF", 0, 12, width, 3);
    },
    drawRow(ctx, row, { x, y, width, height }) {
      const outline = (inset: number, lineWidth: number, color: string) => {
        ctx.beginPath();
        ctx.roundRect(
          x + inset,
          y + inset,
          width - 2 * inset,
          height - 2 * inset,
          14,
        );
        ctx.strokeStyle = color;
        ctx.lineWidth = lineWidth;
        ctx.stroke();
      };
      if (row.isChampion)
        fill(ctx, `${row.color}59`, x + 6, y + 6, width - 12, height - 12);
      outline(6, 12, `${row.color}59`);
      outline(6, 4, row.color);
      return { text: WHITE, accent: WHITE };
    },
  },
  blueprint: {
    label: "Blueprint",
    text: WHITE,
    muted: "#C3D6F5",
    accent: WHITE,
    drawBackground(ctx, width, height) {
      fill(ctx, "#143F8A", 0, 0, width, height);
      for (let x = 0; x < width; x += 36) fill(ctx, "#2450A0", x, 0, 1, height);
      for (let y = 0; y < height; y += 36) fill(ctx, "#2450A0", 0, y, width, 1);
    },
    drawRow(ctx, row, { x, y, width, height }) {
      fill(ctx, row.isChampion ? WHITE : "#143F8A", x, y, width, height);
      ctx.strokeStyle = "#C3D6F5";
      ctx.lineWidth = 2;
      ctx.strokeRect(x + 1, y + 1, width - 2, height - 2);
      fill(
        ctx,
        row.color,
        x + height,
        y + height * 0.25,
        height / 4,
        height / 2,
      );
      const color = row.isChampion ? "#143F8A" : WHITE;
      return { text: color, accent: color };
    },
  },
  chequered: {
    label: "Chequered flag",
    text: BLACK,
    muted: "#555555",
    accent: BLACK,
    drawBackground(ctx, width, height) {
      fill(ctx, "#E4E4E4", 0, 0, width, height);
      const size = 20;
      for (let column = 0; column < width / size; column++) {
        fill(ctx, WHITE, column * size, 0, size, 2 * size);
        fill(ctx, BLACK, column * size, (column % 2) * size, size, size);
      }
    },
    drawRow(ctx, row, { x, y, width, height }) {
      fill(ctx, row.isChampion ? BLACK : WHITE, x, y, width, height);
      fill(ctx, row.color, x, y, 12, height);
      const color = row.isChampion ? WHITE : BLACK;
      return { text: color, accent: color };
    },
  },
  kerb: {
    label: "Kerb",
    text: WHITE,
    muted: "#C9C9CC",
    accent: WHITE,
    drawBackground(ctx, width, height) {
      fill(ctx, "#3A3A3F", 0, 0, width, height);
      for (let block = 0; block * 60 < height; block++) {
        const color = block % 2 ? WHITE : "#D8291B";
        fill(ctx, color, 0, block * 60, 28, 60);
        fill(ctx, color, width - 28, block * 60, 28, 60);
      }
    },
    drawRow(ctx, row, { x, y, width, height }) {
      fill(ctx, row.isChampion ? "#B3170B" : "#232327", x, y, width, height);
      fill(ctx, row.color, x + height, y, 20, height);
      return { text: WHITE, accent: WHITE };
    },
  },
  retro: {
    label: "Retro",
    text: "#3B2314",
    muted: "#7A5638",
    accent: "#A83A12",
    drawBackground(ctx, width, height) {
      fill(ctx, "#F4DFB4", 0, 0, width, height);
      ["#A83A12", "#E07A1F", "#F0B030", "#2F7F79"].forEach((color, band) => {
        fill(ctx, color, 0, band * 10, width, 10);
        fill(ctx, color, 0, height - (band + 1) * 10, width, 10);
      });
    },
    drawRow(ctx, row, { x, y, width, height }) {
      ctx.fillStyle = row.isChampion ? "#A83A12" : "#FBF0D6";
      ctx.beginPath();
      ctx.roundRect(x, y, width, height, 16);
      ctx.fill();
      ctx.fillStyle = row.color;
      ctx.beginPath();
      ctx.arc(x + height + 4, y + height / 2, height * 0.16, 0, 2 * Math.PI);
      ctx.fill();
      const color = row.isChampion ? "#FFF6E0" : "#3B2314";
      return { text: color, accent: color };
    },
  },
});
export type ShareStyle = keyof typeof SHARE_STYLES;

const MARGIN = 64;
const CONTENT_WIDTH = 1080 - 2 * MARGIN;
const ROW_GAP = 4;

const getFont = (size: number, bold: boolean) =>
  `${bold ? 700 : 400} ${size}px "Chakra Petch", sans-serif`;

/** Draws text on one line, shrinking it and then cutting it to fit. */
function drawText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  options: {
    size: number;
    maxWidth: number;
    color: string;
    bold?: boolean;
    align?: CanvasTextAlign;
  },
) {
  const { maxWidth, color, bold = false, align = "left" } = options;
  const setSize = (size: number) => {
    ctx.font = getFont(size, bold);
  };
  let { size } = options;
  setSize(size);
  const smallest = size * 0.6;
  while (size > smallest && ctx.measureText(text).width > maxWidth) {
    setSize(--size);
  }
  let shown = text;
  if (ctx.measureText(shown).width > maxWidth) {
    const characters = Array.from(text);
    while (
      characters.length &&
      ctx.measureText(`${characters.join("")}…`).width > maxWidth
    ) {
      characters.pop();
    }
    shown = `${characters.join("").trimEnd()}…`;
  }
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.fillText(shown, x, y);
  return ctx.measureText(shown).width;
}

/** A heading, centred on y, with rows under it. Returns where the rows end. */
function drawTable(
  ctx: CanvasRenderingContext2D,
  style: Style,
  heading: string,
  rows: Row[],
  layout: { y: number; headingSize: number; rowHeight: number },
) {
  const { y, headingSize, rowHeight } = layout;
  const x = MARGIN;
  const width = CONTENT_WIDTH;
  const size = Math.round(rowHeight * 0.52);
  const padding = rowHeight * 0.4;
  drawText(ctx, heading, x, y, {
    size: headingSize,
    maxWidth: width,
    color: style.muted,
  });
  const firstRow = y + headingSize;

  rows.forEach((row, index) => {
    const top = firstRow + index * (rowHeight + ROW_GAP);
    const middle = top + rowHeight / 2;
    const { text, accent } = style.drawRow(ctx, row, {
      x,
      y: top,
      width,
      height: rowHeight,
    });

    drawText(ctx, String(index + 1), x + rowHeight / 2, middle, {
      size,
      maxWidth: rowHeight,
      color: accent,
      bold: true,
      align: "center",
    });
    let right = x + width - padding;
    right -= drawText(ctx, String(row.points), right, middle, {
      size,
      maxWidth: width / 4,
      color: accent,
      bold: true,
      align: "right",
    });
    right -= padding;
    if (row.isChampion) {
      right -= drawText(ctx, "CHAMPION", right, middle, {
        size: Math.round(size * 0.6),
        maxWidth: width / 4,
        color: accent,
        bold: true,
        align: "right",
      });
      right -= padding;
    }
    const left = x + rowHeight + 12 + padding;
    const maxWidth = right - left;
    ctx.font = getFont(size, true);
    const fits = ctx.measureText(row.name).width <= maxWidth;
    drawText(ctx, fits ? row.name : row.shortName, left, middle, {
      size,
      maxWidth,
      color: text,
      bold: true,
    });
  });
  return firstRow + rows.length * (rowHeight + ROW_GAP);
}

/** One big line if it fits, or two smaller ones around the same middle. */
function drawTitle(
  ctx: CanvasRenderingContext2D,
  title: string,
  y: number,
  color: string,
) {
  const options = { maxWidth: CONTENT_WIDTH, color, bold: true };
  ctx.font = getFont(52, true);
  if (ctx.measureText(title).width <= CONTENT_WIDTH) {
    drawText(ctx, title, MARGIN, y, { size: 68, ...options });
    return;
  }
  const size = 48;
  ctx.font = getFont(size, true);
  const words = title.split(" ");
  let count = words.length - 1;
  while (
    count > 1 &&
    ctx.measureText(words.slice(0, count).join(" ")).width > CONTENT_WIDTH
  ) {
    count--;
  }
  [words.slice(0, count), words.slice(count)].forEach((line, index) =>
    drawText(ctx, line.join(" "), MARGIN, y - 34 + index * 56, {
      size,
      ...options,
    }),
  );
}

export async function drawShareImage(
  format: ShareFormat,
  styleName: ShareStyle,
  data: ShareImageData,
): Promise<HTMLCanvasElement> {
  const { width, height } = SHARE_FORMATS[format];
  const style: Style = SHARE_STYLES[styleName];
  const { title, detail, drivers, constructors } = data;

  // Canvas doesn't wait for web fonts. Without them it uses a system font.
  const text = JSON.stringify(data);
  await Promise.allSettled(
    [400, 700].map((weight) =>
      document.fonts?.load(`${weight} 40px "Chakra Petch"`, text),
    ),
  );

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas is unavailable");
  ctx.textBaseline = "middle";
  style.drawBackground(ctx, width, height, drivers[0].color);

  // Apps cover roughly the top and bottom 250 pixels of a story.
  const top = format === "story" ? 180 : 0;
  drawTitle(ctx, title, top + 116, style.text);
  drawText(ctx, detail, MARGIN, top + 200, {
    size: 34,
    maxWidth: CONTENT_WIDTH,
    color: style.muted,
  });

  let footer: number;
  if (format === "story") {
    const topDrivers = drivers.slice(0, 5);
    const teams = constructors.slice(0, 12);
    footer = 1650;
    const headingSize = 34;
    const firstHeading = top + 278;
    const betweenTables = 40;
    const rowSpace =
      footer - 50 - firstHeading - 2 * headingSize - betweenTables;
    const rowHeight = Math.min(
      76,
      Math.floor(rowSpace / (topDrivers.length + teams.length)) - ROW_GAP,
    );
    const end = drawTable(ctx, style, "Drivers", topDrivers, {
      y: firstHeading,
      headingSize,
      rowHeight,
    });
    drawTable(ctx, style, "Constructors", teams, {
      y: end + betweenTables,
      headingSize,
      rowHeight,
    });
  } else {
    footer = 990;
    const layout = { headingSize: 44, rowHeight: 104 };
    drawTable(ctx, style, "Drivers", drivers.slice(0, 3), {
      ...layout,
      y: 294,
    });
    drawTable(ctx, style, "Constructors", constructors.slice(0, 1), {
      ...layout,
      y: 730,
    });
  }

  drawText(ctx, "f1calculator.com", MARGIN, footer, {
    size: 36,
    maxWidth: CONTENT_WIDTH / 2,
    color: style.accent,
    bold: true,
  });
  drawText(ctx, "A fan's prediction", width - MARGIN, footer, {
    size: 36,
    maxWidth: CONTENT_WIDTH / 2,
    color: style.muted,
    align: "right",
  });
  return canvas;
}
