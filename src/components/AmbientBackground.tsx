"use client";

import {
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type CSSProperties,
} from "react";
import { usePathname } from "next/navigation";

import { CategoryArt } from "@/components/CategoryArt";
import {
  REDUCED_MOTION_QUERY,
  usePrefersReducedMotion,
} from "@/hooks/usePrefersReducedMotion";
import {
  RIPPLE_LIFETIME_MS,
  addRipple,
  rippleColorFor,
  type Ripple,
} from "@/lib/effects";
import type { Category } from "@/types/activity";

const BLOBS = ["aurora-blob--start", "aurora-blob--end"] as const;

interface Sticker {
  category: Category;
  className: string;
  delay: string;
}

/**
 * Side illustrations for Home. They are placed from the middle of the page: its
 * column reaches 21rem to each side, so from 24rem on they can never touch it.
 */
const STICKERS: Sticker[] = [
  {
    category: "explore",
    className: "top-[18%] right-[calc(50%+29rem)]",
    delay: "0s",
  },
  {
    category: "relax",
    className: "top-[56%] right-[calc(50%+25rem)]",
    delay: "-4s",
  },
  {
    category: "move",
    className: "top-[26%] left-[calc(50%+25rem)]",
    delay: "-7s",
  },
  {
    category: "connect",
    className: "top-[62%] left-[calc(50%+29rem)]",
    delay: "-2s",
  },
];

function subscribeVisibility(onChange: () => void): () => void {
  document.addEventListener("visibilitychange", onChange);
  return () => document.removeEventListener("visibilitychange", onChange);
}

function getHiddenSnapshot(): boolean {
  return document.hidden;
}

function getServerHiddenSnapshot(): boolean {
  return false;
}

/**
 * Decorative scene: two big slow circles, flat hills, floating category
 * stickers beside Home on wide screens and very subtle inline-SVG grain. Clicking or
 * tapping anywhere spawns thin, faint 3-ring ripples in the two glow colours.
 *
 * - Purely decorative: `pointer-events-none`, hidden from assistive tech.
 * - Caps concurrent ripples and clears their timers on unmount.
 * - Pauses all loops while the tab is hidden.
 * - With `prefers-reduced-motion` nothing drifts and no ripples are created.
 */
export function AmbientBackground() {
  const reducedMotion = usePrefersReducedMotion();
  const isHome = usePathname() === "/";
  const hidden = useSyncExternalStore(
    subscribeVisibility,
    getHiddenSnapshot,
    getServerHiddenSnapshot,
  );
  const [ripples, setRipples] = useState<Ripple[]>([]);
  const rippleCount = useRef(0);
  const timers = useRef<number[]>([]);

  // Let CSS pause every looping animation (including the confetti burst).
  useEffect(() => {
    const root = document.documentElement;
    if (hidden) {
      root.dataset.paused = "true";
    } else {
      delete root.dataset.paused;
    }
    return () => {
      delete root.dataset.paused;
    };
  }, [hidden]);

  useEffect(() => {
    if (typeof window.matchMedia !== "function") {
      return undefined;
    }
    const query = window.matchMedia(REDUCED_MOTION_QUERY);
    function handleMotionChange() {
      if (query.matches) {
        setRipples([]);
      }
    }
    query.addEventListener("change", handleMotionChange);
    return () => query.removeEventListener("change", handleMotionChange);
  }, []);

  useEffect(() => {
    if (reducedMotion) {
      return undefined;
    }

    function handlePointerDown(event: PointerEvent) {
      if (document.hidden) {
        return;
      }
      const index = rippleCount.current;
      rippleCount.current = index + 1;
      const ripple: Ripple = {
        id: index,
        x: event.clientX,
        y: event.clientY,
        color: rippleColorFor(index),
      };
      setRipples((previous) => addRipple(previous, ripple));

      const timer = window.setTimeout(() => {
        setRipples((previous) =>
          previous.filter((item) => item.id !== ripple.id),
        );
        timers.current = timers.current.filter((value) => value !== timer);
      }, RIPPLE_LIFETIME_MS);
      timers.current.push(timer);
    }

    window.addEventListener("pointerdown", handlePointerDown, {
      passive: true,
    });
    return () => {
      window.removeEventListener("pointerdown", handlePointerDown);
      for (const timer of timers.current) {
        window.clearTimeout(timer);
      }
      timers.current = [];
    };
  }, [reducedMotion]);

  return (
    <div
      aria-hidden="true"
      data-paused={hidden ? "true" : undefined}
      className="aurora pointer-events-none fixed inset-0 overflow-hidden"
      style={{ zIndex: -2 }}
    >
      {BLOBS.map((blob) => (
        <div key={blob} className={`aurora-blob ${blob}`} />
      ))}
      <svg
        viewBox="0 0 1440 320"
        preserveAspectRatio="none"
        className="absolute inset-x-0 bottom-0 h-[30vh] w-full"
      >
        <path
          className="fill-scene-far"
          d="M0 150C220 40 420 60 660 150s480 90 780-40v210H0Z"
        />
        <path
          className="fill-scene-near"
          d="M0 230c260-90 470-30 720 20s480 10 720-70v140H0Z"
        />
      </svg>
      {(isHome ? STICKERS : []).map((sticker) => (
        <div
          key={sticker.category}
          data-tone={sticker.category}
          className={`sticker hidden h-24 w-24 items-center justify-center rounded-full bg-tone xl:flex ${sticker.className}`}
          style={{ animationDelay: sticker.delay }}
        >
          <CategoryArt category={sticker.category} className="h-14 w-14" />
        </div>
      ))}
      <div className="aurora-grain" />

      {!reducedMotion
        ? ripples.map((ripple) => (
            <span
              key={ripple.id}
              className="aurora-ripple"
              style={
                {
                  left: ripple.x,
                  top: ripple.y,
                  "--ripple-color": ripple.color,
                } as CSSProperties
              }
            >
              <span className="aurora-ripple__ring" />
              <span className="aurora-ripple__ring aurora-ripple__ring--2" />
              <span className="aurora-ripple__ring aurora-ripple__ring--3" />
            </span>
          ))
        : null}
    </div>
  );
}
