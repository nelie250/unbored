import { PIXEL_LEVEL_INFO, pictureSquares } from "@/lib/games/pixel-picture";
import type { PixelLevel, PixelPicture } from "@/types/games";

interface PixelPictureArtProps {
  level: PixelLevel;
  picture: PixelPicture;
}

/** A finished picture with its title, for the end of the game. */
export function PixelPictureArt({ level, picture }: PixelPictureArtProps) {
  const { size } = PIXEL_LEVEL_INFO[level];
  return (
    <figure className="flex items-center gap-4">
      <svg
        viewBox={`-1 -1 ${size + 2} ${size + 2}`}
        aria-hidden="true"
        focusable="false"
        className="h-32 w-32 shrink-0 rounded-2xl border-[2.5px] border-outline bg-surface fill-ink sm:h-40 sm:w-40"
      >
        {pictureSquares(picture).map((filled, index) =>
          filled ? (
            <rect
              key={index}
              x={(index % size) + 0.04}
              y={Math.floor(index / size) + 0.04}
              width={0.92}
              height={0.92}
              rx={0.16}
            />
          ) : null,
        )}
      </svg>
      <figcaption className="flex min-w-0 flex-col text-base text-ink">
        Your picture
        <span className="text-2xl leading-tight font-extrabold tracking-tight">
          {picture.title}
        </span>
      </figcaption>
    </figure>
  );
}
