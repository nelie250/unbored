import {
  POINT_LIFE_MS,
  breathAt,
  lightColorAt,
  type LightPoint,
} from "@/lib/unwind";

const SLICES = 6;
const ORB_RADIUS = 66;
const RIBBON_MS = 400;

/** Draws one frame of the mandala. Sizes are in CSS pixels. */
export function drawMandala(
  context: CanvasRenderingContext2D,
  width: number,
  height: number,
  points: readonly LightPoint[],
  now: number,
  glowLayers: readonly HTMLCanvasElement[] = [],
): void {
  const { fullness } = breathAt(now);
  const reach = Math.min(width, height) / 2;
  const scale = reach * (0.9 + 0.16 * fullness);
  const turn = now * 0.00004;

  context.clearRect(0, 0, width, height);
  context.save();
  context.translate(width / 2, height / 2);
  context.globalCompositeOperation = "lighter";
  // Flat ends, because round ones would overlap and look like beads.
  context.lineCap = "butt";
  context.lineJoin = "round";

  for (const ribbon of ribbonsOf(points)) {
    const middle = ribbon[Math.floor(ribbon.length / 2)];
    const age = (now - middle.bornAt) / POINT_LIFE_MS;
    if (age >= 1) {
      continue;
    }
    // Older light drifts outwards and curls, like smoke.
    const spots = ribbon.map((point) => {
      const pointAge = (now - point.bornAt) / POINT_LIFE_MS;
      const radius = point.radius * (1 + 0.28 * pointAge) * scale;
      const angle = point.angle + turn + 0.5 * pointAge;
      return { x: Math.cos(angle) * radius, y: Math.sin(angle) * radius };
    });
    const strength = (1 - Math.max(age, 0)) ** 1.5;

    context.beginPath();
    mirror((cos, sin, flip) => {
      for (const [index, { x, y }] of spots.entries()) {
        const spotX = x * cos - y * flip * sin;
        const spotY = x * sin + y * flip * cos;
        if (index === 0) {
          context.moveTo(spotX, spotY);
        } else {
          context.lineTo(spotX, spotY);
        }
      }
    });
    context.strokeStyle = lightColorAt(
      middle.bornAt * 1.5 + middle.radius * 12_000 + middle.stroke * 9000,
    );
    context.globalAlpha = 0.95 * strength;
    context.lineWidth = 1 + 2.4 * strength;
    context.stroke();
  }

  addGlow(context, width, height, glowLayers);
  drawOrb(context, ORB_RADIUS * (1 + 0.45 * fullness), lightColorAt(now));
  context.restore();
}

/**
 * Cuts each stroke into short ribbons that are drawn in one go. Cutting by
 * birth time keeps every ribbon the same from frame to frame. Neighbours share
 * a point, so the line has no gaps.
 */
export function ribbonsOf(points: readonly LightPoint[]): LightPoint[][] {
  const ribbons: LightPoint[][] = [];
  let previous: LightPoint | null = null;
  for (const point of points) {
    const current = ribbons.at(-1);
    if (
      current === undefined ||
      previous === null ||
      previous.stroke !== point.stroke
    ) {
      ribbons.push([point]);
    } else {
      current.push(point);
      const slot = Math.floor(point.bornAt / RIBBON_MS);
      if (slot !== Math.floor(previous.bornAt / RIBBON_MS)) {
        ribbons.push([point]);
      }
    }
    previous = point;
  }
  return ribbons.filter((ribbon) => ribbon.length > 1);
}

/** Calls `draw` for every slice, once normally and once mirrored. */
function mirror(draw: (cos: number, sin: number, flip: 1 | -1) => void): void {
  for (let slice = 0; slice < SLICES; slice += 1) {
    const angle = (slice / SLICES) * Math.PI * 2;
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    draw(cos, sin, 1);
    draw(cos, sin, -1);
  }
}

/**
 * Turns thin lines into light: shrinks the picture into each layer, then lays
 * the stretched, soft copy back on top. Much cheaper than a blur filter.
 */
function addGlow(
  context: CanvasRenderingContext2D,
  width: number,
  height: number,
  layers: readonly HTMLCanvasElement[],
): void {
  let source: HTMLCanvasElement = context.canvas;
  for (const layer of layers) {
    const small = layer.getContext("2d");
    if (small === null || layer.width === 0 || layer.height === 0) {
      return;
    }
    small.imageSmoothingQuality = "medium";
    small.clearRect(0, 0, layer.width, layer.height);
    small.drawImage(source, 0, 0, layer.width, layer.height);
    source = layer;
  }
  context.globalAlpha = 1;
  context.imageSmoothingQuality = "medium";
  for (const layer of layers) {
    context.drawImage(layer, -width / 2, -height / 2, width, height);
  }
}

/** A calm, clear centre for the words, with a soft glowing edge. */
function drawOrb(
  context: CanvasRenderingContext2D,
  radius: number,
  color: string,
): void {
  const clearing = context.createRadialGradient(
    0,
    0,
    radius,
    0,
    0,
    radius * 1.4,
  );
  clearing.addColorStop(0, "rgb(0 0 0 / 1)");
  clearing.addColorStop(1, "rgb(0 0 0 / 0)");
  context.globalCompositeOperation = "destination-out";
  context.globalAlpha = 1;
  context.fillStyle = clearing;
  context.beginPath();
  context.arc(0, 0, radius * 1.4, 0, Math.PI * 2);
  context.fill();

  context.globalCompositeOperation = "source-over";
  context.strokeStyle = color;
  context.beginPath();
  context.arc(0, 0, radius, 0, Math.PI * 2);
  context.globalAlpha = 0.18;
  context.lineWidth = 14;
  context.stroke();
  context.globalAlpha = 0.9;
  context.lineWidth = 2;
  context.stroke();
}
