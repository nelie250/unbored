"use client";

import type { CSSProperties } from "react";

interface ConfettiPiece {
  x: number;
  y: number;
  rotate: number;
  delay: number;
  size: number;
  color: string;
  round?: boolean;
}

/** Deterministic burst: no randomness, so it looks the same every time. */
const PIECES: ConfettiPiece[] = [
  {
    x: -96,
    y: -104,
    rotate: -150,
    delay: 0,
    size: 8,
    color: "var(--color-glow-violet)",
  },
  {
    x: -64,
    y: -132,
    rotate: 110,
    delay: 40,
    size: 6,
    color: "var(--color-glow-pink)",
    round: true,
  },
  {
    x: -34,
    y: -108,
    rotate: 210,
    delay: 90,
    size: 9,
    color: "var(--color-glow-amber)",
  },
  {
    x: -6,
    y: -140,
    rotate: -90,
    delay: 20,
    size: 7,
    color: "var(--color-glow-violet)",
    round: true,
  },
  {
    x: 28,
    y: -118,
    rotate: 160,
    delay: 70,
    size: 8,
    color: "var(--color-glow-pink)",
  },
  {
    x: 62,
    y: -96,
    rotate: -200,
    delay: 30,
    size: 6,
    color: "var(--color-glow-amber)",
    round: true,
  },
  {
    x: 98,
    y: -70,
    rotate: 130,
    delay: 100,
    size: 9,
    color: "var(--color-glow-violet)",
  },
  {
    x: -112,
    y: -60,
    rotate: 240,
    delay: 60,
    size: 7,
    color: "var(--color-glow-amber)",
    round: true,
  },
  {
    x: 116,
    y: -32,
    rotate: -120,
    delay: 10,
    size: 8,
    color: "var(--color-glow-pink)",
  },
  {
    x: -84,
    y: 34,
    rotate: 190,
    delay: 120,
    size: 6,
    color: "var(--color-glow-violet)",
    round: true,
  },
  {
    x: 88,
    y: 30,
    rotate: -170,
    delay: 50,
    size: 9,
    color: "var(--color-glow-amber)",
  },
  {
    x: -46,
    y: 70,
    rotate: 140,
    delay: 130,
    size: 7,
    color: "var(--color-glow-pink)",
    round: true,
  },
  {
    x: 42,
    y: 74,
    rotate: -220,
    delay: 80,
    size: 8,
    color: "var(--color-glow-violet)",
  },
  {
    x: -130,
    y: -14,
    rotate: 100,
    delay: 140,
    size: 6,
    color: "var(--color-glow-pink)",
    round: true,
  },
  {
    x: 132,
    y: -6,
    rotate: -140,
    delay: 110,
    size: 7,
    color: "var(--color-glow-amber)",
  },
  {
    x: -16,
    y: 92,
    rotate: 200,
    delay: 150,
    size: 6,
    color: "var(--color-glow-violet)",
    round: true,
  },
  {
    x: 18,
    y: 96,
    rotate: -160,
    delay: 90,
    size: 8,
    color: "var(--color-glow-pink)",
  },
  {
    x: 72,
    y: 62,
    rotate: 220,
    delay: 160,
    size: 6,
    color: "var(--color-glow-amber)",
    round: true,
  },
];

/**
 * Small CSS confetti burst for a finished activity. Decorative only; the
 * caller decides when to show it (and skips it for reduced motion).
 */
export function ConfettiBurst() {
  return (
    <div
      className="confetti z-10"
      data-testid="confetti-burst"
      aria-hidden="true"
    >
      {PIECES.map((piece, index) => (
        <span
          key={index}
          className={`confetti-piece${piece.round ? "confetti-piece--round" : ""}`}
          style={
            {
              "--confetti-x": `${piece.x}px`,
              "--confetti-y": `${piece.y}px`,
              "--confetti-rotate": `${piece.rotate}deg`,
              "--confetti-delay": `${piece.delay}ms`,
              "--confetti-color": piece.color,
              width: piece.size,
              height: piece.size,
            } as CSSProperties
          }
        />
      ))}
    </div>
  );
}
