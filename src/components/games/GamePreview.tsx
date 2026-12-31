import type { ReactNode } from "react";

import type { GameKey } from "@/types/games";
import type { Category } from "@/types/activity";

/** A rounded square with an optional letter or number in the middle. */
function Piece({
  x,
  y,
  size,
  text,
  tone,
  className = "fill-art-paper",
}: {
  x: number;
  y: number;
  size: number;
  text?: string | number;
  tone?: Category;
  className?: string;
}) {
  return (
    <g data-tone={tone}>
      <rect
        x={x}
        y={y}
        width={size}
        height={size}
        rx={size / 5}
        className={tone ? "fill-tone" : className}
      />
      {text === undefined ? null : (
        <text
          x={x + size / 2}
          y={y + size / 2}
          dy="0.36em"
          textAnchor="middle"
          fontSize={size * 0.62}
          className="fill-tone-ink stroke-none font-extrabold"
        >
          {text}
        </text>
      )}
    </g>
  );
}

const THREE = [0, 1, 2];
const at = (index: number) => 9 + index * 27;

const ROW_TONES: readonly Category[] = ["explore", "help", "relax"];
/** Nearly solved: only the 8 has to slide. */
const TILES = [1, 2, 3, 4, 5, 6, 7, null, 8];

const SUDOKU = [
  [1, null, 3, 4],
  [null, 4, null, 2],
  [2, 1, null, 3],
  [4, null, 2, null],
];
const cell = (index: number) => 8 + index * 20 + (index > 1 ? 4 : 0);

/** A half-finished smile: "#" is filled and "x" marked empty. */
const PIXELS = ["x#x#x", "x#x#x", "xxxxx", "#   #", " ### "];

const LIT = new Set([0, 4, 5, 7]);

/** A face-down card shows the same sparkle as in the game. */
function FaceDown({ x, y }: { x: number; y: number }) {
  return (
    <>
      <Piece x={x} y={y} size={24} className="fill-primary" />
      <path
        d={`M${x + 12} ${y + 6}l1.700 4.300 4.300 1.700-4.300 1.700-1.700 4.300-1.700-4.300-4.300-1.700 4.300-1.700Z`}
        className="fill-on-accent stroke-none"
      />
    </>
  );
}

const PREVIEWS: Record<GameKey, ReactNode> = {
  memory: THREE.flatMap((row) =>
    THREE.map((column) => {
      const [x, y] = [at(column), at(row)];
      const faceUp = row * 3 + column === 2 || row * 3 + column === 6;
      return faceUp ? (
        <g key={`${row}${column}`}>
          <Piece x={x} y={y} size={24} tone="connect" />
          <circle cx={x + 12} cy={y + 12} r="6.500" className="fill-action" />
        </g>
      ) : (
        <FaceDown key={`${row}${column}`} x={x} y={y} />
      );
    }),
  ),
  // The first letter of "sun" is placed, so its tile below is empty.
  wordScramble: THREE.flatMap((slot) => [
    <Piece
      key={`answer${slot}`}
      x={at(slot)}
      y={20}
      size={24}
      text={slot === 0 ? "S" : undefined}
      tone={slot === 0 ? "learn" : undefined}
      className="fill-none [stroke-dasharray:3_3]"
    />,
    <Piece
      key={`letter${slot}`}
      x={at(slot)}
      y={52}
      size={24}
      text={["N", undefined, "U"][slot]}
      className={
        slot === 1 ? "fill-none [stroke-dasharray:3_3]" : "fill-art-paper"
      }
    />,
  ]),
  tileSlide: TILES.map((tile, index) =>
    tile === null ? null : (
      <Piece
        key={tile}
        x={at(index % 3)}
        y={at(Math.floor(index / 3))}
        size={24}
        text={tile}
        tone={ROW_TONES[Math.floor((tile - 1) / 3)]}
      />
    ),
  ),
  miniSudoku: SUDOKU.flatMap((numbers, row) =>
    numbers.map((number, column) => (
      <Piece
        key={`${row}${column}`}
        x={cell(column)}
        y={cell(row)}
        size={17}
        text={number ?? undefined}
        tone={row === 1 && column === 2 ? "learn" : undefined}
      />
    )),
  ),
  goodnightWindows: (
    <>
      <path d="M16 32h64v56H16Z" className="fill-art-paper" />
      <path d="M8 32 22 10h52l14 22Z" className="fill-primary" />
      {THREE.flatMap((row) =>
        THREE.map((column) => (
          <Piece
            key={`${row}${column}`}
            x={21.5 + column * 19}
            y={36 + row * 17}
            size={15}
            className={
              LIT.has(row * 3 + column) ? "fill-action" : "fill-primary"
            }
          />
        )),
      )}
    </>
  ),
  pixelPicture: PIXELS.flatMap((row, y) =>
    [...row].map((square, x) => {
      const [left, top] = [9 + x * 16, 9 + y * 16];
      return (
        <g key={`${y}${x}`}>
          <Piece
            x={left}
            y={top}
            size={14}
            className={square === "#" ? "fill-primary" : "fill-art-paper"}
          />
          {square === "x" ? (
            <path
              d={`M${left + 4} ${top + 4}l6 6m0-6l-6 6`}
              strokeLinecap="round"
            />
          ) : null}
        </g>
      );
    }),
  ),
};

/** A small picture of a game being played. Always decorative. */
export function GamePreview({
  game,
  className,
}: {
  game: GameKey;
  className: string;
}) {
  return (
    <svg
      viewBox="0 0 96 96"
      strokeWidth={1.5}
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      className={`stroke-tone-ink ${className}`}
    >
      <rect width="96" height="96" rx="16" className="fill-chip stroke-none" />
      {PREVIEWS[game]}
    </svg>
  );
}
