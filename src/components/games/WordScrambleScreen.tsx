"use client";

import { useEffect, useEffectEvent, useId, useState } from "react";

import { GameFinish } from "@/components/games/GameFinish";
import {
  BoardPlaceholder,
  GameLayout,
  GameTable,
} from "@/components/games/GameLayout";
import { GameStats } from "@/components/games/GameStats";
import { LevelControl } from "@/components/games/LevelControl";
import { WordScrambleBoard } from "@/components/games/WordScrambleBoard";
import { secondaryButtonClasses, solidButtonClasses } from "@/components/ui";
import { useFirstGame } from "@/hooks/useFirstGame";
import { useGameSession } from "@/hooks/useGameSession";
import {
  HINTS_PER_WORD,
  WORDS_PER_ROUND,
  WORD_LEVEL_INFO,
  answerText,
  checkAnswer,
  createWordScrambleGame,
  restartWordScramble,
  placeLetter,
  revealLetter,
  shuffleAgain,
  skipWord,
  takeBackLast,
  takeBackLetter,
  typeLetter,
  type WordScrambleGame,
} from "@/lib/games/word-scramble";
import { together } from "@/lib/text";
import type { WordLevel } from "@/types/games";

interface Feedback {
  text: string;
  /** Makes the same words count as new, so they are announced again. */
  id: number;
  /** Goes away as soon as the answer changes. */
  untilEdit: boolean;
}

const NO_FEEDBACK: Feedback = { text: "", id: 0, untilEdit: false };

