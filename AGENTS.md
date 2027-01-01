# Unbored — instructions for AI coding agents

## Product

Unbored helps bored people stop scrolling and do something real.
Tagline: "Unbored: stop scrolling, start something."

Home screen has two actions:

- **Surprise me** — one random activity instantly.
- **Help me pick** — user chooses mood, available time, alone/with people, budget;
  the app suggests one matching activity.

The user can accept (starts a timer), skip (shows another), or save an activity.
Completed activities build a history and a daily streak.

## Current phase: Phase 1 done, adding the Play section (frontend only, no backend)

Do NOT build features from later phases unless the developer asks.

## Stack

- Next.js (App Router, `src/` folder) + TypeScript (strict)
- Tailwind CSS
- Prettier (with prettier-plugin-tailwindcss), ESLint
- Vitest + React Testing Library for unit/component tests
- Playwright for end-to-end tests (added in Phase 1, Step 11)
- Storage in Phase 1: `localStorage` only, through one module
- Hosting: Netlify (do not add Vercel-specific config or packages)

Do not add any other dependency without asking the developer first.

## Workflow rules (very important)

1. Work in **small steps**. Do **one step at a time** from the plan below, then stop.
2. Before you start a step, tell the developer briefly what you will create or change.
3. Every step ends with:
   - `npm run format`
   - `npm run lint`
   - `npm run test` (once tests exist)
   - `npm run build`
   - `npm run test:e2e` when a user-facing flow, the service worker or the layout
     changes (it makes its own build)
     All must pass. Fix problems before committing.
4. Make **one git commit per step**, using Conventional Commits
   (e.g. `feat: add activity picker logic`, `test: ...`, `chore: ...`).
5. All work happens on the `dev` branch. Never push, and never merge to `main`: the
   developer pushes after testing, and merges `dev` into `main` through a pull
   request when a feature is finished. Each production deploy costs Netlify credits.
6. After committing, summarise: files changed, how to test it manually, and the
   next step. Then wait.
7. Do not rewrite or reformat files unrelated to the current step.

## Code conventions

- Folder layout:
  - `src/types/` — shared TypeScript types
  - `src/data/` — static data (activities)
  - `src/lib/` — pure logic (no React), fully unit-tested
  - `src/hooks/` — React hooks
  - `src/components/` — UI components
  - `src/app/` — routes/pages
- Keep business logic in `src/lib/` as pure functions; components stay thin.
- No `any`. Prefer explicit types and union types over strings.
- All `localStorage` access goes through `src/lib/storage.ts`, wrapped in
  try/catch, and must be safe during server rendering (`typeof window` check).
- Offline: `public/sw.js` is registered as `/sw.js?v=<build>` (`SW_VERSION` in
  `next.config.ts`), so each deploy caches all pages afresh. Add new pages to
  `APP_SHELL_URLS` in both `public/sw.js` and `src/lib/sw.ts`.
- Accessibility: semantic HTML, real `<button>`s, visible focus styles, labels on
  every form control, colour contrast AA, works with keyboard only.
- When a pressed button disappears, move focus somewhere sensible. Every page's
  `<main>` spreads `mainProps`, which is where the skip link lands.
