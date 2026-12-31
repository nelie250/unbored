"use client";

import { useEffect, useRef, useState } from "react";

import { SoundIcon, SoundOffIcon } from "@/components/Icons";
import { mainProps, secondaryButtonClasses } from "@/components/ui";
import { useCalmSound } from "@/hooks/useCalmSound";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";
import { useSettings } from "@/hooks/useSettings";
import {
  IDLE_MS,
  POINT_LIFE_MS,
  addPoint,
  breathAt,
  noteFor,
  penAt,
  type LightPoint,
} from "@/lib/unwind";
import { drawMandala } from "@/lib/unwindDraw";

/** Each glow layer is this many times smaller than the screen. */
const GLOW_SHRINK = [5, 14, 32];
const PEN_STEP_MS = 50;
const SELF_CHIME_MS = 1700;
/** Slower than this on average, and the picture gets lighter to draw. */
const SLOW_FRAME_MS = 24;
const FRAMES_PER_CHECK = 60;
const LOWEST_DETAIL = 0.6;
/** A pause this long starts a new line instead of joining the old one. */
const STROKE_GAP_MS = 200;
/** Time stands still during longer gaps, such as a stall or a hidden tab. */
const LONGEST_STEP_MS = 100;

/** Adds what the two pens draw at one moment, as strokes `pen` and `pen + 1`. */
function withPens(points: LightPoint[], at: number, pen: number): LightPoint[] {
  const first = addPoint(points, { stroke: pen, bornAt: at, ...penAt(at, 0) });
  return addPoint(first, { stroke: pen + 1, bornAt: at, ...penAt(at, 1) });
}

/** Splits interleaved points into lines, so each stroke joins up. */
function byStroke(points: readonly LightPoint[]): LightPoint[] {
  return [...points].sort((a, b) => a.stroke - b.stroke || a.bornAt - b.bornAt);
}

/**
 * A mandala of light that draws itself, breathes, and mirrors whatever the
 * visitor draws. With reduced motion it is one still picture instead.
 */
