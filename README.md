# Spelthorne Community Tennis

Membership, trials, classes and booking platform. It has a public website, an app for iPhone and Android, and an Admin Panel. All three use the same Laravel backend.

- What is achieved and what is not: [`client.md`](client.md)
- Install the test app on a phone: [`install_app_guide.md`](install_app_guide.md)
- Requirements and build plan: [`instructions/docs`](instructions/docs)
- Put the forms on another website: [`docs/WEBSITE-FORMS.md`](docs/WEBSITE-FORMS.md)
- Accounts and keys for going live: [`docs/GO-LIVE.md`](docs/GO-LIVE.md)
- Google Play and App Store: [`docs/APP-STORES.md`](docs/APP-STORES.md), with texts and pictures in [`store`](store/LISTING.md)
- For the client's team: Admin guide, security and backup plan, go-live checklist in [`docs/handover`](docs/handover)
- Project state for developers: [`docs/PROJECT_CONTEXT.json`](docs/PROJECT_CONTEXT.json)

## Download the latest app

These links always give the newest build.

| Phone | Direct download | How to open it |
| --- | --- | --- |
| **Android** | [**Download APK**](https://github.com/adashwanideveloper/tennisspelthorne/releases/download/test-app/spelthorne-tennis-android.apk) | Open the file on the phone and choose **Install** |
| **iPhone, in the browser** | [**Download simulator ZIP**](https://github.com/adashwanideveloper/tennisspelthorne/releases/download/test-app/spelthorne-tennis-iphone-simulator.zip) | Upload it to [Appetize](https://appetize.io), no iPhone needed |
| **iPhone, on the phone** | [**Download IPA**](https://github.com/adashwanideveloper/tennisspelthorne/releases/download/test-app/spelthorne-tennis-iphone-unsigned.ipa) | Install it with [Sideloadly](https://sideloadly.io) and an Apple ID. Apple does not allow a direct install |

On first start, tap **Test version: enter server address** and type the address of your backend. Every step is in [`install_app_guide.md`](install_app_guide.md).

The links work without a login only while this repository is public.

## Screens

| Welcome | Home | Child profile |
| --- | --- | --- |
| ![Welcome screen](docs/screenshots/app-welcome.jpg) | ![Home screen](docs/screenshots/app-home.png) | ![Child profile](docs/screenshots/app-child.png) |

| Find a trial or class | Booking | Result and offer |
| --- | --- | --- |
| ![Three-week calendar](docs/screenshots/app-book.png) | ![Booking ticket](docs/screenshots/app-ticket.png) | ![Trial result and membership offer](docs/screenshots/app-offer.png) |

| Memberships | Buy a plan | Payment |
| --- | --- | --- |
| ![Memberships of the family](docs/screenshots/app-membership.png) | ![Plan, class and first day](docs/screenshots/app-buy.png) | ![Result of a payment](docs/screenshots/app-paid.png) |

| Coach: sessions | Coach: trial result | Add a child |
| --- | --- | --- |
| ![Sessions of a coach](docs/screenshots/app-coach.png) | ![Assessment form](docs/screenshots/app-coach-result.png) | ![Child form](docs/screenshots/app-form.png) |

![Website](docs/screenshots/website.jpg)

![Admin Panel dashboard](docs/screenshots/admin-dashboard.png)

![Calendar with classes and trials](docs/screenshots/admin-calendar.png)

![Users of the Admin Panel](docs/screenshots/admin-team.png)

![What a role can see and change](docs/screenshots/admin-role.png)

![A player's journey from trial to membership](docs/screenshots/admin-journey.png)

![Reports](docs/screenshots/admin-reports.png)

![Payments](docs/screenshots/admin-payments.png)

The website and the Admin Panel on a phone:

| Website | Book a free session | Admin Panel | Its menu | Its lists |
| --- | --- | --- | --- | --- |
| ![Website on a phone](docs/screenshots/phone-website.jpg) | ![Booking on a phone](docs/screenshots/phone-book.png) | ![Dashboard on a phone](docs/screenshots/phone-dashboard.png) | ![Menu on a phone](docs/screenshots/phone-menu.png) | ![Players on a phone](docs/screenshots/phone-players.png) |

## 1. Overview and folder structure

| Folder | What it is |
| --- | --- |
| `backend/` | **Everything that runs on your domain.** Laravel 13 on PHP 8.6: website, API, Admin Panel, database, emails, tests |
| `backend/resources/views/site/` | Pages of the website. Its design is in `backend/public/site/` |
| `backend/admin/` | Admin Panel source (React, Vite, TypeScript) |
| `backend/public/admin/` | The built Admin Panel. Do not edit: it is made from `backend/admin/` |
| `backend/resources/brand/` | Name and logo of the whole project |
| `mobile/` | iPhone and Android app (Expo SDK 58, React Native, TypeScript). Ready-made parts from [HeroUI Native](https://heroui.com), styled with Tailwind classes (Uniwind), Lucide icons, Figtree typeface |
| `.github/workflows/` | `build-app.yml` builds the Android and iPhone app. `app-screens.yml` tries the newest build on a simulated iPhone and Android phone and takes pictures; start it by hand under **Actions**. `build-store.yml` makes the signed files for the stores. `test-server.yml` tries the server set-up |
| `backend/deploy/` | Set-up and update of the live server |
| `store/` | Pictures, texts and answers for Google Play and the App Store |
| `docs/` | Guides for the website forms, going live and the stores, papers for the handover, project context, screenshots |
| `instructions/` | Quotation, PRD and Milestone 1 build plan |

**What works**

- Website: home, a free session for new players, the timetable of the classes, group coaching, memberships with their own sign-up pages, about, contact, terms, privacy policy, refunds, how to delete an account.
- Who does what where: **new players** book their free session on the website, which also makes their account. **Registered families, players and coaches** log in to the app. **Only the team of the club** logs in to the Admin Panel.
- Parents: register, verify by emailed code, log in with a password, a code, Google or Apple, reset a password, edit the profile, accept the terms, unique Parent ID, delete the account.
- Children: one or more per parent, photo, sport, location, experience, emergency contact, unique Player ID, own login.
- Trials and classes: a three-week calendar with free places, search by location, sport and time, only sessions for the child's age, booking with a Booking ID, cancel, move to another date.
- The journey: registered, provisional member after booking a trial, then a membership offer or "journey closed" after the coach's result, and an active member as soon as the plan is paid.
- Memberships: Membership ID, class and coach, buy, renew, change, cancel, reminders before the end, and an end when nobody pays. Cards that renew by themselves with Stripe.
- Payments: by card in the app and on the website, or at the club. Payment history and receipts for families, payment requests and refunds for the Admin.
- Coaches in the app: own sessions, attendance, trial results with points, remarks and files (photo, video, PDF, Word).
- Messages in the app and by email: booking, reminder, change, cancellation, trial result, payment, renewal. Announcements and banners from the club.
- Forms for other websites: free session, free session request and membership, as a link, as embed code or through the API with a key.
- Admin Panel: dashboard, reports with charts and Excel or CSV export, calendar, classes and trials, bookings, trial results, parents, players, coaches, members, payments, plans, sign-ups from the website, enquiries, import of up to 5,000 members, banners and messages, keys for other websites, sports and locations, website and app texts.
- Team and roles: the Admin makes roles, chooses for each part of the Admin Panel between no access, see, and change, and gives people a login with a role. The menu shows only what the role includes, and the server checks it again.

**Demo logins** (fake people, created by the seeder; the password is `DEMO_PASSWORD` in `backend/.env`, by default `password`. The Admin has their own: `DEMO_ADMIN_EMAIL` and `DEMO_ADMIN_PASSWORD`)

| Who | Login | Where |
| --- | --- | --- |
| Admin, sees everything | `dev.ashwanitiwari@gmail.com`, password `123456789` | Admin Panel |
| Role "Front desk" | `nina.hart@example.com` | Admin Panel |
| Role "Website editor" | `tom.blake@example.com` | Admin Panel |
| Parent with two children | `alex.morgan@example.com` | App |
| Parent with a membership offer | `taylor.evans@example.com` | App |
| Parent whose membership ends soon | `chris.nguyen@example.com` | App |
| Player with an overdue payment | `dana.hughes@example.com` | App |
| Family with an ended membership | `lena.kowalski@example.com` | App |
| Family with a trial to pay | `priya.shah@example.com` | App |
| Coach with a result to write | `rachel.stone@example.com` | App |
| Child | `PLY-000020` (Mia Morgan) | App |
| Deactivated parent (login is refused) | `jamie.walsh@example.com` | App |

> Before showing the demo on a public address, set your own `DEMO_PASSWORD` and `DEMO_ADMIN_PASSWORD` in `backend/.env` and run `php artisan migrate:fresh --seed`. Anyone who opens this repository can read the default ones.

**How trials and classes work**

- A trial or class has a coach, location, age group, level, number of places, price and booking rules. Weekly ones fill the calendar by themselves, 8 weeks ahead.
- New players book a trial on the website. A registered parent books trials and classes in the app. The Admin adds members to classes, but does not book trials.
- Parents see the next 21 days. How long before the start they can cancel or move is set for each class.
- "First 5 places free, then paid" is set per trial date in the Admin Panel. The demo asks £10 after that, by card or at the club. **Both numbers are examples until the client confirms them.**
- Active members book classes without paying again. An offer is valid for 14 days; the Admin can change the date.
- A plan can have a limit of sessions for each period. The app counts them.
- A class can have a price for players without a membership. Empty = members only.
- The numbers 21 days, 8 weeks and 14 days are in `backend/config/club.php` under `booking`.

**How memberships and payments work**

- A plan can be bought after a passed trial. When the money arrives, the player gets a Membership ID, the chosen weekly class and the status Active Member.
- **Without Stripe keys, paying opens a demo page where no money moves**, so you can show everything. `PAYMENTS_DEMO=false` switches it off, and families then pay at the club. It never works on the live server.
- Plans that do not renew by themselves are "Renewal due" 7 days before the end. After the end, the member keeps the places for 7 days ("Payment overdue"), then the membership ends.
- Cancelling: a card that renews monthly has one full calendar month's notice, as in the refund policy. Other memberships end with the paid time. Until then the family can still change its mind.
- The Admin can enter cash and bank transfers, send a payment request, refund, change and cancel.
- These numbers are in `backend/config/club.php` under `membership`.

**The demo dates get older.** Run `php artisan migrate:fresh --seed` on the day you show the demo, so that the "ends soon" and "overdue" examples are right. It deletes your local data.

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

- Website: <http://localhost:8000>
- Admin Panel: <http://localhost:8000/admin/> with `dev.ashwanitiwari@gmail.com` / `123456789`
- Reminders: run `php artisan schedule:work` in a second window. It sends the reminders for sessions and renewals, and ends memberships that ran out
- API check: <http://localhost:8000/api/health> shows `{"status":"ok"}`

Keep port 8000. Port 8081 belongs to Expo, and the app looks for the backend on 8000.

**Update to the newest version.** In `backend/`, get the new files:

```bash
git pull
```

Git may stop because using the app changed your `database.sqlite`. Then throw your local SQLite data away and pull again:

```bash
git restore database/database.sqlite database/tennisspelthorne.sql
```

Install new packages and add new tables. This works for SQLite and XAMPP, and keeps your data:

```bash
composer run setup
```

For fresh demo data instead, with all demo logins (deletes your local data):

```bash
php artisan migrate:fresh --seed
```

<details>
<summary>Do it by hand instead of using the two setup commands</summary>

1. Run `php --ini`. If it says `Loaded Configuration File: (none)`, copy `php.ini-development` to `php.ini` in your PHP folder.
2. In `php.ini`, remove the `;` in front of `extension_dir = "ext"` and of `extension=` for `curl`, `fileinfo`, `gd`, `mbstring`, `openssl`, `pdo_mysql`, `pdo_sqlite`, `sqlite3` and `zip`. Set `upload_max_filesize = 50M` and `post_max_size = 55M`, because coaches can send videos.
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
| | `STRIPE_SECRET`, `STRIPE_WEBHOOK_SECRET` | Card payments, see section 6. Empty = a demo page where no money moves |
| | `PAYMENTS_DEMO` | `false` = no demo page, families pay at the club |
| | `GOOGLE_…`, `APPLE_CLIENT_ID` | Login with Google and Apple, see [`docs/GO-LIVE.md`](docs/GO-LIVE.md). Empty = no button |
| | `SMS_DRIVER`, `TWILIO_…` | Login codes by text message. `log` writes them to the log file |
| | `EXPO_PUSH`, `EXPO_ACCESS_TOKEN` | Notifications on phones, see [`docs/GO-LIVE.md`](docs/GO-LIVE.md) |
| | `BACKUP_EVERY`, `BACKUP_KEEP`, `BACKUP_PATH`, `BACKUP_PASSWORD` | Backups on the live server, see section 6 |
| | `DEMO_PASSWORD` | Password of all demo parents, coaches and children |
| | `DEMO_ADMIN_EMAIL`, `DEMO_ADMIN_PASSWORD` | The Admin login of the demo. Not used in production |
| `mobile/.env` | `EXPO_PUBLIC_API_URL` | Empty = finds your laptop by itself. Or the address of the backend, ending in `/api` |

Put real passwords only in `.env`, never in `.env.example`. Everything in `mobile/.env` ends up inside the app, so it must never hold a secret. After a change, restart `php artisan serve` or `npx expo start`.

**Where is the 6-digit code?** With `MAIL_MAILER=log` no email is sent. Each email is written at the end of `backend/storage/logs/laravel.log`: look for `Your code:`. For real emails, set `MAIL_MAILER=smtp` and fill in the other `MAIL_` lines.

> With real emails switched on, the website forms also write to the club's real address. While you test, change it in the Admin Panel under **Website and app texts > Contact details**.

### Useful commands

| In `backend/` | What it does |
| --- | --- |
| `php artisan test` | Run the tests. They never touch your data |
| `php artisan migrate:fresh --seed` | Delete all data in the database you use now and start again with demo data |
| `composer brand` | Make all logos and icons again after a change in `resources/brand` |
| `composer snapshot` | Rebuild `database.sqlite` and `tennisspelthorne.sql` with fresh demo data, before a commit that changes tables. Only with `DB_CONNECTION=sqlite` |

**Change the Admin Panel:** in `backend/admin/`, run `npm install` once, then `npm run dev` while `php artisan serve` runs in another window. When you are done, `npm run build` writes the result to `backend/public/admin`. Commit both.

### Change the name and logo

The website, Admin Panel, emails and app all take them from `backend/resources/brand`:

1. Replace `logo.png` (transparent background, at least 1000 pixels wide) and `icon.png` (the part that stays clear as a small app icon).
2. Change the names in `brand.json`. `app_label` is the text under the app icon, at most about 12 letters.
3. In `backend/`, run:

   ```bash
   composer brand
   ```

4. In `backend/admin/`, run `npm run build`. Commit and push, and GitHub builds the app with the new logo.

New colours: change the values at the top of `backend/public/site/site.css`, `backend/admin/src/styles.css`, `mobile/src/global.css` and `mobile/src/theme.ts`, and the blue in `backend/resources/views/mail/layout.blade.php`. The company name for payments and the links to Instagram, Facebook and court booking are in `backend/config/site.php`.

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

**5. Check it on the phone.** Connect it to the **same WiFi**, open the phone's browser and go to `http://192.168.1.20:8000/api/health`. It has to show `{"status":"ok"}`. If it does not, the app cannot work either: see section 8 first.

**6. Window two: start the app**

```bash
cd mobile
npm install
npx expo start -c
```

`-c` clears the old cache, which is needed after `git pull` brought a new design. To see the app in the browser of your laptop, press `w`.

**7. Open it.** Install **Expo Go** from the App Store or Google Play. Scan the QR code with the Camera on iPhone, or inside Expo Go on Android. On iPhone, choose **Allow** when it asks to find devices on your network.

The app finds the laptop by itself. If it does not, set the address in `mobile/.env` and restart `npx expo start`:

```ini
EXPO_PUBLIC_API_URL=http://192.168.1.20:8000/api
```

If Expo Go reports another SDK version, use the installed test app instead: [`install_app_guide.md`](install_app_guide.md). It does not need step 6.

**Installed builds and plain HTTP.** Phones block `http://` addresses in installed builds. `mobile/app.config.ts` allows them only in test builds, or when `EXPO_PUBLIC_API_URL` starts with `http://` at build time. Release builds should always use `https://`.

**Show the client from anywhere with ngrok**

```bash
ngrok http 8000
```

Use the `https://` address it shows: `https://…` for the website, `https://…/admin/` for the Admin Panel, and type the same address in the test app. Set your own `DEMO_PASSWORD` and `DEMO_ADMIN_PASSWORD` first (section 1).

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

## 6. Website, Stripe and going live

| Address | Page |
| --- | --- |
| `/` | Home |
| `/book`, `/book/{session}` | Free session: choose a date and book it. Only for new players, registered families are sent to the app |
| `/classes` | Timetable of the classes. Members book them in the app |
| `/group-coaching` | Coaching times, and a form for new players who find no date that suits them |
| `/membership`, `/membership/{plan}` | Plans, and the sign-up page of each plan |
| `/about`, `/contact`, `/terms`, `/privacy-policy`, `/refund-policy` | Texts, edited in the Admin Panel |
| `/delete-account` | How a family deletes its account. Google Play asks for this page |
| `/embed/{enquiry\|booking\|membership}` | The forms for other websites, only with a key |
| `/order/{token}`, `/payment/{token}` | Thank-you page and receipt |
| `/product/{plan}` | Old address of a plan, forwards to the new one |

The start texts in `backend/database/content/` come from the club's old website. They are copied into the database once. After that, edit them in the Admin Panel. The links to the App Store and Google Play are there too, under **Website and app texts**. Until they are filled in, the website says that the app is coming soon.

### Switch on card payments

You need no products in Stripe. Name, price and billing period come from the plans in the Admin Panel.

1. In the [Stripe Dashboard](https://dashboard.stripe.com), copy the **test** secret key (`sk_test_…`) into `STRIPE_SECRET` in `backend/.env`.
2. Under **Developers > Webhooks**, add the endpoint `https://YOUR-DOMAIN/stripe/webhook` with these events: `checkout.session.completed`, `checkout.session.async_payment_succeeded`, `checkout.session.async_payment_failed`, `checkout.session.expired`, `invoice.paid`, `invoice.payment_failed`, `customer.subscription.deleted`, `charge.refunded`. Copy its signing secret (`whsec_…`) into `STRIPE_WEBHOOK_SECRET`.
3. Restart the backend, buy a plan with the test card `4242 4242 4242 4242`, any future date and any CVC. It has to show as **Paid** under **Payments**.
4. For real payments, switch Stripe to live mode, and repeat steps 1 and 2 with the live key.

On your laptop, Stripe cannot reach the webhook. Payments are still confirmed, because the thank-you page asks Stripe itself. Later changes, such as a failed renewal, need the webhook.

**For Stripe to approve the domain**, it looks for: what is sold and the price, contact details, terms, privacy policy, refund and cancellation policy, and `https`. The website has these pages. In Stripe, enter the new domain as the business website, and make the business name match `company` in `backend/config/site.php`.

Cancel and change plans in the Admin Panel, not in Stripe: then the family's membership, places and messages change with it. Refund a card payment in the Stripe Dashboard; it updates in the Admin Panel by itself.

### Go live

Only the `backend` folder goes to the server. The easiest way is an empty server (VPS) with **Ubuntu 24.04**: one script sets up everything. GitHub tries this script on an empty Ubuntu server whenever it changes. You can also start the test by hand under **Actions > Test the server set-up**.

1. Point your domain or subdomain to the IP address of the server.
2. Upload `backend` to `/var/www/spelthorne`, without `vendor`, `admin/node_modules`, `.env` and `database/database.sqlite`.
3. On the server, with your own domain and email address:

   ```bash
   sudo bash /var/www/spelthorne/deploy/setup-server.sh app.your-domain.com you@your-domain.com
   ```

   It installs PHP 8.6, Nginx, MariaDB and the firewall, makes an own user for the platform and for its database, writes `.env` with new passwords, sets up HTTPS and the cron job, makes a backup and tries it out.

4. Fill in the email account and the keys in `.env`:

   ```bash
   sudo nano /var/www/spelthorne/.env
   ```

   ```bash
   sudo bash /var/www/spelthorne/deploy/update.sh
   ```

5. Make the first Admin. The same command gives an Admin a new password:

   ```bash
   cd /var/www/spelthorne && sudo -u spelthorne php8.6 artisan admin:create
   ```

6. Ask the server what is still missing, until it says **Ready for real families**:

   ```bash
   cd /var/www/spelthorne && sudo -u spelthorne php8.6 artisan club:check
   ```

7. Switch on what you have accounts for: [`docs/GO-LIVE.md`](docs/GO-LIVE.md). Then the apps: [`docs/APP-STORES.md`](docs/APP-STORES.md).
8. Go through [`docs/handover/03-Go-Live-and-Handover-Checklist.docx`](docs/handover) with the client.

**A new version later:** upload the changed files and run `update.sh`. It makes a backup, updates the tables, and shows a short "back soon" page meanwhile.

The start texts, plans and venues are added by themselves, but never the demo people. Passwords and keys go only in the server's `.env`, never in this repository. **Keep a copy of `APP_KEY` and `BACKUP_PASSWORD` in a password manager.** Without them, nobody can read the medical details or open a backup.

<details>
<summary>Hosting with a control panel instead of an own server</summary>

It needs PHP 8.6 with `zip`, MySQL, Composer and a cron job.

1. Upload `backend` as above, and point the domain to **`backend/public`**, never to `backend` itself. Switch on HTTPS.
2. Copy `.env.example` to `.env` and set `APP_ENV=production`, `APP_DEBUG=false`, `APP_URL=https://YOUR-DOMAIN`, `PAYMENTS_DEMO=false`, `BACKUP_PASSWORD`, the database and `MAIL_…`.
3. In `backend/`, run these one by one:

   ```bash
   composer install --no-dev --optimize-autoloader
   ```

   ```bash
   php artisan key:generate
   ```

   ```bash
   php artisan migrate --seed --force
   ```

4. Add one cron job, with your own path. It sends the reminders, renews and ends memberships, and makes the backups:

   ```bash
   * * * * * cd /path/to/backend && php artisan schedule:run >> /dev/null 2>&1
   ```

5. Allow uploads of 50 MB for the coaches' videos: `backend/public/.user.ini` does it on most hosting.
6. Go on with step 5 above, without `sudo -u spelthorne`.

</details>

### Backups

The server makes a backup every month, week or day (`BACKUP_EVERY`). It is one zip file with the whole database and all photos and files, locked with `BACKUP_PASSWORD`, in `storage/backups` or `BACKUP_PATH`. The last 6 are kept (`BACKUP_KEEP`).

**A backup on the same server does not help when the server breaks.** The quotation promises a second copy, kept by the hosting provider in the UK or EU. Switch on the provider's backup, or point `BACKUP_PATH` to its backup storage.

| In `backend/` | What it does |
| --- | --- |
| `php artisan backup:make` | Make one now |
| `php artisan backup:restore --test` | Try the newest one without changing anything. Do this before going live |
| `php artisan backup:restore` | Put the newest one back. **It replaces all data.** Add a file name to choose another one |

A restored backup also brings back families who deleted their account after it was made. Delete them again.

### Hand over the source code

After the full payment, this makes one file with the code, without the Git history:

```bash
git archive --format=zip --output=spelthorne-tennis-source.zip HEAD
```

The guides for the client's team are in [`docs/handover`](docs/handover).

## 7. API endpoints

All addresses start with `/api` and answer in JSON. Send `Authorization: Bearer <token>` after login. Lists take `search`, `status`, `page` and `per_page`.

| Who | Method and address | What it does |
| --- | --- | --- |
| Everyone | `GET /health` | Server check |
| | `GET /options` | Sports, locations, ways to log in, and whether cards can be used |
| | `GET /plans` | Plans on sale, with what each one includes |
| | `GET /pages/{terms\|privacy\|refunds\|about\|contact\|coaching}` | App texts and contact details |
| | `GET /photos/{player}` | Player photo, only with the signed link from a profile (6 hours) |
| | `POST /auth/register` | New parent; sends a code |
| | `POST /auth/verify`, `/auth/resend-code` | Confirm the email address |
| | `POST /auth/login` | Parent and coach by email, child by Player ID |
| | `POST /auth/forgot-password`, `/auth/reset-password` | New password by code |
| | `POST /auth/login-code`, `/auth/login-with-code` | Log in with a code by email or text message |
| | `POST /auth/login-with-ticket`, `/auth/apple` | Finish the login with Google, log in with Apple |
| Other websites, with a key | `/forms/…` | The three forms, see [`docs/WEBSITE-FORMS.md`](docs/WEBSITE-FORMS.md) |
| Parent, child or coach | `POST /auth/logout` | End this login |
| | `GET /profile` | Own profile |
| | `POST /push-tokens` | This phone wants notifications |
| Parent or child | `GET /overview` | Next bookings, new messages, offers, memberships, open payments, banners |
| | `GET /bookings`, `/bookings/{id}` | Own bookings |
| Parent | `PUT /profile` | Change details; a new email needs a code |
| | `POST /profile/delete` | Delete the family's account for good, with the password |
| | `POST /profile/verify-email`, `/profile/accept-terms` | Confirm the new email, accept the terms |
| | `PUT /profile/password` | Change password |
| | `GET POST /children`, `GET PUT /children/{id}` | Own children only |
| | `POST DELETE /children/{id}/photo` | Set or remove the photo |
| | `PUT DELETE /children/{id}/login` | Switch the child's login on or off |
| | `GET /sessions?kind={trial\|class}&player_id=` | The next three weeks for one child, with places, price and why something cannot be booked |
| | `GET /sessions/{id}?player_id=` | One session |
| | `POST /bookings` | Book: `session_id`, `player_id`, `price_pence` (the price that was shown) |
| | `POST /bookings/{id}/cancel`, `/bookings/{id}/move` | Cancel, or move to another `session_id` |
| | `GET /children/{id}/journey` | Trial, result and membership offer |
| | `GET POST /children/{id}/membership` | The membership and what can be bought; buy or renew: `plan_id`, `programme_id`, `starts_on`, `return_to` |
| | `POST …/membership/change`, `…/cancel`, `…/keep` | Change the plan, cancel, take the cancellation back |
| | `GET /payments`, `/payments/{id}` | Payments; one payment is checked with Stripe |
| | `POST /payments/{id}/pay`, `/bookings/{id}/pay` | Address of the payment page |
| | `GET /notices`, `POST /notices/read` | Messages |
| Coach | `GET /coach/sessions`, `/coach/sessions/{id}` | Own sessions, and who is booked |
| | `PUT /coach/bookings/{id}/attendance` | `present`, `absent`, `cancelled` or empty |
| | `PUT /coach/bookings/{id}/assessment` | Trial result |
| | `POST /coach/bookings/{id}/files`, `DELETE /coach/files/{id}` | Files of a result |
| | `PUT /coach/password` | Change password |
| Admin Panel, see below | `POST /admin/login`, `/admin/logout`, `GET /admin/me`, `PUT /admin/password` | Session (12 hours) with the access of the role, change password |
| | `GET /admin/choices` | Coaches, locations, sports, plans and classes for the drop-downs |
| | `GET /admin/dashboard` | Counts, newest players, ages |
| | `GET POST /admin/parents`, `GET PUT /admin/parents/{id}` | Same for `/admin/players` and `/admin/coaches` |
| | `DELETE /admin/parents/{id}` | Delete a family for good |
| | `PATCH /admin/{parents\|players\|coaches\|plans}/{id}/status` | Activate or deactivate |
| | `POST /admin/players/{id}/photo` | Set a photo |
| | `GET /admin/players/{id}/journey`, `POST …/another-trial`, `PATCH …/offers/{id}` | A player's way to membership |
| | `GET POST /admin/programmes`, `GET PUT …/{id}`, `PATCH …/{id}/status` | Classes and trials |
| | `POST /admin/programmes/{id}/players`, `DELETE …/players/{id}` | Weekly players of a class |
| | `GET /admin/calendar`, `GET PUT …/{session}`, `POST …/{session}/cancel` | Dates in the calendar |
| | `GET POST /admin/bookings`, `POST …/{id}/cancel`, `PUT …/{id}/{attendance\|paid\|assessment}` | Bookings |
| | `GET /admin/assessments` | Trial results |
| | `GET POST /admin/plans`, `PUT /admin/plans/{id}` | Membership plans |
| | `GET /admin/orders`, `GET PUT /admin/orders/{id}` | Membership forms from the website |
| | `GET /admin/memberships`, `GET POST /admin/players/{id}/membership` | Members; one player's membership, give or renew a plan |
| | `PATCH /admin/memberships/{id}`, `POST …/{change\|cancel\|keep}` | Edit, change, cancel |
| | `GET /admin/payments`, `POST …/{id}/{paid\|refund\|cancel}` | Payments |
| | `GET /admin/reports`, `GET /admin/export/{members\|bookings\|payments}` | Reports, Excel and CSV files |
| | `GET POST /admin/imports`, `GET …/template`, `POST …/{id}/{step\|invite\|undo}` | Import of members |
| | `GET POST /admin/banners`, `PUT DELETE …/{id}`, `POST …/{id}/image`, `GET POST /admin/announcements` | Banners and messages |
| | `GET POST /admin/api-keys`, `PUT …/{id}`, `POST …/{id}/{renew\|revoke}` | Keys for other websites |
| | `GET /admin/session-requests`, `PUT …/{id}` | Free session requests |
| | `GET POST /admin/{sports\|locations}`, `PUT …/{id}` | Choices in the app |
| | `GET /admin/content`, `PUT /admin/content/{contact\|app}`, `PUT /admin/content/pages/{name}` | Website and app texts, contact details, links to the stores |
| Only with full access | `GET POST /admin/roles`, `PUT DELETE /admin/roles/{id}` | Roles and what they can see and change |
| | `GET POST /admin/team`, `PUT DELETE /admin/team/{id}`, `PATCH /admin/team/{id}/status` | Users of the Admin Panel |

**Roles.** Every address under `/admin` belongs to a part of the Admin Panel (`App\Enums\Section`, set in `routes/api.php` with `may:`). To read, the role needs "see", for everything else "change". Without it, the answer is 403. Deleting a family, roles and team are only for Admins with full access.

Errors have a `message`. Form errors (422) also have `errors` for each field. Some have a `code` the app acts on: `email_not_verified`, `account_inactive`, `terms_required`, `too_many_tries`, and for bookings `full`, `booked`, `closed`, `cancelled`, `price_changed`, `trial` (the Admin Panel does not book trials).

## 8. Troubleshooting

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
| "You are already registered" on the website | The free session form is only for new players, and this email or mobile has an account. Book in the app. |
| Somebody does not see a page in the Admin Panel | Their role has no access to it. An Admin changes it under **Settings > Team and roles**. |
| "Too many tries" | Wait one minute, or `php artisan cache:clear` while developing. |
| Admin Panel shows an old version | `npm run build` in `backend/admin/`, then reload the page. |
| The payment page says "Demo payment" | `STRIPE_SECRET` is empty in `backend/.env`. Fill it in and restart. |
| No button for Google or Apple | Their settings are empty in `backend/.env`. Apple only shows on iPhones. See [`docs/GO-LIVE.md`](docs/GO-LIVE.md). |
| Everybody's membership has ended in the demo | The demo dates are old: `php artisan migrate:fresh --seed`. |
| Paid at Stripe, but still "Waiting for payment" | Check the endpoint and signing secret under Stripe > Developers > Webhooks. |
| No sessions in the calendar | The demo dates are old: `php artisan migrate:fresh --seed` makes new ones and deletes your data. With real data, check that the class is active under **Classes and trials**. |
| No reminders | `php artisan schedule:work` on the laptop, the cron job on the server. |
| "The backup did not open" | `BACKUP_PASSWORD` is not the one it was made with. |
| Photo or video upload is refused | `php tools/php-setup.php`, then restart `php artisan serve`. |