- Mobile-first layout; looks good from 360px wide up.
- Visual style: see "Toy box style" below. Tokens live in
  `src/app/globals.css` (`@theme inline` + light/dark custom properties);
  components use only those tokens, never raw palette colours or hex values.
  - No gradients and no blur. `action` (sun) with dark text is for `Surprise me`,
    `Pick for me`, the current tab, selected answers and the logo mark; other solid
    controls use `primary`.
  - Each category has one solid `tone`, set with `data-tone`. Coloured cards add
    `.tone-card`, which switches the text and button tokens to dark ink in both
    themes.
  - At most one activity card per screen. Before the first pick,
    Home shows `ActivityDeck` in its place: three cards, each a button that opens its
    activity. Every card has its category, minutes, drawing and title, on phones as on
    a desktop, and the card on top must not cover them (`e2e/smoke.spec.ts`). Saved has a plain
    panel (`panelClasses`) for each activity, with a tone tag, and History one for each
    day. Cards are not nested, except in the desktop panels described below.
  - The background is plain paper with faint grain and ripples. There are no
    floating stickers, and no decoration may ever overlap content.
  - A control has an icon or words, not both. Use only an icon where everybody knows
    it (gear, trash, restart, sound, heart, the theme, GitHub), with an `aria-label` and
    a `title`. Everything else is in words. The tab bar on phones and the desktop
    sidebar have both. Icons come from
    `Icons.tsx`. No emojis: they look different on every device.
  - The logo is `Logo`: "Unbored" with a bored face for its "o", which is happy on Home
    while an activity is shown. It is in the header, the sidebar and on Home. The
    sparkles are only its mark, never on a button.
  - Illustrations come from `CategoryArt` (inline SVG, no image files), one per
    category, always decorative.
  - Unwind (`/unwind`) is a full-height night scene in both themes: a canvas
    mandala that draws itself, breathes (4s in, 6s out) and mirrors touch. Logic
    is in `src/lib/unwind.ts`, drawing in `src/lib/unwindDraw.ts`. Nothing may
    flash, sound stays off until asked for (there or in Settings), and reduced motion gets one still
    picture.
  - Entrances: pages rise, the Home deck fans out, a new activity flips over and
    the Home face pops. They run once and fill backwards only.
  - Dividers are 1px `border-line`. Cards have an `outline`; buttons use
    `border-edge`, because a control's edge needs 3:1 against what is around it.
  - Focus rings need 3:1 too. Where one ring cannot manage that, use two bands,
    one light and one dark. `e2e/accessibility.spec.ts` measures both in each
    theme, plus 320px reflow and 44px touch targets.
  - Spacing scale: 4/8/12/16/24/32/48/64px. Type scale: Tailwind `text-xs` to
    `text-8xl`; `text-xs` is for the footer, notices and
    tab labels only.
  - Below `lg` content and footer are `max-w-2xl`. The nav never moves between
    pages. From `lg` up it is a sidebar of icons, with Settings at the bottom; `body`
    keeps `--sidebar` free for it. While the mouse or the keyboard is on it
    (`unfolded:`), it opens over the page and shows a word beside each icon. The page and
    the icons never move, so its width may be animated. From `sm`
    to `lg` it is a row at the top and the active link has a small underline.
    Below `sm` it is a tab bar
    fixed to the bottom, with an icon and a short label for each page and no brand.
    Its height is `--tab-bar`, which the page, sticky buttons and full-height
    screens leave free. While Netlify's badge (`#nl-badge-frame`, bottom right) is
    on the page, it has its own strip under the tabs, so it covers nothing.
  - The activity card shows place and energy as small `bg-chip` chips. Its steps
    are a closed `<details>` below `sm` and a plain list from `sm` up. In
    progress they become a checklist; ticking them all outlines `I did it` but
    never finishes the activity. Outside and safety tips show before accepting;
    other tips wait for the in-progress view.
  - Phones (below `sm`) follow a mockup of their own. On Home, Play and Pick everything
    is above the tab bar at 360x740 (`e2e/smoke.spec.ts`); `tall:` is for phones with
    height to spare. The current tab has its page's tone.
    - Home: the logo with a gear for Settings, the day with the boredom meter in words,
      `Surprise me` beside the deck with the links under it, the ticket as one row,
      `PickUp` as a row to swipe with a bar for games that have `progress`, and the
      streak card. An activity goes under the links.
    - Pick: feelings are white tiles with 40px faces, and
      the other answers pills in 3 columns. The order and `Pick for me` are pinned, in a
      bar with room for two lines, so that it never grows over the last question.
    - Games: the name is a label at the right, the numbers are small boxes, `Restart` and
      `New` are words, and "6 by 6" is written 6×6 (read out in full).
  - Pick is titled "Help me pick", with "Order something to do." as the smaller line under
    it. It numbers its questions. Each is a solid tone panel (`.tone-card`) with radio
    chips; from `lg` up it is a plain panel (`.tone-below-lg`). `Any` comes first and is
    selected by default. A selected chip is sun, bold and tilted, with a check, and
    choosing it moves nothing. It is styled with `:checked`, so it never depends on
    JavaScript. On mobile, `Pick for me` is beside the order on a sticky card, on a solid canvas
    strip that does not cover the last question at the end of the page.
  - Desktop, from `lg` (1024px) up, is a design of its own, never the phone
    layout stretched. Phones do not change with it.
    - Containers are at most 1120px wide (`max-w-280`); Settings is 720px. Use real
      layouts (grids, two columns), not one centred column. A game keeps its board
      in the middle.
    - Controls have a normal size: buttons are 44px high with a 12px radius and
      12px 20px of padding. Only the main action (`primaryActionClasses`) may be a
      large pill. The classes in `src/components/ui.ts` do this.
    - Body text is 16-17px. Every page but the games and Unwind has the
      large title in `pageTitleClasses`.
    - Parts of a page are plain panels (`panelClasses`), with coloured cards in them.
    - Home, from the top: the heading and `BoredomMeter`; the forest panel with
      `Surprise me`, the links and the deck, beside the ticket and `StampCard` (under it
      below `xl`); `PickUp`; `GameShelf`. An activity takes the place of the deck, and
      the buttons never move.
    - Play has a wide ticket, with the level, the streak and today's time on its stub,
      then the games in 3 columns as boxes, coloured only behind their drawing.
    - Pick has a receipt on the right with the answers and `Pick for me`, and the
      activity (`compact`, with its steps folded) under it. They stay in view while they
      are shorter than the questions. Saved has two columns, and History has its list
      beside the title. When empty, both use `EmptyState` beside the title.
    - In a bar of segments the check is inside the segment (`Segment`). The chosen one is
      sun and bold, like an answer on Pick.
    - Nothing is hidden under the sidebar when a page opens (`e2e/desktop.spec.ts`).
  - Never show a selected or pressed state by fill alone. Add a check icon and an
    edge of at least 3:1: `border-edge` on Pick's answers, or the button's
    own solid fill where that is dark enough (Save).
  - Faces come from `MoodFace` and are always decorative: one per mood on Pick,
    and the one on Home's `BoredomMeter`, which is bored until an activity is shown.
    The meter is a joke and says so: never let it claim to measure anything.
  - Animate only transform and opacity, pause when the tab is hidden, and turn
    motion off under `prefers-reduced-motion: reduce`.
  - Keep text at WCAG AA (4.5:1 normal, 3:1 large text) in both themes and on
    every category tone.

