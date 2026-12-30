"use client";

import { useEffect, useEffectEvent, useId, useState } from "react";

import { GameFinish } from "@/components/games/GameFinish";
import { GameLayout, GameTable } from "@/components/games/GameLayout";
import { GameStats } from "@/components/games/GameStats";
import { LevelPicker } from "@/components/games/LevelPicker";
import { WordScrambleBoard } from "@/components/games/WordScrambleBoard";
import { secondaryButtonClasses, solidButtonClasses } from "@/components/ui";
import { useGameSession } from "@/hooks/useGameSession";
import {
  HINTS_PER_WORD,
  WORDS_PER_ROUND,
  WORD_LEVEL_INFO,
  answerText,
  checkAnswer,
  createWordScrambleGame,
  placeLetter,
  revealLetter,
  shuffleAgain,
  skipWord,
  takeBackLast,
  takeBackLetter,
  typeLetter,
  type WordScrambleGame,
} from "@/lib/games/word-scramble";
import { WORD_LEVELS, type WordLevel } from "@/types/games";

interface Feedback {
  text: string;
  /** Makes the same words count as new, so they are announced again. */
  id: number;
  /** Goes away as soon as the answer changes. */
  untilEdit: boolean;
}

const NO_FEEDBACK: Feedback = { text: "", id: 0, untilEdit: false };

export function WordScrambleScreen() {
  // Dealt after a press, never while rendering, so server and client agree.
  const [game, setGame] = useState<WordScrambleGame | null>(null);
  const [round, setRound] = useState(0);
  const [feedback, setFeedback] = useState(NO_FEEDBACK);
  const [wrongCount, setWrongCount] = useState(0);
  const session = useGameSession("wordScramble");
  const helpId = useId();

  function say(text: string, untilEdit = false) {
    setFeedback(({ id }) => ({ text, id: id + 1, untilEdit }));
  }

  function deal(level: WordLevel) {
    session.reset();
    session.startClock();
    setGame(createWordScrambleGame(level, session.random));
    setRound((current) => current + 1);
    setFeedback(NO_FEEDBACK);
    setWrongCount(0);
  }

  function changeLevel() {
    session.reset();
    setGame(null);
    setFeedback(NO_FEEDBACK);
  }

  /** Shows an answer that changed. */
  function edit(next: WordScrambleGame) {
    if (next !== game) {
      setGame(next);
      if (feedback.untilEdit) {
        setFeedback(NO_FEEDBACK);
      }
    }
  }

  /** Shows the next word, or ends the round. */
  function moveOn(next: WordScrambleGame, text: string) {
    setGame(next);
    setWrongCount(0);
    say(next.done ? `${text} That was the last word.` : text);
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
    const { game: next, outcome } = checkAnswer(game, session.random);
    if (outcome === "solved") {
      moveOn(next, `Correct! The word was “${answerText(game.puzzle)}”.`);
    } else if (outcome === "wrong") {
      setWrongCount((count) => count + 1);
      say("Not quite. Try another order.", true);
    } else {
      say(`Use all ${game.puzzle.word.length} letters first.`, true);
    }
  }

  function skip() {
    if (game !== null && !game.done) {
      moveOn(
        skipWord(game, session.random),
        `Skipped. The word was “${game.puzzle.word}”.`,
      );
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
    setGame(next);
    const letter = answerText(next.puzzle).slice(-1).toUpperCase();
    say(`Letter ${next.puzzle.placed.length} is ${letter}.`, true);
  }

  function reshuffle() {
    if (game === null || game.done) {
      return;
    }
    // Not from the session, so that a daily puzzle's next words come out in the
    // same order for everyone, however often they shuffle.
    const next = shuffleAgain(game, Math.random);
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
      event.altKey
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

  const changeLevelButton = session.fixedLevel ? null : (
    <button
      type="button"
      onClick={changeLevel}
      className={secondaryButtonClasses}
    >
      Change level
    </button>
  );

  const help = (
    <>
      <p>
        Tap the letters in order to build the word. Tap a placed letter to take
        it back.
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
        game === null || session.finish ? null : (
          <GameStats
            onRestart={() => deal(game.level)}
            elapsedMs={session.elapsedMs}
            counts={[
              { label: "Solved", value: game.solved },
              { label: "Hints", value: game.hints },
            ]}
          />
        )
      }
    >
      {game === null ? (
        <LevelPicker
          heading="Choose a level"
          options={WORD_LEVELS.map((level) => {
            const { label, minLetters, maxLetters } = WORD_LEVEL_INFO[level];
            return {
              id: level,
              label,
              detail:
                minLetters === maxLetters
                  ? `${minLetters} letters`
                  : `${minLetters}-${maxLetters} letters`,
              best: session.bests[level],
            };
          })}
          onChoose={deal}
          focusOnMount={round > 0}
        >
          <p>
            A round is {WORDS_PER_ROUND} words. You get {HINTS_PER_WORD} hints
            for each one, and the clock starts with the first.
          </p>
        </LevelPicker>
      ) : session.finish ? (
        <GameFinish
          result={session.finish.result}
          best={session.bests[game.level]}
          isNewBest={session.finish.isNewBest}
          level={WORD_LEVEL_INFO[game.level].label}
          tone="learn"
          onPlayAgain={() => deal(game.level)}
          extraActions={changeLevelButton}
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
              describedBy={helpId}
            />
          }
          controls={
            <>
              <div
                aria-live="polite"
                className="min-h-7 text-lg font-semibold text-ink"
              >
                <p key={feedback.id}>{feedback.text}</p>
              </div>
              <div className="flex flex-wrap gap-3 lg:-order-1">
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
                  className={`${secondaryButtonClasses} aria-disabled:cursor-default aria-disabled:text-muted`}
                >
                  Reveal next letter ({game.puzzle.hintsLeft} left)
                </button>
                <button
                  type="button"
                  onClick={reshuffle}
                  className={secondaryButtonClasses}
                >
                  Shuffle again
                </button>
                <button
                  type="button"
                  onClick={skip}
                  className={secondaryButtonClasses}
                >
                  Skip
                </button>
                {changeLevelButton}
              </div>
            </>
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
