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
- Visual style: clean, calm "Sunset aurora" hierarchy. Keep the semantic
  palette tokens in `src/app/globals.css` (`@theme inline` + light/dark custom
  properties); components use only those tokens, never raw Tailwind palette
  colours or hex values.
  - Light "Morning" (default): cream base `#FFF7ED`, white surface at ~70%
    opacity, ink `#1C1917`, muted `#57534E`.
  - Dark "Night" (`prefers-color-scheme: dark`): deep plum base `#0F0A1F`,
    surface `#1E1535` at ~70%, ink `#FAF5FF`, muted `#DDD6FE`.
  - One gradient per screen, reserved for the `Surprise me` / `Pick for me`
    action (violet `#7C3AED` to pink `#DB2777`, white text). Every other
    control, logo, nav item, headline, chip, card and icon uses solid colours.
    The Home headline uses solid `text-ink`: white in Night and dark ink in
    Morning so it remains readable in both themes.
  - At most one card per screen: the activity card. Hero, intro text, hints,
    empty states, lists and footer sit directly on the background. No dashed
    boxes, nested cards or gradient card borders.
  - Background uses only two glows: violet in the top-left and pink in the
    bottom-right, mostly off-screen at low opacity so they never overlap in
    the middle. No peach, amber or sky glows; amber is only the small streak
    accent. Keep grain very subtle and click ripples thin and faint.
  - Borders are hairline 1px `border-line`: black at ~8% in Morning and white
    at ~10% in Night. No thick outlines on chips or buttons; focus rings stay
    visible in both themes.
  - Use only the 4/8/12/16/24/32/48/64px spacing scale (Tailwind 1/2/3/4/6/8/
    12/16) and the 12/16/24/48/60/72px type scale (`text-xs`, `text-base`,
    `text-2xl`, `text-5xl`, `text-6xl`, `text-7xl`).
  - Use one `max-w-2xl` container for nav and content. Brand is left, links
    right; the active link is solid text plus a small dot/underline, not a
    gradient pill.
  - Home has a large solid headline, tagline and two actions, with no eyebrow
    or dashed placeholder. A picked activity is the single card with a short
    fade/slide-in, disabled for reduced motion. Pick uses plain question
    sections, 3x2 mood/time grids, one-row people/budget grids, subtle filled
    unselected chips and solid violet selected chips; `Any` is not highlighted
    by default. On mobile, `Pick for me` is a sticky full-width button. Saved
    and History use plain lists, not cards.
  - Animated background layers live in `AmbientBackground` / `globals.css`.
    Animate only transform and opacity, pause when the tab is hidden, and use
    a static two-glow gradient under `prefers-reduced-motion: reduce`.
  - Keep text at WCAG AA (4.5:1 normal, 3:1 large text) in both themes. Night
    muted text (`#DDD6FE`) measures 12.93:1 on the base 70% surface and 11.62:1
    over the two-glow card treatment; Morning muted text measures 7.51:1 and
    7.17:1 respectively. Selected chip text is 5.70:1 on solid violet. Hairline
    borders are decorative and are not relied on for 3:1 UI contrast; focus
    rings and solid control fills provide the accessible boundaries.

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