## Toy box style

Everything looks like a printed game box: paper, thick ink outlines, hard shadows.

- Colours: page `paper` `#FFF4E2`, cards white, `ink` `#142019`, muted `#4A5650`,
  `forest` `#1F5F4A` for the sidebar and hero, sun `#FFC83D`. Dark: paper `#0E2B22`,
  cards `#15392D`, text `#F3F6F1`. Pastels and forest are the same in both.
- `forest` is also a utility (`lg:forest`) that switches text, edges and focus rings to
  cream. `paper` and `paper-ink` are the page's own colours, also inside it.
- `outline` is the line around cards and every hard shadow. In the dark theme it is
  almost black, so it cannot be a button's edge: that is `edge`, which is light there.
- Outlines are 2.5px, 2px on icon tiles. Shadows have no blur: `shadow-hard-sm` (3px) on
  buttons, `shadow-card` (5px) and `shadow-lift` (7px).
- Radius: cards 20-28px, buttons 12px, icon tiles 10px, chips full. Every button is one of
  the classes in `src/components/ui.ts`.
- Fonts: headings Bricolage Grotesque (`font-display`), text Inter, and Space Mono
  (`font-mono`, bold) for clocks and short uppercase labels.
- Small tilts are fine on cards, tiles and one word of a heading, never on running text
  or form inputs.
- Headings: `text-title` and `text-section`, with `-lg` sizes from `lg` up. One part of a
  page title may be a `Highlight`.
- The ticket (`DailyFeature`) has a dashed line with a punched hole at each end. On Play
  the line goes down from `sm` up, with the stub on the right.
- Trays, tiles, cards and number keys in games have outlines, and larger ones a hard
  shadow. What can be empty or off has an `edge` border, which shows in the dark theme.
- On Unwind the title is on a solid plate, so that lines of light never cross the words.
- Badges are `text-badge` in Space Mono: New (`isNew` in the catalog, only the latest
  game) and Today. They are part of the link's description.
  `StampCard` is this week from Monday to Sunday (`src/lib/week.ts`); days to come are dashed.
  Under the stamps it keeps today's count and the streak in days apart.
