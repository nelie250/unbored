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

## Current phase: Phase 1 (frontend only, no backend)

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
     All must pass. Fix problems before committing.
4. Make **one git commit per step**, using Conventional Commits
   (e.g. `feat: add activity picker logic`, `test: ...`, `chore: ...`).
5. Never push. The developer pushes after testing.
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
- Accessibility: semantic HTML, real `<button>`s, visible focus styles, labels on
  every form control, colour contrast AA, works with keyboard only.
- Mobile-first layout; looks good from 360px wide up.
- Visual style: bright, playful and uncluttered. A calm neutral page, one yellow
  action, and solid-colour activity cards. Tokens live in
  `src/app/globals.css` (`@theme inline` + light/dark custom properties);
  components use only those tokens, never raw palette colours or hex values.
  - Light "Morning" (default): canvas `#F6F8F4`, ink `#12241C`, muted
    `#4C5F55`, deep green `primary` `#0B6B4B`.
  - Dark "Night" (`prefers-color-scheme: dark`): canvas `#0C1512`, ink
    `#EFF6F1`, muted `#A8BBB1`, mint `primary` `#5FD8A4`.
  - No gradients on controls or text. `action` yellow `#FFC82E` with dark text
    is reserved for `Surprise me` / `Pick for me` and the logo mark; selected
    chips and other solid controls use `primary`.
  - Each category has one solid `tone`, set with `data-tone`. Coloured cards add
    `.tone-card`, which switches the text and button tokens to dark ink in both
    themes.
  - At most one real card per screen: the activity card. Before the first pick,
    Home shows the decorative `ActivityDeck` in its place. Saved and History are
    plain lists with hairline dividers; Saved uses small tone tags. No dashed
    boxes or nested cards.
  - Background: two faint corner glows (`glow-start`, `glow-end`), mostly
    off-screen and never meeting in the middle. Grain and ripples stay faint.
  - Hairline 1px `border-line` borders only; focus rings stay visible.
  - Spacing scale: 4/8/12/16/24/32/48/64px. Type scale: Tailwind `text-xs` to
    `text-8xl`; `text-xs` is for the footer and notices only.
  - One `max-w-2xl` container for nav and content. Nav stays on one row; below
    `sm` the brand shows only its mark. The active link has a small underline.
  - Pick uses plain question sections and even chip grids with no chip alone on
    a row; `Any` is not highlighted by default. On mobile, `Pick for me` is a
    sticky full-width button.
  - Animate only transform and opacity, pause when the tab is hidden, and turn
    motion off under `prefers-reduced-motion: reduce`.
  - Keep text at WCAG AA (4.5:1 normal, 3:1 large text) in both themes and on
    every category tone.

## Data model (Phase 1)

```ts
type Mood = "bored" | "tired" | "motivated" | "adventurous" | "lonely";
type TimeSlot = 5 | 15 | 30 | 60 | 120; // minutes available
type Social = "alone" | "with-people" | "either";
type Budget = "free" | "low";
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
}
```

## Content and safety rules for activities

- Every activity must be safe, legal, and doable by most people at home or nearby.
- Free or low-cost only in Phase 1.
- Nothing risky (no heights, traffic, fire, strangers' homes, alcohol, etc.).
- When the mood is **lonely**, prefer `connect` activities (message a friend, call
  family, join a group) over solo ones.
- Write in plain, warm English.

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
10. PWA: manifest, icons, works offline
11. Accessibility pass + Playwright smoke test of the main flow
12. Deploy to Netlify (connect the GitHub repo; Netlify auto-detects Next.js) and add a README with screenshots and the live link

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
