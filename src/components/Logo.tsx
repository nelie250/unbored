import { MoodFace } from "@/components/MoodFace";

/** The name with a face for its "o", which is bored until there is something to do. */
export function Logo({ happy = false }: { happy?: boolean }) {
  const face = happy ? "happy" : "bored";
  return (
    <span className="font-display font-extrabold tracking-tight text-ink">
      <span className="sr-only">Unbored</span>
      <span aria-hidden="true" className="inline-flex items-baseline">
        Unb
        <MoodFace
          key={face}
          face={face}
          className="face-pop mx-[0.03em] h-[0.6em] w-[0.6em] translate-y-[0.05em]"
        />
        red
      </span>
    </span>
  );
}