export function WordScrambleScreen() {
  // Made once the page is ready, never while rendering, so that the server and
  // the browser agree.
  const [game, setGame] = useState<WordScrambleGame | null>(null);
  const [round, setRound] = useState(0);
  const [focusBoard, setFocusBoard] = useState(false);
  const [feedback, setFeedback] = useState(NO_FEEDBACK);
  const [wrongCount, setWrongCount] = useState(0);
  const session = useGameSession("wordScramble");
  const helpId = useId();

  function say(text: string, untilEdit = false) {
    setFeedback(({ id }) => ({ text, id: id + 1, untilEdit }));
  }

  /** Shows a puzzle that was just dealt, restarted or found in storage. */
  function begin(next: WordScrambleGame, moveFocus: boolean) {
    setGame(next);
    setRound((current) => current + 1);
    setFocusBoard(moveFocus);
    setFeedback(NO_FEEDBACK);
    setWrongCount(0);
  }

  /** Another puzzle. */
  function deal(level: WordLevel, moveFocus: boolean) {
    // First, because it also starts the daily puzzle's random numbers again.
    session.reset();
    begin(createWordScrambleGame(level, session.random), moveFocus);
  }

  /** The same puzzle from the start. */
  function restart() {
    if (game !== null) {
      const next = restartWordScramble(game);
      session.reset(next);
      begin(next, false);
    }
  }

  useFirstGame(
    "wordScramble",
    session.resume,
    (saved) => begin(saved, false),
    (level) => deal(level, false),
  );

  /** Shows an answer that changed. */
  function edit(next: WordScrambleGame) {
    if (next !== game) {
      session.move(next);
      setGame(next);
      if (feedback.untilEdit) {
        setFeedback(NO_FEEDBACK);
      }
    }
  }

  /** Shows the next word, or ends the round. */
  function moveOn(next: WordScrambleGame, text: string) {
    session.move(next);
    setGame(next);
    setWrongCount(0);
    say(next.done ? `${text} Round over.` : text);
    if (next.done) {
      session.complete(next.level, (timeMs) => ({
        solved: next.solved,
        hints: next.hints,
        timeMs,
      }));
    }
  }

  function check() {
    if (game === null || game.done) {
      return;
    }
    const { game: next, outcome } = checkAnswer(game);
    if (outcome === "solved") {
      moveOn(next, `Correct! The word was “${answerText(game.puzzle)}”.`);
    } else if (outcome === "wrong") {
      setWrongCount((count) => count + 1);
      say("Not quite. Try another order.", true);
    } else {
      say(
        `Use all ${together(game.puzzle.word.length, "letters")} first.`,
        true,
      );
    }
  }

  function skip() {
    if (game !== null && !game.done) {
      moveOn(skipWord(game), `Skipped. The word was “${game.puzzle.word}”.`);
    }
  }

  function reveal() {
    if (game === null || game.done) {
      return;
    }
    const next = revealLetter(game);
    if (next === game) {
      say(
        game.puzzle.hintsLeft === 0
          ? "No hints left for this word."
          : "Every letter is right. Check your answer.",
        true,
      );
      return;
    }
    session.move(next);
    setGame(next);
    const letter = answerText(next.puzzle).slice(-1).toUpperCase();
    say(`Letter ${next.puzzle.placed.length} is ${letter}.`, true);
  }

  function reshuffle() {
    if (game === null || game.done) {
      return;
    }
    // Not from the session: this is not part of the puzzle itself.
    const next = shuffleAgain(game, Math.random);
    session.move(next);
    setGame(next);
    say(
      next === game ? "Not enough letters left to shuffle." : "Shuffled.",
      true,
    );
  }

  const handleKey = useEffectEvent((event: KeyboardEvent) => {
    if (
      game === null ||
      game.done ||
      event.defaultPrevented ||
      event.isComposing ||
      event.ctrlKey ||
      event.metaKey ||
      event.altKey ||
      // The question about a new game is in front of the letters.
      (event.target instanceof Element && event.target.closest("[role=dialog]"))
    ) {
      return;
    }
    if (event.key === "Backspace") {
      event.preventDefault();
      edit(takeBackLast(game));
    } else if (/^[a-z]$/i.test(event.key) && !event.repeat) {
      edit(typeLetter(game, event.key));
    } else if (event.key === "Enter" && !event.repeat) {
      // Enter still presses a focused button or link; a used letter has
      // nothing left to press, so there it checks the answer.
      const control =
        event.target instanceof Element
          ? event.target.closest("a, button")
          : null;
      if (control === null || control.matches("[data-letter][aria-disabled]")) {
        event.preventDefault();
        check();
      }
    }
  });

  useEffect(() => {
    const listener = (event: KeyboardEvent) => handleKey(event);
    window.addEventListener("keydown", listener);
    return () => window.removeEventListener("keydown", listener);
  }, []);

  const help = (
    <>
      <p>
        Tap the letters in order to build the word. Tap a placed letter to take
        it back. A round is {WORDS_PER_ROUND} words, with {HINTS_PER_WORD} hints
        for each one.
      </p>
      <p>
        With a keyboard, type the word, press Backspace to take back the last
        letter and Enter to check.
      </p>
    </>
  );

  return (
    <GameLayout
      title="Word Scramble"
      status={
        game && !game.done
          ? `${game.puzzle.placed.length} of ${game.puzzle.word.length} letters`
          : ""
      }
      stats={
        session.finish ? null : (
          <GameStats
            inProgress={session.inProgress}
            onRestart={restart}
            onNew={() => game && deal(game.level, false)}
            elapsedMs={session.elapsedMs}
            counts={[
              { label: "Solved", value: game?.solved ?? 0 },
              { label: "Hints", value: game?.hints ?? 0 },
            ]}
          />
        )
      }
      levels={
        <LevelControl
          game="wordScramble"
          current={game?.level}
          inProgress={session.inProgress}
          onChoose={(level) => deal(level, false)}
        />
      }
    >
      {game === null ? (
        <BoardPlaceholder />
      ) : session.finish ? (
        <GameFinish
          result={session.finish.result}
          best={session.bests[game.level]}
          isNewBest={session.finish.isNewBest}
          level={WORD_LEVEL_INFO[game.level].label}
          tone="learn"
          onPlayAgain={() => deal(game.level, true)}
        />
      ) : (
        <GameTable
          board={
            <WordScrambleBoard
              key={round}
              game={game}
              onPlace={(id) => edit(placeLetter(game, id))}
              onTakeBack={(id) => edit(takeBackLetter(game, id))}
              wrongCount={wrongCount}
              message={<p key={feedback.id}>{feedback.text}</p>}
              describedBy={helpId}
              focusOnMount={focusBoard}
            />
          }
          controls={
            <div className="flex flex-wrap gap-3 sm:justify-center">
              <button
                type="button"
                onClick={check}
                className={solidButtonClasses}
              >
                Check
              </button>
              <button
                type="button"
                onClick={reveal}
                aria-disabled={game.puzzle.hintsLeft === 0 || undefined}
                className={`${secondaryButtonClasses} aria-disabled:cursor-default aria-disabled:text-muted max-sm:bg-surface`}
              >
                <span>
                  Reveal next letter{" "}
                  <span className="whitespace-nowrap">
                    ({game.puzzle.hintsLeft} left)
                  </span>
                </span>
              </button>
              <button
                type="button"
                onClick={reshuffle}
                className={`${secondaryButtonClasses} max-sm:bg-surface`}
              >
                Shuffle again
              </button>
              <button
                type="button"
                onClick={skip}
                className={`${secondaryButtonClasses} max-sm:bg-surface`}
              >
                Skip
              </button>
            </div>
          }
          help={help}
          helpId={helpId}
          level={WORD_LEVEL_INFO[game.level].label}
          best={session.bests[game.level]}
        />
      )}
    </GameLayout>
  );
}
