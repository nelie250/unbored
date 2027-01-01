# Unbored

**Stop scrolling, start something.** Unbored gives you one small, real thing to do when you are bored. There is no sign-up, and it works offline.

**[Open Unbored](https://unbored-nelie.netlify.app/)**

![Unbored home page with the Surprise me and Help me pick buttons](docs/images/home.png)

## Features

- **Surprise me:** get a random activity straight away. It avoids the last five you saw.
- **Help me pick:** choose your mood, how much time you have, who you are with and your budget. If nothing fits every answer, it shows the closest match.
- **Do it, skip it or save it:** start a countdown you can pause, ask for another idea, or keep one for later.
- **Unwind:** a calming mandala of light that breathes with you. Paint on it with your mouse or finger, and turn on soft sound if you like.
- **Play:** small games for a short break. Memory Match, Tile Slide, Word Scramble, Mini Sudoku, Goodnight Windows and Pixel Picture, each with a choice of levels and your best result for each one. Filter them by kind or length, and keep your favourites together.
- **Daily puzzle:** one puzzle a day, the same for everyone, with its own streak and a result you can share without spoilers.
- **History and daily streak:** see which activities and games you have finished, and how many days in a row you have been active.
- **Works offline:** you can install it like an app and use it without a connection.
- **Private:** your saved activities, history and streak stay in your own browser. You can download a backup and restore it on another device, or delete everything at once.
- **Easy on the eyes:** light and dark themes, chosen by you or your device, and less movement if your device asks for reduced motion.

There are 138 activities so far, all free or low-cost, across seven categories: create, learn, move, connect, explore, relax and help.

| A suggested activity                                                                                             | Help me pick                                                             |
| ---------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------ |
| ![An activity card with its steps, a safety tip and buttons to start, skip or save it](docs/images/activity.png) | ![The Help me pick form with mood and time chosen](docs/images/pick.png) |

| Home on a phone                                                                                                                                              | Play on a phone                                                                                                                         |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------- |
| <img src="docs/images/home-phone.png" alt="Home on a phone, with three cards to open, today's puzzle, a game to go on with and the streak card" width="300"> | <img src="docs/images/play-phone.png" alt="The games on a phone, with the best result on the ones that have been finished" width="300"> |

## Built with

- [Next.js](https://nextjs.org) (App Router), React and TypeScript
- Tailwind CSS
- Vitest and React Testing Library, plus Playwright for tests in a real browser
- A service worker for offline use, and `localStorage` for saved data

There is no backend.

## Run it locally

You need Node.js 20.9 or newer.

```bash
git clone https://github.com/nelie250/unbored.git
cd unbored
npm install
npm run dev
```

Open <http://localhost:3000>.

Offline mode only works in the production version:

```bash
npm run build
npm start
```

| Command              | What it does                                |
| -------------------- | ------------------------------------------- |
| `npm test`           | Run all the tests once                      |
| `npm run test:watch` | Run the tests again as you edit             |
| `npm run test:e2e`   | Build the app and test it in a real browser |
| `npm run lint`       | Check the code with ESLint                  |
| `npm run format`     | Format the code with Prettier               |

Before the first `npm run test:e2e`, run `npx playwright install chromium` once.

## Code layout

| Folder           | What is in it                                                                  |
| ---------------- | ------------------------------------------------------------------------------ |
| `src/app`        | Pages                                                                          |
| `src/components` | Interface components                                                           |
| `src/hooks`      | React hooks for the timer, history and saved activities                        |
| `src/lib`        | The main logic, such as picking, streaks and storage, kept separate from React |
| `src/data`       | The list of activities                                                         |
| `e2e`            | Playwright tests of the main flows                                             |
| `src/types`      | Shared TypeScript types                                                        |

To add an activity, add an entry to `src/data/activities.ts` and run `npm test`. The tests check that every activity is valid and has its own ID.

## Next steps

- More small games in Play
