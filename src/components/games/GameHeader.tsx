import Link from "next/link";

import { ArrowLeftIcon, RestartIcon } from "@/components/Icons";
import { pageTitleClasses, secondaryButtonClasses } from "@/components/ui";

interface GameHeaderProps {
  title: string;
  /** Left out while there is no game to restart. */
  onRestart?: () => void;
}

/** Title, restart and the way back, shared by every game. */
export function GameHeader({ title, onRestart }: GameHeaderProps) {
  return (
    <header className="flex flex-col gap-4">
      <h1 className={pageTitleClasses}>{title}</h1>
      <div className="flex flex-wrap gap-3">
        <Link href="/play" className={secondaryButtonClasses}>
          <ArrowLeftIcon className="h-4 w-4" />
          Back to Play
        </Link>
        {onRestart ? (
          <button
            type="button"
            onClick={onRestart}
            className={secondaryButtonClasses}
          >
            <RestartIcon className="h-4 w-4" />
            Restart
          </button>
        ) : null}
      </div>
    </header>
  );
}
