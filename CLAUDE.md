# Instructions for every session

**Before anything else, read `docs/PROJECT_CONTEXT.json` and `README.md`.** They hold the decisions, the current state and the open questions.

This is the branch **`nodejs`**: Next.js and MongoDB. The owner does not want to continue with PHP. Milestone 1 is finished here, and the later milestones follow step by step. The branch `main` holds the finished PHP version of all milestones: it shows how each part has to look and work (`git show main:backend/…`).

## Rules

- **Git:** work on `nodejs`, in small commits, and push at the end of every task. Do not change `main` and do not merge unless the owner asks. Commit messages describe the change and do not mention AI tools.
- **Database:** while developing, use only a MongoDB on the same machine. Never connect to the owner's Atlas or any other remote database.
- **Data:** fake demo data only (`@example.com`, mobiles 07700 900000 to 900999). Never ask for or store real client data or real credentials.
- **Secrets:** never commit `.env.local` or any `.env`. Production credentials go only in the server's `.env.local`.
- **Scope:** build only what is in the quotation, the PRD (`instructions/docs/01-PRD.docx`) or a later request of the owner. Ask before adding anything else.
- **Folders:** everything that runs on the domain stays inside `backend/`, so going live means uploading that folder only.
- **Same look, same API:** a part that moves over from `main` keeps its design, its texts, its addresses and its answers. The app must work with both servers. What the server cannot do yet is hidden in the app through `FEATURES` in `backend/src/server/views.ts` and `useFeatures()` in `mobile/src/lib`.
- **API routes:** make every route with `open`, `app` or `admin` from `src/server/http.ts`. They check the login, the role and the limits. A new Admin route names its section, and gets a test for a role without it. Check all input with the rules in `src/server/rules.ts`, and answer only with the functions in `src/server/views.ts`.
- **MongoDB:** models are in `src/server/models`, with a number as `_id` from `counters`. There are no transactions, because a MongoDB on a laptop has none: change one document in one step, with the condition in the filter. Uniqueness is an index, not a check before. New indexes are made by `npm run setup`.
- **Seeder:** `seed/club.ts` also runs on the live server and only fills in what is missing. Demo people belong in `seed/demo.ts`. Both must be safe to run again, and quick with a database that is far away.
- **Settings:** a new setting goes into `backend/.env.example` with a comment, and into the README table. The server must start without it.
- **Commands** in `backend/scripts` speak plain words: say what was done, and what to do when it failed (`databaseProblem` in `src/server/db.ts`). They must also work on Windows.
- **Design:** flat colours only, no gradients. Everything must look modern and stay simple: white pages, rounded cards, one main button per screen. Colours live in `backend/src/app/(site)/site.css`, `backend/src/app/admin/styles.css`, `mobile/src/global.css` and `mobile/src/theme.ts`; keep them in step.
- **Name and logo:** only in `backend/brand`. Run `npm run brand` after a change; never edit `mobile/brand.json` or the made pictures.
- **Every screen size:** look at each changed page at 320, 390, 768, 1024 and 1360 px. Nothing may be wider than the screen, cut off, or break inside a word. Keep things compact: no tall cards for two lines of text, no tiny text, and a contrast of at least 4.5 to 1 between a text and its background.
- **Safari:** most visitors have an iPhone, so try changed pages in WebKit too. On Ubuntu, `apt-get install webkit2gtk-driver xvfb` gives its engine with a WebDriver. `mobile/.maestro/browser.mjs` does it in the real Safari of a simulated iPhone, through the workflow `app-screens.yml`.
- **Admin Panel:** long lists use `PagedTable` or `Table` from `src/admin/list.tsx`, short ones `ul.rows`. A new section goes into `src/shared/sections.ts` and `src/admin/menu.ts`. Pages hide what the role may not change with `may(section, true)`. Drop-downs load `/admin/choices`, because a role may not see the list behind them.
- **Free sessions:** only new players book them, and only on the website. Registered people use the app, and the Admin Panel does not book or register anyone for a free session. This is the owner's decision.
- **Deleting people:** only through `deleteFamily` in `src/server/accounts.ts`. Everything new that belongs to a family must disappear with it.
- **App parts:** use HeroUI Native through the wrappers in `mobile/src/components` (`Button`, `Field`, `Rows`, `Toast`…), style with Tailwind class names (Uniwind), and add icons only to `mobile/src/icons.ts`. Do not install `@lodev09/react-native-true-sheet` (needed by HeroUI's BottomSheet and Select): it does not run in Expo Go, which the owner uses.
- **App screens** load data with `useLoad`; never work out places, prices or permissions in the app. New screens go into the right `Stack.Protected` group in `mobile/src/app/_layout.tsx`, take their edges from `useLayout`, and use `Screen wide` with `Columns` or `Grid` where two columns fit on a tablet.
- **App packages:** install with `npx expo install` in `mobile/`. Expo changes with every SDK, so check the docs for the installed version. `react-native-worklets`, `react-native-reanimated` and `react-native-gesture-handler` are only in `package.json` to hold them at the versions Expo expects; newer ones break the Android build.
- **Privacy:** no advertising, analytics or new permissions.
- **Next.js:** this version differs from older ones. Read the guide in `backend/node_modules/next/dist/docs/` before using a part for the first time.

## Before you finish a task

1. In `backend/`: `npm test`, `npm run typecheck` and `npm run build`. In `mobile/`: `npx tsc --noEmit`. (For the parts you changed.)
2. Update the check marks in `client.md`, `docs/PROJECT_CONTEXT.json` (state, decisions, todo, history) and `README.md` (anything a developer would do differently now, and the endpoint list).
3. Check `git status`: no settings file may be listed. Commit and push.
