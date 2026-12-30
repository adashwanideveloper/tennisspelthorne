# Spelthorne Community Tennis

Membership, trials, classes and booking platform. Parents and players use an app for iPhone and Android. The club uses an Admin Panel in the browser. Both talk to the same Laravel API.

**Status: Milestone 1 is built.** Requirements and build plan: [`instructions/docs`](instructions/docs). Current project state for developers: [`docs/PROJECT_CONTEXT.json`](docs/PROJECT_CONTEXT.json).

| Welcome | Home | Child profile | Add or edit a child |
| --- | --- | --- | --- |
| ![Welcome screen](docs/screenshots/app-welcome.png) | ![Home screen](docs/screenshots/app-home.png) | ![Child profile](docs/screenshots/app-child.png) | ![Child form](docs/screenshots/app-form.png) |

![Admin Panel dashboard](docs/screenshots/admin-dashboard.png)

## 1. Overview and folder structure

| Folder | What it is |
| --- | --- |
| `backend/` | Laravel 13 API on PHP 8.6, database, emails and tests |
| `backend/public/admin/` | The built Admin Panel. Do not edit: it is made from `admin/` |
| `admin/` | Admin Panel source (React, Vite, TypeScript) |
| `mobile/` | iPhone and Android app (Expo SDK 58, React Native, TypeScript) |
| `docs/` | Project context and screenshots |
| `instructions/` | Quotation, PRD and Milestone 1 build plan |

**What works in Milestone 1**

- Parents: register, verify by emailed code, log in, reset a password, edit the profile, accept the terms, unique Parent ID.
- Children: one or more per parent, photo, sport, location, experience, emergency contact, unique Player ID, own login.
- Admin Panel: dashboard, parents, players, coaches, membership plans, sports and locations, app content. Add, edit, search, filter, activate and deactivate.

**Demo logins** (fake people, created by the seeder; the password is `DEMO_PASSWORD` in `backend/.env`, by default `password`)

| Who | Login | Where |
| --- | --- | --- |
| Admin | `admin@example.com` | Admin Panel |
| Parent with two children | `alex.morgan@example.com` | App |
| Child | the Player ID on Mia Morgan's profile | App |
| Deactivated parent (login is refused) | `jamie.walsh@example.com` | App |

> This repository is public, so everyone can read these passwords. Before showing the demo on a public address, set your own `DEMO_PASSWORD` in `backend/.env` and run `php artisan migrate:fresh --seed`.

## 2. Run it with SQLite

You need **PHP 8.6**, **Composer 2** and **Git**. Node 22 or newer is only needed for the app, or to change the Admin Panel. In `php.ini`, switch on: `curl`, `fileinfo`, `gd`, `mbstring`, `openssl`, `pdo_sqlite`, `sqlite3`, `zip` (and `pdo_mysql` for section 3).

```bash
git clone https://github.com/adashwanideveloper/tennisspelthorne.git
cd tennisspelthorne/backend
composer install
```

Copy the settings file. Windows:

```bash
copy .env.example .env
```

Mac or Linux:

```bash
cp .env.example .env
```

Then:

```bash
php artisan key:generate
php artisan migrate --seed
php artisan serve
```

- API check: <http://localhost:8000/api/health> shows `{"status":"ok"}`
- Admin Panel: <http://localhost:8000/admin/>

The repository already contains a filled `backend/database/database.sqlite`, so `migrate --seed` normally has nothing to do. To rebuild the demo data from zero:

```bash
php artisan migrate:fresh --seed
```

Run the tests (they use a separate database in memory):

```bash
php artisan test
```

**Where is the 6-digit code?** By default no email is sent. Each email is written at the end of `backend/storage/logs/laravel.log`: look for `Your code:`. To send real emails, set `MAIL_MAILER=smtp`, `MAIL_HOST`, `MAIL_PORT`, `MAIL_USERNAME`, `MAIL_PASSWORD` and `MAIL_FROM_ADDRESS` in `.env`.

**Change the Admin Panel**

```bash
cd admin
npm install
npm run dev
```

This opens it with live reload while `php artisan serve` runs in another window. When you are done, `npm run build` writes the result to `backend/public/admin`. Commit both.

