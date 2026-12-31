import Link from "next/link";

import { sectionTitleClasses, textLinkClasses } from "@/components/ui";
import { GAMES, formatMinutes, gameHref } from "@/lib/games/catalog";

/** The boxes on the shelf are not all as tall, or quite straight. */
const BOXES = [
  "h-28 -rotate-1",
  "h-32",
  "h-26 rotate-1",
  "h-34 -rotate-1",
  "h-30 rotate-1",
  "h-36",
] as const;

/** All games as boxes on a wooden shelf, on Home from `sm` up. */
export function GameShelf() {
  return (
    <section aria-labelledby="game-shelf" className="flex flex-col gap-3">
      <div className="flex items-center justify-between gap-4">
        <h2 id="game-shelf" className={sectionTitleClasses}>
          The game shelf
        </h2>
        <Link href="/play" className={textLinkClasses}>
          See all games
        </Link>
      </div>
      <div>
        <ul
          role="list"
          className="grid grid-cols-6 items-end gap-2 px-3 xl:gap-4 xl:px-5"
        >
          {GAMES.filter((game) => game.playable).map((game, index) => (
            <li key={game.id}>
              <Link
                href={gameHref(game)}
                data-tone={game.tone}
                className={`tone-card flex flex-col gap-1 rounded-t-xl rounded-b-sm border-[2.5px] border-outline bg-tone p-2.5 transition-transform duration-150 hover:-translate-y-0.5 focus-visible:ring-2 focus-visible:inset-ring-2 focus-visible:ring-focus focus-visible:inset-ring-surface focus-visible:outline-none motion-reduce:transition-none motion-reduce:hover:translate-y-0 xl:p-4 ${BOXES[index % BOXES.length]}`}
              >
                <span className="font-display text-sm leading-5 font-extrabold tracking-tight text-ink lg:text-base xl:text-lg xl:leading-5">
                  {game.name}
                </span>
                <span className="font-mono text-xs font-bold whitespace-nowrap text-muted uppercase">
                  {formatMinutes(game.minutes)}
                </span>
              </Link>
            </li>
          ))}
        </ul>
        <div
          aria-hidden="true"
          className="relative h-4 rounded-md border-[2.5px] border-outline bg-shelf shadow-hard-sm"
        />
      </div>
    </section>
  );
}
