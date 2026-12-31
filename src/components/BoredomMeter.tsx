import { MoodFace } from "@/components/MoodFace";

const COLOURS = [
  "explore",
  "explore",
  "explore",
  "move",
  "move",
  "move",
  "sun",
  "sun",
  "create",
  "create",
] as const;

/**
 * Just for fun, and it says so: high until there is something to do, then low.
 * It does not know anything about anyone.
 */
export function BoredomMeter({ bored }: { bored: boolean }) {
  const level = bored ? 8 : 1;
  return (
    <div className="flex items-center gap-4 rounded-2xl border-[2.5px] border-outline bg-surface px-4 py-3 shadow-card">
      <MoodFace
        key={bored ? "bored" : "happy"}
        face={bored ? "bored" : "happy"}
        className="face-pop h-10 w-10 shrink-0"
      />
      <div className="flex min-w-0 flex-1 flex-col gap-1.5">
        <p className="flex justify-between gap-3 font-mono text-xs font-bold tracking-wider text-ink uppercase">
          <span>Boredom meter:</span> <span>{bored ? "High" : "Low"}</span>
        </p>
        <div aria-hidden="true" className="flex gap-1">
          {COLOURS.map((colour, index) => (
            <span
              key={index}
              data-tone={colour === "sun" ? undefined : colour}
              className={`h-4 flex-1 rounded-sm ${colour === "sun" ? "bg-action" : "bg-tone"} ${
                index === level ? "outline-[2.5px] outline-ink" : ""
              }`}
            />
          ))}
        </div>
        <p className="text-sm leading-5 text-muted">Just for fun.</p>
      </div>
    </div>
  );
}