## 3. Run it with XAMPP and MySQL

XAMPP is used here for MySQL and phpMyAdmin. Its own PHP is often older than 8.6: check with `php -v`. If it is older, install PHP 8.6 from [windows.php.net](https://windows.php.net/download/) and put its folder first in the Windows `Path`.

1. Open the XAMPP Control Panel and start **Apache** and **MySQL**.
2. Open <http://localhost/phpmyadmin>, choose **New**, enter the name `tennisspelthorne`, choose the collation `utf8mb4_unicode_ci` and create the empty database.
3. In the `php.ini` of the PHP you use (`php --ini` shows which one), make sure `extension=pdo_mysql` has no `;` in front.
4. In `backend/.env`:

   ```ini
   DB_CONNECTION=mysql
   DB_HOST=127.0.0.1
   DB_PORT=3306
   DB_DATABASE=tennisspelthorne
   DB_USERNAME=root
   DB_PASSWORD=
   ```

   XAMPP's `root` user has an empty password by default.
5. Fill the database (section 5) and start the project:

   ```bash
   php artisan serve
   ```

The project can be in any folder, not only `htdocs`, because `php artisan serve` runs it. Apache is only needed for phpMyAdmin.

## 4. Connect the app to your laptop

1. Start the backend so other devices can reach it:

   ```bash
   php artisan serve --host=0.0.0.0 --port=8000
   ```

2. Connect the phone and the laptop to the **same WiFi**.
3. Allow port 8000 in Windows Firewall. Run this once in a terminal opened as administrator:

   ```bash
   netsh advfirewall firewall add rule name="Laravel 8000" dir=in action=allow protocol=TCP localport=8000
   ```

4. Start the app:

   ```bash
   cd mobile
   npm install
   npx expo start
   ```

5. Install **Expo Go** on the phone and scan the QR code: with the Camera on iPhone, inside Expo Go on Android. If Expo Go reports another SDK version, update it. If the store does not have the matching version yet, make a development build (`npx eas-cli build --profile development`).

**The API address.** While developing, the app finds it by itself: it uses the laptop that runs `npx expo start`, on port 8000. To set it yourself, copy `mobile/.env.example` to `mobile/.env` and restart `npx expo start`:

```ini
EXPO_PUBLIC_API_URL=http://192.168.1.20:8000/api
```

Find your address with `ipconfig`: it is the **IPv4 Address** of the WiFi adapter. Set `APP_URL` in `backend/.env` to the same host, for example `http://192.168.1.20:8000`. This is the only place the address is set; the code reads it in `mobile/src/config.ts`.

**Plain HTTP.** Phones block `http://` addresses in installed builds. `mobile/app.config.ts` allows them only when `EXPO_PUBLIC_API_URL` starts with `http://` at build time. Release builds should always use an `https://` address.

**iPhone asks to find devices on the local network:** choose Allow, otherwise the app cannot reach the laptop.

**Show the client a public link with ngrok**

```bash
ngrok http 8000
```

Use the `https://` address it shows: `https://…/admin/` for the Admin Panel, and `EXPO_PUBLIC_API_URL=https://…/api` in `mobile/.env`. Set your own `DEMO_PASSWORD` first (section 1).

## 5. Move from SQLite to MySQL

Set the MySQL values from section 3 first.

**Case A: you only need the demo data.** On the empty MySQL database:

```bash
php artisan migrate:fresh --seed
```

**Case B: you want to keep the data that is in SQLite.** Do not use `sqlite3 .dump`: its SQL does not run on MySQL. Use the project's own commands.

1. While `.env` still says `DB_CONNECTION=sqlite`:

   ```bash
   php artisan data:export --name=move
   ```

2. Change `.env` to MySQL, then:

   ```bash
   php artisan config:clear
   php artisan migrate
   php artisan data:import move
   ```

The import checks the number of rows and the links between tables, and undoes everything if something does not match. It stops if the target already has data; `--force` replaces that data. Player photos are files, not database rows: they stay in `backend/storage/app/private`.

> The export and import are tested between two SQLite databases. The first run on MySQL still has to be done on a machine with XAMPP.

## 6. API endpoints

All addresses start with `/api` and answer in JSON. Send `Authorization: Bearer <token>` after login. Lists take `search`, `status`, `page` and `per_page`.

| Who | Method and address | What it does |
| --- | --- | --- |
| Everyone | `GET /health` | Server check |
| | `GET /options` | Sports and locations for the child form |
| | `GET /pages/{terms\|privacy\|about\|contact}` | App texts and contact details |
| | `GET /photos/{player}` | Player photo, only with the signed link from a profile (6 hours) |
| | `POST /auth/register` | New parent; sends a code |
| | `POST /auth/verify`, `/auth/resend-code` | Confirm the email address |
| | `POST /auth/login` | Parent by email, child by Player ID |
| | `POST /auth/forgot-password`, `/auth/reset-password` | New password by code |
| Parent or child | `POST /auth/logout` | End this login |
| | `GET /profile` | Own profile |
| Parent | `PUT /profile` | Change details; a new email needs a code |
| | `POST /profile/verify-email`, `/profile/accept-terms` | Confirm the new email, accept the terms |
| | `PUT /profile/password` | Change password |
| | `GET POST /children`, `GET PUT /children/{id}` | Own children only |
| | `POST DELETE /children/{id}/photo` | Set or remove the photo |
| | `PUT DELETE /children/{id}/login` | Switch the child's login on or off |
| Admin | `POST /admin/login`, `/admin/logout`, `GET /admin/me` | Admin session (12 hours) |
| | `GET /admin/dashboard` | Counts, newest players, ages |
| | `GET POST /admin/parents`, `GET PUT /admin/parents/{id}` | Same for `/admin/players` and `/admin/coaches` |
| | `PATCH /admin/{parents\|players\|coaches\|plans}/{id}/status` | Activate or deactivate |
| | `POST /admin/players/{id}/photo` | Set a photo |
| | `GET POST /admin/plans`, `PUT /admin/plans/{id}` | Membership plans |
| | `GET POST /admin/{sports\|locations}`, `PUT …/{id}` | Choices in the app |
| | `GET /admin/content`, `PUT /admin/content/contact`, `PUT /admin/content/pages/{name}` | App texts |

Errors have a `message`. Form errors (422) also have `errors` for each field. Some have a `code` the app acts on: `email_not_verified`, `account_inactive`, `terms_required`, `too_many_tries`.

## 7. Troubleshooting

| Problem | Solution |
| --- | --- |
| `Your Composer dependencies require a PHP version ">= 8.6"` | `php -v` shows an older PHP. Put PHP 8.6 first in `Path` and open a new terminal. |
| `could not find driver` | Switch on `pdo_sqlite` or `pdo_mysql` in the `php.ini` that `php --ini` shows. |
| `No application encryption key` | `php artisan key:generate` |
| Changes in `.env` do nothing | `php artisan config:clear`, then restart `php artisan serve`. For the app, restart `npx expo start`. |
| `git pull` complains about `database.sqlite` | Using the app changed your copy. Throw your local data away with `git restore backend/database/database.sqlite`, then pull. |
| `SQLSTATE[HY000] [2002]` | MySQL is not started in XAMPP, or the port is not 3306. |
| App says it cannot reach the club | Open `http://<LAPTOP-IP>:8000/api/health` in the phone's browser. If that fails: same WiFi, `--host=0.0.0.0`, firewall. |
| Works on WiFi at home but not elsewhere | Guest networks often block devices from each other. Use a phone hotspot or ngrok. |
| No code in the inbox | See "Where is the 6-digit code?" in section 2. |
| "Too many tries" | Wait one minute, or `php artisan cache:clear` while developing. |
| Admin Panel shows an old version | `npm run build` in `admin/`, then reload the page. |
| Photo upload is refused | Switch on `gd`. Set `upload_max_filesize = 10M` and `post_max_size = 12M` in `php.ini`. |

**Going live.** Production passwords and keys go only in the server's `.env`, never in this repository. On the server set `APP_ENV=production`, `APP_DEBUG=false`, an `https://` `APP_URL`, `CORS_ALLOWED_ORIGINS` and the mail settings, run `php artisan migrate --force`, and create the first Admin with `php artisan admin:create`. Demo data is never seeded in production.
