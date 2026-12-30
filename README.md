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

> Before showing the demo on a public address, set your own `DEMO_PASSWORD` in `backend/.env` and run `php artisan migrate:fresh --seed`.

## 2. Run it on your laptop (Windows, SQLite)

SQLite is a database in one file, `backend/database/database.sqlite`. It is already filled with demo data, so you do not need XAMPP for this section.

**You need:** PHP 8.6 ([windows.php.net](https://windows.php.net/download/)), [Composer 2](https://getcomposer.org/download/), [Git](https://git-scm.com/downloads) and, for the app, [Node.js 22 or newer](https://nodejs.org/).

**First time only.** Run these one by one:

```bash
git clone https://github.com/adashwanideveloper/tennisspelthorne.git
```

```bash
cd tennisspelthorne/backend
```

A new PHP has everything switched off, even `openssl`, which Composer needs. This switches on what the project uses in your `php.ini` and keeps a backup:

```bash
php tools/php-setup.php
```

This installs the packages, creates both `.env` files with a new app key, and prepares the database:

```bash
composer run setup
```

**Every time:**

```bash
php artisan serve
```

- Admin Panel: <http://localhost:8000/admin/> with `admin@example.com` / `password`
- API check: <http://localhost:8000/api/health> shows `{"status":"ok"}`

<details>
<summary>Do it by hand instead of using the two setup commands</summary>

1. Run `php --ini`. If it says `Loaded Configuration File: (none)`, copy `php.ini-development` to `php.ini` in your PHP folder.
2. In `php.ini`, remove the `;` in front of `extension_dir = "ext"` and of `extension=` for `curl`, `fileinfo`, `gd`, `mbstring`, `openssl`, `pdo_mysql`, `pdo_sqlite`, `sqlite3` and `zip`. Set `upload_max_filesize = 10M` and `post_max_size = 12M`.
3. In `backend`: `composer install`, `copy .env.example .env`, `php artisan key:generate`, `php artisan migrate --seed`.
4. In `mobile`: `copy .env.example .env`.

</details>

### The two .env files

Settings and passwords live in two files on your own computer. Git ignores them, so your real values are never uploaded. Each one is made from the `.env.example` next to it.

| File | Setting | What to put there |
| --- | --- | --- |
| `backend/.env` | `DB_CONNECTION` | `sqlite`, or `mysql` for XAMPP. This is the only line to change to switch |
| | `DB_HOST` to `DB_PASSWORD` | Your MySQL login. The normal XAMPP values are already filled in |
| | `APP_URL` | The address of the backend, for example `http://192.168.1.20:8000` when you test on a phone |
| | `MAIL_…` | Your email account, to send real codes |
| | `DEMO_PASSWORD` | Password of all demo logins |
| `mobile/.env` | `EXPO_PUBLIC_API_URL` | Empty = finds your laptop by itself. Or the address of the backend, ending in `/api` |

Put real passwords only in `.env`, never in `.env.example`. Everything in `mobile/.env` ends up inside the app, so it must never hold a secret. After a change, restart `php artisan serve` or `npx expo start`.

**Where is the 6-digit code?** With `MAIL_MAILER=log` no email is sent. Each email is written at the end of `backend/storage/logs/laravel.log`: look for `Your code:`. For real emails, set `MAIL_MAILER=smtp` and fill in the other `MAIL_` lines.

### Useful commands

| In `backend/` | What it does |
| --- | --- |
| `php artisan test` | Run the tests. They never touch your data |
| `php artisan migrate:fresh --seed` | Delete all data in the database you use now and start again with demo data |
| `composer snapshot` | Rebuild `database.sqlite` and `tennisspelthorne.sql` with fresh demo data, before a commit that changes tables. Only with `DB_CONNECTION=sqlite` |

**Change the Admin Panel:** in `admin/`, run `npm install` once, then `npm run dev` while `php artisan serve` runs in another window. When you are done, `npm run build` writes the result to `backend/public/admin`. Commit both.

## 3. Use MySQL from XAMPP

XAMPP only provides MySQL and phpMyAdmin here. The project can stay in any folder, not only `htdocs`, because `php artisan serve` runs it.

1. Open the XAMPP Control Panel and start **Apache** and **MySQL**. (Apache is only needed for phpMyAdmin.)
2. Check these lines in `backend/.env`. XAMPP's `root` user has no password unless you set one:

   ```ini
   DB_HOST=127.0.0.1
   DB_PORT=3306
   DB_DATABASE=tennisspelthorne
   DB_USERNAME=root
   DB_PASSWORD=
   ```

3. Copy the SQLite data to MySQL. This also creates the database if it does not exist:

   ```bash
   php artisan data:mysql --import
   ```

4. Change one line in `backend/.env`:

   ```ini
   DB_CONNECTION=mysql
   ```

5. Restart `php artisan serve`. You can see the tables at <http://localhost/phpmyadmin>.

To go back to SQLite, set `DB_CONNECTION=sqlite` and restart.

## 4. Test the app on your phone

The phone reaches the backend through your laptop's address on the WiFi. You need two terminal windows.

**1. Find the address of your laptop**

```bash
ipconfig
```

Under **Wireless LAN adapter Wi-Fi**, look for **IPv4 Address**, for example `192.168.1.20`. Use yours wherever this guide shows that number. Ignore adapters named VirtualBox, VMware, WSL or VPN. The address can change after a restart or on another WiFi.

**2. Let the phone through Windows Firewall.** Once, in a terminal opened **as administrator**:

```bash
netsh advfirewall firewall add rule name="Tennis app" dir=in action=allow protocol=TCP localport=8000,8081
```

Port 8000 is the backend and 8081 is Expo.

**3. Set the address in `backend/.env`:**

```ini
APP_URL=http://192.168.1.20:8000
```

**4. Window one: start the backend for the whole WiFi**

```bash
cd backend
php artisan serve --host=0.0.0.0 --port=8000
```

**5. Check it on the phone.** Connect it to the **same WiFi**, open the phone's browser and go to `http://192.168.1.20:8000/api/health`. It has to show `{"status":"ok"}`. If it does not, the app cannot work either: see section 7 first.

**6. Window two: start the app**

```bash
cd mobile
npm install
npx expo start
```

**7. Open it.** Install **Expo Go** from the App Store or Google Play. Scan the QR code with the Camera on iPhone, or inside Expo Go on Android. On iPhone, choose **Allow** when it asks to find devices on your network.

The app finds the laptop by itself. If it does not, set the address in `mobile/.env` and restart `npx expo start`:

```ini
EXPO_PUBLIC_API_URL=http://192.168.1.20:8000/api
```

If Expo Go reports another SDK version, update it. If the store does not have the matching version yet, make a development build: `npx eas-cli build --profile development`.

**Installed builds and plain HTTP.** Phones block `http://` addresses in installed builds. `mobile/app.config.ts` allows them only when `EXPO_PUBLIC_API_URL` starts with `http://` at build time. Release builds should always use `https://`.

**Show the client from anywhere with ngrok**

```bash
ngrok http 8000
```

Use the `https://` address it shows: `https://…/admin/` for the Admin Panel, and `EXPO_PUBLIC_API_URL=https://…/api` in `mobile/.env`. Set your own `DEMO_PASSWORD` first (section 1).

## 5. Convert SQLite to MySQL

The latest data in Git is always in two files with the same content:

| File in `backend/database/` | For |
| --- | --- |
| `database.sqlite` | Running without XAMPP |
| `tennisspelthorne.sql` | Importing into MySQL |

> **Every import replaces all data in the MySQL database.** Anything you added there by hand is gone, so export it in phpMyAdmin first if you need it.

**Way 1: one command.** Do this each time you pull a new version. Start MySQL in XAMPP, then in `backend/`:

```bash
git pull
```

```bash
composer install
```

```bash
php artisan data:mysql --import
```

It makes a new `tennisspelthorne.sql` from your SQLite file and loads it into MySQL. It asks first; add `--force` to skip the question. It only works with the MySQL on your own computer, so it can never replace a live database.

**Way 2: phpMyAdmin.**

1. Open <http://localhost/phpmyadmin>. The first time, choose **New**, enter `tennisspelthorne`, choose `utf8mb4_unicode_ci` and create it.
2. Click the database `tennisspelthorne` on the left, then **Import**.
3. Choose `backend/database/tennisspelthorne.sql` and click **Import** (or **Go**) at the bottom.

If you changed data in SQLite yourself, first run `php artisan data:mysql` to write it to the `.sql` file.

**Only want new tables, and keep your MySQL data?** Do not import. With `DB_CONNECTION=mysql`, run:

```bash
php artisan migrate
```

**Only want fresh demo data in MySQL?** With `DB_CONNECTION=mysql`:

```bash
php artisan migrate:fresh --seed
```

**From MySQL back to SQLite.** With `DB_CONNECTION=mysql`, run `php artisan data:export --name=move`. Change to `DB_CONNECTION=sqlite`, then run `php artisan data:import move --force`.

Do not use `sqlite3 .dump`: its SQL does not run on MySQL. Player photos are files, not database rows. They stay in `backend/storage/app/private` and work with both databases.

> Tested with MariaDB 10.11, the same kind of database as in XAMPP, but not yet on XAMPP itself.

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
| `The openssl extension is required for SSL/TLS protection` | In `backend/`: `php tools/php-setup.php`. If it cannot write the file, open the terminal as administrator. |
| `Failed opening required '…/vendor/autoload.php'` | The packages are not installed yet, usually because Composer stopped with an error. Fix that error, then `composer run setup`. |
| `Your Composer dependencies require a PHP version ">= 8.6"` | `php -v` shows an older PHP. Put PHP 8.6 first in `Path` and open a new terminal. |
| `could not find driver` | `php tools/php-setup.php`, then restart `php artisan serve`. |
| `No application encryption key` | `php artisan key:generate` |
| Changes in `.env` do nothing | `php artisan config:clear`, then restart `php artisan serve`. For the app, restart `npx expo start`. |
| `git pull` complains about `database.sqlite` or `tennisspelthorne.sql` | Using the app changed your copy. To throw your local SQLite data away: `git restore database/database.sqlite database/tennisspelthorne.sql` in `backend/`, then pull. With `DB_CONNECTION=mysql` this does not happen. |
| `SQLSTATE[HY000] [2002]` or "MySQL did not answer" | Start MySQL in XAMPP. If XAMPP shows another port than 3306, set `DB_PORT`. |
| `Access denied for user 'root'` | Your MySQL has a password. Set `DB_PASSWORD` in `backend/.env`. |
| App says it cannot reach the club | Open `http://<LAPTOP-IP>:8000/api/health` in the phone's browser. If that fails: same WiFi, `--host=0.0.0.0`, firewall. |
| Works on WiFi at home but not elsewhere | Guest networks often block devices from each other. Use a phone hotspot or ngrok. |
| No code in the inbox | See "Where is the 6-digit code?" in section 2. |
| "Too many tries" | Wait one minute, or `php artisan cache:clear` while developing. |
| Admin Panel shows an old version | `npm run build` in `admin/`, then reload the page. |
| Photo upload is refused | `php tools/php-setup.php`, then restart `php artisan serve`. |

**Going live.** Production passwords and keys go only in the server's `.env`, never in this repository. On the server set `APP_ENV=production`, `APP_DEBUG=false`, an `https://` `APP_URL`, `CORS_ALLOWED_ORIGINS` and the mail settings, run `php artisan migrate --force`, and create the first Admin with `php artisan admin:create`. Demo data is never seeded in production.
