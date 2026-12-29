/**
 * Pure logic for the Unwind mandala: breathing rhythm, self-drawing paths,
 * colours and chime notes. Drawing lives in `unwindDraw.ts`.
 */

export const BREATHE_IN_MS = 4000;
export const BREATHE_OUT_MS = 6000;
export const BREATH_MS = BREATHE_IN_MS + BREATHE_OUT_MS;

/** How long a drawn point glows before it has fully faded. */
export const POINT_LIFE_MS = 7000;
export const MAX_POINTS = 900;
/** The mandala draws itself again after this long without touch. */
export const IDLE_MS = 2500;

export interface Breath {
  phase: "in" | "out";
  /** 0 = lungs empty, 1 = lungs full, eased at both ends. */
  fullness: number;
}

export function breathAt(elapsedMs: number): Breath {
  const time = ((elapsedMs % BREATH_MS) + BREATH_MS) % BREATH_MS;
  if (time < BREATHE_IN_MS) {
    return { phase: "in", fullness: ease(time / BREATHE_IN_MS) };
  }
  return {
    phase: "out",
    fullness: 1 - ease((time - BREATHE_IN_MS) / BREATHE_OUT_MS),
  };
}

function ease(progress: number): number {
  return (1 - Math.cos(Math.PI * progress)) / 2;
}

/** A glowing point; radius 1 reaches the nearest screen edge. */
export interface LightPoint {
  stroke: number;
  radius: number;
  angle: number;
  bornAt: number;
}

/** Adds a point, dropping faded ones and keeping only the newest `limit`. */
export function addPoint(
  points: readonly LightPoint[],
  point: LightPoint,
  limit: number = MAX_POINTS,
): LightPoint[] {
  const alive = points.filter(
    (item) => point.bornAt - item.bornAt < POINT_LIFE_MS,
  );
  alive.push(point);
  return alive.length > limit ? alive.slice(alive.length - limit) : alive;
}

/** Where the self-drawing pen is. Two pens trace different slow flowers. */
export function penAt(
  elapsedMs: number,
  pen: 0 | 1,
): { radius: number; angle: number } {
  const seconds = elapsedMs / 1000;
  if (pen === 0) {
    return {
      radius: 0.68 + 0.26 * Math.sin(seconds * 1.1),
      angle: seconds * 0.42,
    };
  }
  return {
    radius: 0.85 + 0.38 * Math.sin(seconds * 0.73 + 2),
    angle: -seconds * 0.31,
  };
}

/** The category tones as numbers, because a canvas cannot read CSS tokens. */
const LIGHTS = [
  [143, 224, 207],
  [180, 204, 255],
  [207, 195, 255],
  [255, 194, 221],
  [255, 179, 167],
  [255, 217, 138],
  [197, 232, 108],
] as const;

const COLOR_STEP_MS = 5000;

/** Slowly blends through the lights as time passes. */
export function lightColorAt(elapsedMs: number): string {
  const position = Math.max(0, elapsedMs) / COLOR_STEP_MS;
  const index = Math.floor(position) % LIGHTS.length;
  const mix = position - Math.floor(position);
  const from = LIGHTS[index];
  const to = LIGHTS[(index + 1) % LIGHTS.length];
  const channels = from.map((value, channel) =>
    Math.round(value + (to[channel] - value) * mix),
  );
  return `rgb(${channels.join(" ")})`;
}

/** Pentatonic, so any mix of notes sounds calm together. */
const NOTES = [261.63, 293.66, 329.63, 392, 440, 523.25, 587.33, 659.25];

/** Close to the centre is low, towards the edge is high. */
export function noteFor(radius: number): number {
  const bounded = Math.min(Math.max(radius, 0), 1.2) / 1.2;
  return NOTES[Math.min(NOTES.length - 1, Math.floor(bounded * NOTES.length))];
}