- `PickUp` shows games with a move in them (`gamesInProgress`) and the activity saved
  last, at most 3. Without any it is not there, and neither is Continue in the sidebar.
  Pressing a card goes on with it. An activity has Mark done, which adds it to History
  and unsaves it. A game does not: it counts only when it is finished. Both have
  Remove, which unsaves the activity or, after asking, discards the game
  (`discardGame`, which also tells the game's page if Next.js kept it).
- Buttons and cards lift 2px on hover and cover their shadow when pressed.

## Settings

`/settings` is a gear in the header from `sm` up, and at the end of the sidebar.
On phones the tab bar stays at 5
items, and Home and History link to it. All its controls fit a 360x740 screen above the tabs.

- From `sm` up each group is a card and each setting a `SettingsRow`: title and
  description on the left, control on the right. Something that is on or off is a
  `role="switch"`. Deleting has its own "Danger zone" card. On phones it is a plain
  list without the row titles.
- Settings are kept under `unbored:v1:settings`. Read them with `useSettings`, and
  give new fields a default in `sanitizeSettings`.
- The app is light by default. The theme is `data-theme` on `<html>`: `dark`, or
  `device` for Auto, and without it the page is light. The script
  from `themeScript` sets it in the page's head, before anything is drawn. It is the
  one place outside `storage.ts` that reads `localStorage`.
- Dark styles go in `@variant night`, never in `prefers-color-scheme` or `dark:`.

### Backups

`src/lib/backup.ts` makes and checks backup files; `readAllData` and
`replaceAllData` in `storage.ts` read and replace everything at once.

- A new storage key must join `BackupData`, `BACKUP_KEYS` and the test that lists
  every key.
- Backups made by any older version must always restore. New sections go in
  `OPTIONAL` with a default. Raise `BACKUP_VERSION` only when the old format has to
  be converted, and keep `OLD_BACKUP` in the tests as it is.
- A damaged file is refused as a whole and nothing changes. Only a game in progress
  that can no longer be loaded is left out.
- `deleteAllData` removes every key that starts with `unbored:`, so a new key needs
  nothing there.
- After replacing or deleting data, load the page afresh (`openSettingsAfresh`),
  because Next.js keeps pages in memory with the old data.

## Data model (Phase 1)

```ts
type Mood = "bored" | "tired" | "motivated" | "adventurous" | "lonely";
type TimeSlot = 5 | 15 | 30 | 60 | 120; // minutes available
type Social = "alone" | "with-people" | "either";
type Budget = "free" | "low";
type Place = "home" | "outside" | "anywhere";
type Energy = "low" | "medium" | "high";
type Category =
  "create" | "learn" | "move" | "connect" | "explore" | "relax" | "help";

interface Activity {
  id: string; // kebab-case, unique
  title: string; // short, imperative: "Sketch the object closest to you"
  description: string; // one or two sentences
  category: Category;
  moods: Mood[];
  minutes: number; // typical duration
  social: Social;
  budget: Budget;
  place: Place;
  energy: Energy;
  steps: string[]; // 2-4 short imperative steps, each under 80 characters
  tip?: string; // one optional practical tip
  tipIsSafety?: true; // safety advice, shown before accepting
  play?: GameId; // a game: the card says "Play now" and opens it, no timer
}
```

## Content and safety rules for activities

- Every activity must be safe, legal, and doable by most people at home or nearby.
- Free or low-cost only in Phase 1.
- Nothing risky (no heights, traffic, fire, strangers' homes, alcohol, etc.).
- When the mood is **lonely**, prefer `connect` activities (message a friend, call
  family, join a group) over solo ones.
- Never rename or remove an existing activity id: saved items and history store
  these ids.
- Concrete and doable right now: "Write down three things you'd teach a younger
  you", not "Be creative".
- Possible for most people with ordinary things at home.
- No factual claims that could be wrong: no "fun facts", quotes or proverbs typed
  from memory.
- Low-energy and tired options are restful, not chores. Tired activities are never
  high energy.
- Outside activities with a risk (walking, traffic, getting lost) carry a short
  safety tip. Mark safety tips on other activities with `tipIsSafety: true`.
- No duplicates or near-duplicates.
- Keep the set balanced (checked in `src/data/activities.test.ts`): at least 15
  activities per mood, 12 per category and 10 per time slot; every place and
  energy level used; lonely mostly `connect`; most activities free.
- Write in plain, warm English. Say it once and stop: no closing one-liners
  ("Dignity is optional"), slogans, praise or dashes for effect. The same goes for
  every text in the interface.

## Play section and game rules

`/play` lists the games in `src/lib/games/catalog.ts`. Each one lives at
`/play/<id>` and uses the shared `GameLayout`, `LevelControl`, `GameStats`,
`GameTable`, `GameFinish`, `useFirstGame` and `useGameSession` (clock, best results
and finish).

- On the hub each game is a box, covered by a single link, with a small
  drawing of the game from `GamePreview`. The grid has 2 or, from `lg`, 3
  columns and no empty places when it shows all games. Today's puzzle is a feature
  card that fills the first row; with it and the filters, all 6 games fit on a
  360x740 screen.
- The filters are in `src/lib/games/filters.ts` and find a game by its `kinds` and
  `minutes` in the catalog. `Under 5 min` goes by the longest usual time. They are
  `ChoiceChip`s, like the answers on Pick. On touch phones they are one row to swipe
  (`swipe:`); anywhere else they wrap. The choice is not kept.
- A game with a best result has a badge with a check, such as "Best 1:42": what decides
  the best at the hardest level that was finished (`src/lib/games/best.ts`). On phones it
  takes the place of the minutes. Without a best there is nothing.
- The heart on a box is a button of its own, on top of the link. Favourites are page
  ids under `unbored:v1:favourite-games`; ids that are not in the catalog are kept
  but not shown.
- Game logic is pure, in `src/lib/games/`, with tests for every rule. Randomness
  is passed in, so tests can repeat a game.
- Every generated puzzle must be solvable, with a test that proves it.
- Every game works with a keyboard and with touch, from 360px wide.
- The whole board is on the screen as soon as it is dealt, above the tab bar on
  phones (`e2e/game-layout.spec.ts`: 360x740, 375x667, 640x900, 768x1024 and 1440x900). `GameTable`
  is one centred column: the board, its buttons, the best result, and a folded
  "How to play".
- At 360x740 and 375x667 every piece and button of a game is above the tab bar
  without scrolling. At 360x740 that also holds with Netlify's badge; at 375x667
  there is no room for the badge as well. The `short:` variant is for short phones. Never keep an empty line for messages, and
  never let one move the controls: it goes on the board's edge or beside text that
  is already there.
- A game opens straight into play, at the level played last (`unbored:v1:game-levels`)
  or its easiest. Opening a page never takes focus. `LevelControl` sits above the
  board, and stays above the result. Another level starts a new game, and asks first
  when a move has been made.
- Restart starts the same puzzle again, and New puzzle deals another one at the same
  level. Both ask first once a move has been made. The daily puzzle only has Restart.
  So a game keeps what it was dealt, and never needs random numbers after that.
- The clock starts with the first move, in every game: call `session.move(next)`
  with the game after each move, hint or skip. From then on the game is in progress.
- `session.move` also keeps the game in storage (`unbored:v1:current-games`: one
  place per game and one for the daily puzzle, for its own day). Opening the page
  goes on with it, and the clock waits for the next move. It is cleared when the
  game ends or another puzzle is dealt. `src/lib/games/current-games.ts` checks
  everything it loads and ignores what could not be a game in progress: when a
  game's state changes, update its loader there.
- The header is one row from `sm` up (back link, title, time, counts, Restart,
  New puzzle) and
  two on phones.
- Boards use `.game-board`: as large as the page and the room under the header
  allow, at most 640px, and square where the game is. If the header changes
  height, update `--board-top` in `GameLayout`. `--board-extra` leaves room for a
  game's own buttons.
- Pieces and trays share the radius, padding and focus ring in
  `src/components/games/pieces.ts`, and every game ends in a `FinishCard`.
- Levels are called Easy, Medium and Hard. Some ids are older (`normal`,
  `4-harder`, `6-harder`): never change an id, because saved results use it.
- A number and its word never break across lines: use `together` from
  `src/lib/text.ts` in text, or `whitespace-nowrap`. Shared text has plain spaces.
- Original names and designs only. Draw with the app's own icons and colours.
- No new dependencies.
- Deal or generate after a press or in `useFirstGame`, never while rendering
  (server and client must agree).
- Finishing any game adds a history entry with `play` (game, level and result),
  through `useGameSession.complete`, and counts for the streak. Old entries have
  no `play` and must keep loading as they are.
- A Word Scramble round only counts as finished (history, streaks, daily puzzle,
  best result) with at least 3 of 10 words solved: `isFinished` in
  `src/lib/games/records.ts`.
- Every playable game has at least one activity with `play` in
  `src/data/activities.ts`, so Surprise me and Help me pick can suggest it.
- Best results go through `src/lib/storage.ts` under `unbored:v1:games`. Give new
  fields a default in `sanitizeGameRecords`, so older saved data keeps working.
- Word Scramble words are in `src/data/words.ts`: everyday, spelled the same in
  British and American English, no names, slang or upsetting words. If a word's
  letters spell another common word, list both or neither.
- Pixel Picture's drawings are in `src/data/pixel-pictures.ts`. Never type clues:
  they are worked out from the drawing. Every picture must pass the tests for
  solving by logic alone and having one solution, with at most 4 numbers in a clue.
  Never call the game by another name for this kind of puzzle in the UI.
- Touch targets are at least 44px, except for long Word Scramble words and for
  Pixel Picture's squares, which are at least 24px on phones.
- Add each playable game's page to `APP_SHELL_URLS`, so it works offline.

### Daily puzzle

`/daily` plays one puzzle a day on the normal game screens, wrapped in
`DailySessionContext`. Home and Play link to it with the same card,
`DailyFeature`.

- The user's local date ("2026-12-31") is the seed (`src/lib/games/random.ts`),
  and the day of the week picks the game (`DAILY_ROTATION` in `src/lib/daily.ts`).
- Changing a game generator or word list changes daily puzzles, and so does
  changing the seed or the rotation. Avoid it without a reason, and note it in the
  commit message.
- Game screens take random numbers from `session.random`, never `Math.random`,
  for everything that makes the puzzle. Pixel Picture is the exception: its daily
  picture goes through the library in order, week by week (`pictureForDay`), so
  the same one does not come back too soon.
- Read the date only through `useToday`, never while rendering on the server.
- It opens straight into play, at the day's level. An untouched puzzle makes way for
  the next day's at midnight; after the first move it stays.
- Finished days are kept under `unbored:v1:daily` by the puzzle's own date. They
  have their own streak, and also count as a finished game in history, but never
  as a best result.
- Shared text must not give away the answer or anything about the player.

## Phase 1 plan

1. ✅ Project setup: Next.js, Tailwind, Prettier (done)
2. ✅ Types + 30 starter activities in `src/data/activities.ts`; add Vitest and a
   test that checks every activity is valid and ids are unique
3. ✅ Picker logic in `src/lib/picker.ts`: filter by mood/time/social/budget,
   random pick that avoids the last 5 shown, fallback when nothing matches; tests
4. ✅ Home screen with "Surprise me" and "Help me pick" buttons
5. ✅ "Help me pick" form (mood, time, alone/with people, budget)
6. ✅ Activity card: accept / skip / save
7. ✅ Timer for accepted activities (start, pause, finish); tests for timer logic
8. ✅ History + daily streak saved in localStorage; tests for streak logic
9. ✅ Saved activities page
10. ✅ PWA: manifest, icons, works offline
11. ✅ Accessibility pass + Playwright smoke test of the main flow
12. ✅ Deploy to Netlify (connect the GitHub repo; Netlify auto-detects Next.js) and add a README with screenshots and the live link

## Later phases (do not build yet)

- Phase 2: Learn module (quizzes, brain teasers, coding puzzles), Find a Hobby
  quiz, badges
- Phase 3: Accounts, Today's Challenge with shared gallery (Node, PostgreSQL,
  Prisma, Auth.js)
- Phase 4: Together — private friend groups, then live quiz battles (Socket.IO),
  with reporting/blocking/moderation
- Phase 5: AI-personalised suggestions

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
