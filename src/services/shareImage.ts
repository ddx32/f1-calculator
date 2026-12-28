import { getTeamColor } from "../constants/constructorsData";
import {
  ConstructorStanding,
  DriverStanding,
  RaceEvent,
  RaceType,
  TitleChance,
  UpcomingRaceResult,
} from "../types/entities";
import { getStandingsWithTitleChance } from "./getTitleChance";
import { getStandingsAfterRounds } from "./standings";

export const SHARE_FORMATS = {
  landscape: { label: "Landscape", width: 1200, height: 630 },
  square: { label: "Square", width: 1080, height: 1080 },
  story: { label: "Story", width: 1080, height: 1920 },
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
  },
): ShareImageData {
  const { eventSchedule, upcomingRaceResultList } = simulation;
  const lastEvent = upcomingRaceResultList.at(-1)!.RaceEvent;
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
        getTeamColor(standing.Constructors.at(-1)),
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
const GRAY = "#B4B4B4";
const GOLD = "#E1A500";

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
    color?: string;
    bold?: boolean;
    align?: CanvasTextAlign;
  },
) {
  const { maxWidth, color = WHITE, bold = false, align = "left" } = options;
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

/** A heading with standings rows under it. Text sizes follow the row height. */
function drawTable(
  ctx: CanvasRenderingContext2D,
  heading: string,
  rows: Row[],
  box: { x: number; y: number; width: number; rowHeight: number },
) {
  const { x, y, width, rowHeight } = box;
  const size = Math.round(rowHeight * 0.48);
  drawText(ctx, heading, x, y, {
    size: Math.round(size * 0.9),
    maxWidth: width,
    color: GRAY,
  });

  rows.forEach((row, index) => {
    const top = y + size * 0.9 + index * (rowHeight + 4);
    const middle = top + rowHeight / 2;
    ctx.fillStyle = row.isChampion ? "#4A3C16" : "#313131";
    ctx.fillRect(x, top, width, rowHeight);
    ctx.fillStyle = row.color;
    ctx.fillRect(x + rowHeight, top, 8, rowHeight);

    const color = row.isChampion ? GOLD : WHITE;
    drawText(ctx, String(index + 1), x + rowHeight / 2, middle, {
      size,
      maxWidth: rowHeight,
      color,
      bold: true,
      align: "center",
    });
    let right = x + width - rowHeight * 0.35;
    right -= drawText(ctx, String(row.points), right, middle, {
      size,
      maxWidth: width / 4,
      color,
      bold: true,
      align: "right",
    });
    right -= rowHeight * 0.35;
    if (row.isChampion) {
      right -= drawText(ctx, "CHAMPION", right, middle, {
        size: Math.round(size * 0.6),
        maxWidth: width / 4,
        color,
        bold: true,
        align: "right",
      });
      right -= rowHeight * 0.35;
    }
    const left = x + rowHeight + 8 + rowHeight * 0.35;
    const maxWidth = right - left;
    ctx.font = getFont(size, true);
    const fits = ctx.measureText(row.name).width <= maxWidth;
    drawText(ctx, fits ? row.name : row.shortName, left, middle, {
      size,
      maxWidth,
      bold: true,
    });
  });
}

/** One big line if it fits, or two smaller ones around the same middle. */
function drawTitle(
  ctx: CanvasRenderingContext2D,
  title: string,
  x: number,
  y: number,
  maxWidth: number,
) {
  ctx.font = getFont(52, true);
  if (ctx.measureText(title).width <= maxWidth) {
    drawText(ctx, title, x, y, { size: 68, maxWidth, bold: true });
    return;
  }
  const size = 48;
  ctx.font = getFont(size, true);
  const words = title.split(" ");
  let count = words.length - 1;
  while (
    count > 1 &&
    ctx.measureText(words.slice(0, count).join(" ")).width > maxWidth
  ) {
    count--;
  }
  [words.slice(0, count), words.slice(count)].forEach((line, index) =>
    drawText(ctx, line.join(" "), x, y - 34 + index * 56, {
      size,
      maxWidth,
      bold: true,
    }),
  );
}

export async function drawShareImage(
  format: ShareFormat,
  data: ShareImageData,
): Promise<HTMLCanvasElement> {
  const { width, height } = SHARE_FORMATS[format];
  const { title, detail, drivers, constructors } = data;
  const isLandscape = format === "landscape";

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

  ctx.fillStyle = "#171717";
  ctx.fillRect(0, 0, width, height);
  ctx.fillStyle = GOLD;
  ctx.fillRect(0, 0, width, isLandscape ? 10 : 16);

  const margin = isLandscape ? 48 : 64;
  const inner = width - 2 * margin;
  // A story is the square layout, centred where apps don't cover it.
  const top =
    format === "story" ? (height - SHARE_FORMATS.square.height) / 2 : 0;

  if (isLandscape) {
    drawText(ctx, title, margin, 72, { size: 52, maxWidth: inner, bold: true });
    drawText(ctx, detail, margin, 124, {
      size: 26,
      maxWidth: inner,
      color: GRAY,
    });
    const box = { y: 184, width: (inner - 32) / 2, rowHeight: 62 };
    drawTable(ctx, "Drivers", drivers.slice(0, 5), { ...box, x: margin });
    drawTable(ctx, "Constructors", constructors.slice(0, 5), {
      ...box,
      x: margin + box.width + 32,
    });
  } else {
    drawTitle(ctx, title, margin, top + 116, inner);
    drawText(ctx, detail, margin, top + 200, {
      size: 34,
      maxWidth: inner,
      color: GRAY,
    });
    const box = { x: margin, width: inner, rowHeight: 104 };
    drawTable(ctx, "Drivers", drivers.slice(0, 3), { ...box, y: top + 294 });
    drawTable(ctx, "Constructors", constructors.slice(0, 1), {
      ...box,
      y: top + 734,
    });
  }

  const footer = isLandscape ? height - 44 : top + 984;
  const size = isLandscape ? 26 : 36;
  drawText(ctx, "f1calculator.com", margin, footer, {
    size,
    maxWidth: inner / 2,
    color: GOLD,
    bold: true,
  });
  drawText(ctx, "A fan's prediction", width - margin, footer, {
    size,
    maxWidth: inner / 2,
    color: GRAY,
    align: "right",
  });
  return canvas;
}
