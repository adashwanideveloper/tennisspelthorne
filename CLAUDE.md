# Instructions for every session

**Before anything else, read `docs/PROJECT_CONTEXT.json` and `README.md`.** They hold the decisions, the current state and the open questions.

## Rules

- **Database:** SQLite only while developing. Never connect to an external or remote database.
- **Data:** fake demo data only (`@example.com`, mobiles 07700 900000 to 900999). Never ask for or store real client data or real credentials.
- **Secrets:** never commit `.env`. Production credentials go only in the server's `.env`.
- **Scope:** build only what is in the quotation and the PRD (`instructions/docs/01-PRD.docx`). Ask before adding anything else.
- **Git:** work on `main`, in small commits, and push at the end of every task. No separate branches unless the owner asks. Commit messages describe the change and do not mention AI tools.
- **Database snapshot:** `backend/database/database.sqlite` and `tennisspelthorne.sql` (the same data for MySQL) are tracked. After changing a migration or the seeder, run `composer snapshot` in `backend/` with `DB_CONNECTION=sqlite` and commit both.
- **Migrations must also work on the MySQL in XAMPP:** use `dateTime`, not `timestamp`, for dates that are not nullable.
- **Settings:** a new setting goes into `.env.example` with a comment, and into the README table.
- **Design:** flat colours only, no gradients. Colours and fonts live in `mobile/src/theme.ts` and at the top of `admin/src/styles.css`; keep both in step.
- **Admin Panel:** after changing `admin/`, run `npm run build` and commit `backend/public/admin` too.
- **App:** install packages with `npx expo install` in `mobile/`. Expo changes with every SDK, so check the docs for the installed version.

## Before you finish a task

1. `php artisan test` and `vendor/bin/pint` in `backend/`; `npm run build` in `admin/`; `npx tsc --noEmit` in `mobile/` (for the parts you changed).
2. Update `docs/PROJECT_CONTEXT.json` (state, decisions, todo, history) and `README.md` (anything a developer would do differently now).
3. Check `git status`: `database.sqlite` and `tennisspelthorne.sql` tracked, `.env` not listed. Commit and push.