export function UnwindScreen() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const reducedMotion = usePrefersReducedMotion();
  const { settings } = useSettings();
  const { isOn, toggle, chime } = useCalmSound(settings.unwindSound);
  const [phase, setPhase] = useState<"in" | "out">(
    breathAt(POINT_LIFE_MS).phase,
  );

  useEffect(() => {
    const canvas = canvasRef.current;
    const area = canvas?.parentElement;
    if (!canvas || !area) {
      return undefined;
    }
    const context = canvas.getContext("2d");
    const glowLayers = GLOW_SHRINK.map(() => document.createElement("canvas"));
    // Start with a finished flower instead of an empty screen.
    let points: LightPoint[] = [];
    for (let at = 0; at < POINT_LIFE_MS; at += PEN_STEP_MS) {
      points = withPens(points, at, 0);
    }
    let size = { width: 0, height: 0 };
    let frame = 0;
    let lastPenAt = POINT_LIFE_MS;
    let lastChimeAt = 0;
    let lastTouchAt = -Infinity;
    let stroke = 1;
    let penStroke = 0;
    let now = POINT_LIFE_MS;
    let lastFrameAt = performance.now();
    let detail = Math.min(window.devicePixelRatio || 1, 1.5);
    let frames = 0;
    let frameTime = 0;

    function resize() {
      if (!canvas || !area || !context) {
        return;
      }
      size = { width: area.clientWidth, height: area.clientHeight };
      canvas.width = Math.round(size.width * detail);
      canvas.height = Math.round(size.height * detail);
      for (const [index, layer] of glowLayers.entries()) {
        layer.width = Math.ceil(size.width / GLOW_SHRINK[index]);
        layer.height = Math.ceil(size.height / GLOW_SHRINK[index]);
      }
      context.setTransform(detail, 0, 0, detail, 0, 0);
      if (reducedMotion) {
        drawMandala(
          context,
          size.width,
          size.height,
          byStroke(points),
          POINT_LIFE_MS,
          glowLayers,
        );
      }
    }

    function keepSmooth(step: number) {
      if (step > LONGEST_STEP_MS) {
        return;
      }
      frames += 1;
      frameTime += step;
      if (frames < FRAMES_PER_CHECK) {
        return;
      }
      if (frameTime / frames > SLOW_FRAME_MS && detail > LOWEST_DETAIL) {
        detail = Math.max(LOWEST_DETAIL, detail * 0.75);
        resize();
      }
      frames = 0;
      frameTime = 0;
    }

    function tick() {
      const step = performance.now() - lastFrameAt;
      lastFrameAt += step;
      now += Math.min(step, LONGEST_STEP_MS);
      keepSmooth(step);
      setPhase(breathAt(now).phase);

      if (now - lastTouchAt > IDLE_MS) {
        if (now - lastPenAt > STROKE_GAP_MS) {
          // The visitor was drawing: start fresh lines, let old ones fade.
          penStroke = stroke + 1;
          stroke += 2;
          lastPenAt = now;
        }
        while (lastPenAt + PEN_STEP_MS <= now) {
          lastPenAt += PEN_STEP_MS;
          points = withPens(points, lastPenAt, penStroke);
        }
        if (now - lastChimeAt > SELF_CHIME_MS) {
          lastChimeAt = now;
          chime(noteFor(penAt(now, 0).radius));
        }
      }
      if (context) {
        drawMandala(
          context,
          size.width,
          size.height,
          byStroke(points),
          now,
          glowLayers,
        );
      }
      frame = window.requestAnimationFrame(tick);
    }

    function handlePointer(event: PointerEvent) {
      if (!area) {
        return;
      }
      const box = area.getBoundingClientRect();
      const x = event.clientX - box.left - box.width / 2;
      const y = event.clientY - box.top - box.height / 2;
      const radius = Math.hypot(x, y) / (Math.min(box.width, box.height) / 2);
      if (event.type === "pointerdown" || now - lastTouchAt > STROKE_GAP_MS) {
        stroke += 1;
      }
      lastTouchAt = now;
      points = addPoint(points, {
        stroke,
        radius,
        // The drawing turns slowly, so undo that turn under the finger.
        angle: Math.atan2(y, x) - now * 0.00004,
        bornAt: now,
      });
      chime(noteFor(radius));
    }

    let breathTimer = 0;
    resize();
    window.addEventListener("resize", resize);
    if (reducedMotion) {
      // Only the words change, once per half breath.
      const startedAt = performance.now() - POINT_LIFE_MS;
      breathTimer = window.setInterval(() => {
        setPhase(breathAt(performance.now() - startedAt).phase);
      }, 200);
    } else {
      area.addEventListener("pointerdown", handlePointer);
      area.addEventListener("pointermove", handlePointer);
      frame = window.requestAnimationFrame(tick);
    }
    return () => {
      window.clearInterval(breathTimer);
      window.cancelAnimationFrame(frame);
      window.removeEventListener("resize", resize);
      area.removeEventListener("pointerdown", handlePointer);
      area.removeEventListener("pointermove", handlePointer);
    };
  }, [chime, reducedMotion]);

  return (
    <main
      {...mainProps}
      className="unwind-scene relative flex h-[calc(100svh-var(--tab-bar))] min-h-100 shrink-0 touch-none scroll-mt-20 flex-col items-center justify-between overflow-hidden bg-canvas px-4 py-6 text-ink outline-none select-none sm:-mb-(--tab-bar) sm:h-[calc(100svh-65px)] lg:h-svh"
    >
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="absolute inset-0 h-full w-full"
      />
      <header className="pointer-events-none relative rounded-[20px] border-[2.5px] border-edge bg-surface px-5 py-2 text-center">
        <h1 className="text-2xl font-extrabold tracking-tight">Unwind</h1>
        <p className="mt-1 text-base text-muted">
          {reducedMotion
            ? "Rest your eyes for a moment."
            : "Move your mouse or finger to draw."}
        </p>
      </header>

      <p className="sr-only">
        Breathe in for four seconds, then out for six seconds.
      </p>
      <p
        aria-hidden="true"
        className="pointer-events-none absolute top-1/2 left-1/2 -translate-1/2 text-center text-lg font-semibold"
      >
        <span key={phase} className="breath-word block">
          {phase === "in" ? "Breathe in" : "Breathe out"}
        </span>
      </p>

      <button
        type="button"
        onClick={toggle}
        onPointerDown={(event) => event.stopPropagation()}
        aria-label={isOn ? "Turn sound off" : "Turn sound on"}
        title={isOn ? "Turn sound off" : "Turn sound on"}
        className={`${secondaryButtonClasses} relative min-h-12! min-w-12 rounded-full! px-0!`}
      >
        {isOn ? (
          <SoundIcon className="h-6 w-6" />
        ) : (
          <SoundOffIcon className="h-6 w-6" />
        )}
      </button>
    </main>
  );
}
