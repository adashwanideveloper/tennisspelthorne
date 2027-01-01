# Instructions for every session

**Before anything else, read `docs/PROJECT_CONTEXT.json` and `README.md`.** They hold the decisions, the current state and the open questions.

## Rules

- **Database:** SQLite only while developing. Never connect to an external or remote database.
- **Data:** fake demo data only (`@example.com`, mobiles 07700 900000 to 900999). Never ask for or store real client data or real credentials.
- **Secrets:** never commit `.env`. Production credentials go only in the server's `.env`.
- **Scope:** build only what is in the quotation, the PRD (`instructions/docs/01-PRD.docx`) or a later request of the owner. Ask before adding anything else.
- **Folders:** everything that runs on the domain stays inside `backend/`, so going live means uploading that folder only.
- **Git:** work on `main`, in small commits, and push at the end of every task. No separate branches unless the owner asks. Commit messages describe the change and do not mention AI tools.
- **Database snapshot:** `backend/database/database.sqlite` and `tennisspelthorne.sql` (the same data for MySQL) are tracked. After changing a migration or the seeder, run `composer snapshot` in `backend/` with `DB_CONNECTION=sqlite` and commit both.
- **Migrations must also work on the MySQL in XAMPP:** use `dateTime`, not `timestamp`, for dates that are not nullable.
- **Settings:** a new setting goes into `.env.example` with a comment, and into the README table.
- **Design:** flat colours only, no gradients. The app must look modern and stay simple: white pages, soft filled fields, rounded cards, one main button per screen. Colours live in `backend/public/site/site.css`, `backend/admin/src/styles.css`, `mobile/src/global.css` and `mobile/src/theme.ts`; keep them in step.
- **Name and logo:** only in `backend/resources/brand`. Run `composer brand` after a change; never edit `mobile/brand.json` or the made pictures.
- **Every screen size:** look at each changed page at 320, 390, 768, 1024 and 1360 px. Nothing may be wider than the screen, cut off, or break inside a word. Keep things compact: no tall cards for two lines of text, no tiny text, and a contrast of at least 4.5 to 1 between a text and its background.
- **Admin Panel:** after changing `backend/admin/`, run `npm run build` and commit `backend/public/admin` too. Long lists use `PagedTable` or `Table` from `components/list.tsx` (`room: 'some'` or `'much'` for columns that may go on small screens), short ones `ul.rows`.
- **Roles:** every new Admin route needs `may:<section>` in `routes/api.php`, and a test for a role without it. A new section goes into `App\Enums\Section`, `admin/src/access.tsx` and `admin/src/menu.ts`. Pages hide what the role may not change with `may(section, true)`. Drop-downs load `/admin/choices`, because a role may not see the list behind them.
- **Free sessions:** only new players book them, and only on the website. Registered people use the app, and the Admin Panel does not book or register anyone for a free session. This is the owner's decision.
- **Texts and plans:** `ClubSeeder` also runs on the live server and only fills in what is missing. Demo people belong in `DatabaseSeeder`.
- **App parts:** use HeroUI Native through the wrappers in `mobile/src/components` (`Button`, `Field`, `Rows`, `Toast`…), style with Tailwind class names (Uniwind), and add icons only to `mobile/src/icons.ts`. Do not install `@lodev09/react-native-true-sheet` (needed by HeroUI's BottomSheet and Select): it does not run in Expo Go, which the owner uses.
- **App screens** load data with `useLoad` and change bookings only through the API; never work out places, prices or permissions in the app. New screens go into the right `Stack.Protected` group in `mobile/src/app/_layout.tsx`, take their edges from `useLayout`, and use `Screen wide` with `Columns` or `Grid` where two columns fit on a tablet.
- **Seats:** only `App\Services\Bookings` may change `seats_taken` or create bookings.
- **Money and memberships:** only `App\Services\Payments` may change the status of a payment and only `App\Services\Memberships` a membership. A player's stage follows from them; nobody sets it by hand.
- **Outside services** (Stripe, Google, Apple, Twilio, Expo) are optional: without keys the button or function is not there, and nothing breaks. Tests use `Http::fake` or the pretend Stripe, never the real service.
- **Deleting people:** only `App\Services\AccountDeletion`. It ends card payments first, and keeps payment records with the parent's name only. Everything new that belongs to a family must disappear with it.
- **Live server:** `backend/deploy/` and `php artisan club:check`. A new setting that is needed there goes into both. New files of families belong in `storage/app/private`, because `App\Services\Backups` saves that folder.
- **Stores:** no advertising, analytics or new permissions without updating `store/LISTING.md` and the privacy policy.
- **Payment pages in the app** open through `mobile/src/lib/pay.ts`. The result is always read from the server, never from the link that opened the app.
- **App:** install packages with `npx expo install` in `mobile/`. Expo changes with every SDK, so check the docs for the installed version. `react-native-worklets`, `react-native-reanimated` and `react-native-gesture-handler` are only in `package.json` to hold them at the versions Expo expects; newer ones break the Android build.

## Before you finish a task

1. `php artisan test` and `vendor/bin/pint` in `backend/`; `npm run build` in `backend/admin/`; `npx tsc --noEmit` in `mobile/` (for the parts you changed).
2. Update the check marks in `client.md`, `docs/PROJECT_CONTEXT.json` (state, decisions, todo, history) and `README.md` (anything a developer would do differently now, and the endpoint list). `docs/WEBSITE-FORMS.md`, `docs/GO-LIVE.md`, `docs/APP-STORES.md` and `docs/handover` when the forms, the keys, the store builds or the Admin Panel change.
3. Check `git status`: `database.sqlite` and `tennisspelthorne.sql` tracked, `.env` not listed. Commit and push.
