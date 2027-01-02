# Spelthorne Community Tennis

Membership platform with a public website, an Admin Panel (CRM) and an app for iPhone and Android.

This branch, **`nodejs`**, has the new technology:

| Part | Made with | Folder |
| --- | --- | --- |
| Website, Admin Panel and API: frontend and backend in one | Next.js 16, TypeScript | `backend/` |
| Database | MongoDB, on your computer or online with Atlas | |
| App for iPhone and Android | React Native with Expo | `mobile/` |

**Milestone 1 is finished here**, with the same design as before. Milestones 2 and 3 follow step by step. The PHP version with all milestones stays on the branch [`main`](https://github.com/adashwanideveloper/tennisspelthorne/tree/main).

- What is achieved and what is not: [`client.md`](client.md)
- Install the test app on a phone: [`install_app_guide.md`](install_app_guide.md)
- Requirements and build plan: [`instructions/docs`](instructions/docs)
- Project state for developers: [`docs/PROJECT_CONTEXT.json`](docs/PROJECT_CONTEXT.json)

**Contents:** [1. Start it](#1-start-it-on-your-laptop) · [2. Compass](#2-see-the-data-in-mongodb-compass) · [3. Logins](#3-demo-logins) · [4. Phone](#4-test-the-app-on-your-phone) · [5. Settings and commands](#5-settings-and-commands) · [6. Folders](#6-folders-and-features) · [7. API](#7-api-endpoints) · [8. Go live](#8-go-live) · [9. Problems](#9-problems-and-solutions)

## Download the latest app

These links always give the newest build of this branch.

| Phone | Direct download | How to open it |
| --- | --- | --- |
| **Android** | [**Download APK**](https://github.com/adashwanideveloper/tennisspelthorne/releases/download/test-app-nodejs/spelthorne-tennis-android.apk) | Open the file on the phone and choose **Install** |
| **iPhone, in the browser** | [**Download simulator ZIP**](https://github.com/adashwanideveloper/tennisspelthorne/releases/download/test-app-nodejs/spelthorne-tennis-iphone-simulator.zip) | Upload it to [Appetize](https://appetize.io), no iPhone needed |
| **iPhone, on the phone** | [**Download IPA**](https://github.com/adashwanideveloper/tennisspelthorne/releases/download/test-app-nodejs/spelthorne-tennis-iphone-unsigned.ipa) | Install it with [Sideloadly](https://sideloadly.io) and an Apple ID. Apple does not allow a direct install |

On first start, tap **Test version: enter server address** and type the address of your backend. Every step is in [`install_app_guide.md`](install_app_guide.md). The links work without a login only while this repository is public.

## Screens

The app on an iPhone:

| Welcome | Home | Child profile |
| --- | --- | --- |
| ![Welcome screen](docs/screenshots/app-welcome.jpg) | ![Home screen](docs/screenshots/app-home.png) | ![Child profile](docs/screenshots/app-child.png) |

| Form for a child | Membership plans | Account |
| --- | --- | --- |
| ![Form for a child](docs/screenshots/app-form.png) | ![Membership plans](docs/screenshots/app-membership.png) | ![Account](docs/screenshots/app-account.png) |

The website and the Admin Panel:

![Website](docs/screenshots/website.jpg)

![Dashboard of the Admin Panel](docs/screenshots/admin-dashboard.png)

![Players](docs/screenshots/admin-players.png)

![Membership plans](docs/screenshots/admin-plans.png)

![Roles and what they can see and change](docs/screenshots/admin-role.png)

The website and the Admin Panel on a phone:

| Website | Sign up for a plan | Admin Panel | Its menu | Its lists |
| --- | --- | --- | --- | --- |
| ![Website on a phone](docs/screenshots/phone-website.jpg) | ![Plan on a phone](docs/screenshots/phone-form.png) | ![Dashboard on a phone](docs/screenshots/phone-dashboard.png) | ![Menu on a phone](docs/screenshots/phone-menu.png) | ![Players on a phone](docs/screenshots/phone-players.png) |

## 1. Start it on your laptop

You need [Node.js](https://nodejs.org/) 22, 24 or 26 and [Git](https://git-scm.com/downloads). You do not need PHP or XAMPP.

### Step 1: get a MongoDB database

Choose one. You can change later, because it is only one line in the settings.

<details open>
<summary><b>A. On your own computer</b> (works without internet)</summary>

1. Download **MongoDB Community Server** for Windows from <https://www.mongodb.com/try/download/community>.
2. In the installer choose **Complete**. Keep **Install MongoD as a Service** and **Install MongoDB Compass** ticked.

MongoDB now starts together with Windows. Its address is `mongodb://127.0.0.1:27017`, without a password.

Compass alone is only a viewer. The data is in the Community Server, so you need both.

</details>

<details open>
<summary><b>B. Online and free, with MongoDB Atlas</b> (the same data on every computer)</summary>

1. Log in at <https://cloud.mongodb.com>. Choose **Create**, the **Free** option and a region near you, then **Create**.
2. Atlas asks for a **database user**. Write down the user name and the password, and use only letters and numbers in the password. Press **Create Database User**.
3. Press **Add My Current IP Address**, then **Finish and Close**. Only addresses on this list may open the database.
4. Open **Clusters > Connect > Drivers** and copy the address. It looks like this:

   ```text
   mongodb+srv://USER:<db_password>@cluster0.abcde.mongodb.net/?appName=Cluster0
   ```

5. Put your password in the place of `<db_password>`, without the `<` and `>`. You need this address in step 3.

</details>

### Step 2: get the project

Use an own folder, so your PHP version stays as it is:

```bash
git clone -b nodejs https://github.com/adashwanideveloper/tennisspelthorne.git tennisspelthorne-nodejs
```

```bash
cd tennisspelthorne-nodejs/backend
```

```bash
npm install
```

### Step 3: put everything into the database

**Only for Atlas:** make your settings file first. Then open `backend/.env.local` and put your address after `MONGODB_URI=`. With MongoDB on your own computer, skip this.

```bash
copy .env.example .env.local
```

**For both**, this one command makes the settings, the collections and the indexes, and adds all texts, plans and demo people:

```bash
npm run setup
```

It shows what it added:

```text
Connected to MongoDB at 127.0.0.1:27017, database "spelthorne".
...
  plans                 5   5 added
  players              21   21 added
  users                20   20 added
```

You can run it again at any time. It adds only what is missing and never changes or deletes your data. If something is wrong, it says in plain words what to do.

### Step 4: start

```bash
npm run dev
```

- Website: <http://localhost:8000>
- Admin Panel: <http://localhost:8000/admin> with `dev.ashwanitiwari@gmail.com` / `123456789`
- API check: <http://localhost:8000/api/health> shows `{"status":"ok"}`

The PHP version uses port 8000 too, so stop `php artisan serve` first.

### Update to the newest version

In `backend/`, run these one by one. Your data stays.

```bash
git pull
```

```bash
npm install
```

```bash
npm run setup
```

## 2. See the data in MongoDB Compass

1. Open Compass and choose **Add New Connection**.
2. Paste the same address as in `MONGODB_URI`. On your own computer it is `mongodb://127.0.0.1:27017`. For Atlas it is the long address with your password.
3. Press **Save & Connect** and open the database **`spelthorne`**.

| Collection | What is in it |
| --- | --- |
| `users` | Parents, coaches and the team of the club, with their logins. Passwords are only stored as a fingerprint |
| `players` | Children and adult players. `parent_id` is the `_id` of the parent in `users` |
| `photos` | Photos of players. They are in the database, so a backup has them too |
| `plans` | Membership plans |
| `orders` | Membership forms from the website. Medical details are encrypted |
| `session_requests` | Requests for a free session from the website |
| `sports`, `locations` | Choices in the forms |
| `staff_roles` | Roles of the Admin Panel, and what they can see and change |
| `pages`, `settings` | Texts of the website and the app, contact details, links to the stores |
| `codes`, `tokens`, `tries` | 6-digit codes, logins that are open, and the limit for wrong tries. Old ones disappear by themselves |
| `counters` | The last number of each list, for IDs such as `PLY-000021` |

Every document has a short number as its `_id`. People see it as `PAR-000012` (parent), `PLY-000020` (player), `COA-000001` (coach), `FRE-000001` (request) or `ORD-000001` (membership form).

> Change data in the Admin Panel, not in Compass. Compass does not check what you type.

## 3. Demo logins

Fake people, made by the seeder. The password is `password`.

| Who | Login | Where |
| --- | --- | --- |
| Admin, sees everything | `dev.ashwanitiwari@gmail.com`, password `123456789` | Admin Panel |
| Role "Front desk" | `nina.hart@example.com` | Admin Panel |
| Role "Website editor" | `tom.blake@example.com` | Admin Panel |
| Parent with two children | `alex.morgan@example.com` | App |
| Parent with one child | `taylor.evans@example.com` | App |
| Coach | `rachel.stone@example.com` | App |
| Child | `PLY-000020` (Mia Morgan) | App |
| Deactivated parent (login is refused) | `jamie.walsh@example.com` | App |

**Where is the 6-digit code?** While developing, no email is sent. The code is shown in the window where `npm run dev` runs, and saved in `backend/logs/mail.log`.

**Before you show the demo**, this deletes everything in your database and fills it again with fresh demo data:

```bash
npm run fresh
```

> Anyone who opens this repository can read these passwords. Before other people can reach your server, set your own `DEMO_PASSWORD` and `DEMO_ADMIN_PASSWORD` in `backend/.env.local` and run `npm run fresh`.

## 4. Test the app on your phone

The phone reaches the backend through your laptop's address on the WiFi. You need two terminal windows.

**1. Let the phone through Windows Firewall.** Once, in a terminal opened **as administrator**. Port 8000 is the backend and 8081 is Expo:

```bash
netsh advfirewall firewall add rule name="Tennis app" dir=in action=allow protocol=TCP localport=8000,8081
```

**2. Window one:** start the backend in `backend/` with `npm run dev`. Phones in the same WiFi can reach it.

**3. Check it on the phone.** Run `ipconfig` on the laptop and look for the **IPv4 Address** under **Wireless LAN adapter Wi-Fi**, for example `192.168.1.20`. Open `http://192.168.1.20:8000/api/health` in the phone's browser. It has to show `{"status":"ok"}`.

**4. Window two:** start the app.

```bash
cd mobile
```

```bash
npm install
```

```bash
npx expo start -c
```

To see the app in the browser of your laptop, press `w`.

**5. Open it.** Install **Expo Go** from the App Store or Google Play. Scan the QR code with the Camera on iPhone, or inside Expo Go on Android. On iPhone, choose **Allow** when it asks to find devices on your network.

The app finds the laptop by itself. If it does not, set the address in `mobile/.env` and restart `npx expo start`:

```ini
EXPO_PUBLIC_API_URL=http://192.168.1.20:8000/api
```

If Expo Go reports another SDK version, use the installed test app instead: [`install_app_guide.md`](install_app_guide.md).

**Show the client from anywhere with ngrok.** While `npm run dev` runs, open a second window:

```bash
ngrok http 8000
```

It shows an `https://` address. Use it for the website, with `/admin` at the end for the Admin Panel, and type it in the test app. Set your own demo passwords first (section 3).

## 5. Settings and commands

Settings and passwords live in two files on your own computer. Git ignores them, so your real values are never uploaded. `npm run setup` makes both.

| File | Setting | What to put there |
| --- | --- | --- |
| `backend/.env.local` | `MONGODB_URI` | The address of MongoDB: your computer or Atlas |
| | `MONGODB_DB` | The name of the database, `spelthorne`. Only letters, numbers, `-` and `_` |
| | `APP_ENV` | `local`, or `production` on the live server: no demo people |
| | `APP_URL` | The address of the website, for the links in emails |
| | `APP_SECRET` | Protects codes, photo links and medical details. `npm run setup` fills it in. Keep it |
| | `MAIL_MAILER` | `log` shows emails in the terminal, `smtp` sends them |
| | `MAIL_HOST` to `MAIL_FROM_ADDRESS` | Your email account, for `smtp` |
| | `DEMO_PASSWORD` | Password of all demo people |
| | `DEMO_ADMIN_EMAIL`, `DEMO_ADMIN_PASSWORD` | The Admin login of the demo |
| `mobile/.env` | `EXPO_PUBLIC_API_URL` | Empty = finds your laptop by itself. Or the address of the backend, ending in `/api` |

After a change, stop `npm run dev` or `npx expo start` and start it again. Everything in `mobile/.env` ends up inside the app, so it must never hold a secret.

> With `smtp`, the website forms also write to the club's real address. While you test, change it in the Admin Panel under **Website and app texts > Contact details**.

| In `backend/` | What it does |
| --- | --- |
| `npm run setup` | Make the settings and the database, and fill in what is missing |
| `npm run seed` | Only fill in what is missing in the database |
| `npm run fresh` | **Delete everything** in the database and fill it again. For an online database it asks first |
| `npm run admin:create` | Make a login for the Admin Panel, or set a new password for one |
| `npm run dev` | Start for developing. Changes in the code show at once |
| `npm run build`, then `npm start` | Start as on the live server, which is much quicker |
| `npm test` | Run the tests. They need MongoDB on this computer, use their own database and never touch your data |
| `npm run typecheck` | Check the types |
| `npm run brand` | Make all logos and icons again after a change in `brand/` |

After changing a file in `src/server/models`, restart `npm run dev`. After adding an index, run `npm run setup`.

### Change the name and logo

The website, Admin Panel, emails and app all take them from `backend/brand`:

1. Replace `logo.png` (transparent background, at least 1000 pixels wide) and `icon.png` (the part that stays clear as a small app icon).
2. Change the names in `brand.json`. `app_label` is the text under the app icon, at most about 12 letters.
3. In `backend/`, run `npm run brand`. Commit and push, and GitHub builds the app with the new logo.

New colours: change the values at the top of `backend/src/app/(site)/site.css`, `backend/src/app/admin/styles.css`, `mobile/src/global.css` and `mobile/src/theme.ts`, and the blue in `backend/src/server/mail.ts`.

## 6. Folders and features

| Folder | What it is |
| --- | --- |
| `backend/` | **Everything that runs on your domain** |
| `backend/src/app/(site)/` | Pages of the website |
| `backend/src/app/admin/` | Pages of the Admin Panel |
| `backend/src/app/api/` | The API for the app and the Admin Panel, one folder for each address |
| `backend/src/server/` | The work behind it: accounts, players, plans, emails, logins. `models/` describes what is in MongoDB |
| `backend/src/shared/` | What the server and the pages share: types, checks, formats |
| `backend/seed/`, `backend/content/` | The start data and the start texts |
| `backend/scripts/` | The commands of section 5 |
| `backend/brand/` | Name and logo of the whole project |
| `backend/tests/` | Tests |
| `mobile/` | iPhone and Android app (Expo SDK 58, TypeScript). Ready-made parts from [HeroUI Native](https://heroui.com), styled with Tailwind classes (Uniwind), Lucide icons, Figtree typeface |
| `.github/workflows/` | `check-backend.yml` runs set-up, tests and build on Linux and Windows. `build-app.yml` builds the Android and iPhone app. `app-screens.yml` tries the newest build on a simulated iPhone and Android phone; start it by hand under **Actions** |
| `docs/` | Project context and screenshots |
| `instructions/` | Quotation, PRD and Milestone 1 build plan |

**What works**

- Parents: register, verify by emailed code, log in with a password or a code, reset a password, edit the profile, accept the terms, unique Parent ID, delete the account.
- Children: one or more per parent, photo, sport, location, experience, emergency contact, unique Player ID, own login.
- App: home with the children, membership plans, about, contact, terms and privacy policy. Coaches can log in and see their profile.
- Admin Panel: dashboard, parents, players, coaches, membership plans, sports and locations, website and app texts, memberships from the website, requests for a free session.
- Team and roles: the Admin makes roles, chooses for each part of the Admin Panel between no access, see, and change, and gives people a login with a role. The server checks every request again.
- Website: home, group coaching with the form for a free session, memberships with a sign-up page for each plan, about, contact, terms, privacy policy, refunds, how to delete an account.

Trials, classes, bookings and trial results come with Milestone 2, online payment and the rest of the quotation with Milestone 3. Until then the app does not show these parts, and the membership form says that the club will arrange the payment.

## 7. API endpoints

All addresses start with `/api` and answer in JSON. The app sends `Authorization: Bearer <token>` after login, the Admin Panel uses a protected cookie. Lists take `search`, `status`, `page` and `per_page`.

| Who | Method and address | What it does |
| --- | --- | --- |
| Everyone | `GET /health` | Server check |
| | `GET /options` | Sports, locations and ways to log in |
| | `GET /plans` | Plans on sale, with what each one includes |
| | `GET /pages/{terms\|privacy\|refunds\|about\|contact\|coaching}` | App texts and contact details |
| | `GET /photos/{player}` | Player photo, only with the signed link from a profile (6 hours) |
| | `POST /auth/register` | New parent; sends a code |
| | `POST /auth/verify`, `/auth/resend-code` | Confirm the email address |
| | `POST /auth/login` | Parent and coach by email, child by Player ID |
| | `POST /auth/login-code`, `/auth/login-with-code` | Log in with a code by email |
| | `POST /auth/forgot-password`, `/auth/reset-password` | New password by code |
| Parent, child or coach | `POST /auth/logout`, `GET /profile` | End this login, own profile |
| Parent | `PUT /profile`, `PUT /profile/password` | Change details (a new email needs a code) or the password |
| | `POST /profile/verify-email`, `/profile/accept-terms` | Confirm the new email, accept the terms |
| | `POST /profile/delete` | Delete the family's account for good, with the password |
| | `GET POST /children`, `GET PUT /children/{id}` | Own children only |
| | `POST DELETE /children/{id}/photo` | Set or remove the photo |
| | `PUT DELETE /children/{id}/login` | Switch the child's login on or off |
| Coach | `PUT /coach/password` | Change password |
| Admin Panel | `POST /admin/login`, `/admin/logout`, `PUT /admin/password` | Login (12 hours), change password |
| | `GET /admin/dashboard`, `GET /admin/choices` | Counts and newest players, choices for the drop-downs |
| | `GET POST /admin/parents`, `GET PUT DELETE /admin/parents/{id}` | Parents; deleting needs full access |
| | `GET POST /admin/players`, `GET PUT /admin/players/{id}`, `POST …/{id}/photo` | Players |
| | `GET POST /admin/coaches`, `PUT /admin/coaches/{id}` | Coaches |
| | `GET POST /admin/plans`, `PUT /admin/plans/{id}` | Membership plans |
| | `PATCH /admin/{parents\|players\|coaches\|plans}/{id}/status` | Activate or deactivate |
| | `GET /admin/orders`, `GET PUT /admin/orders/{id}` | Membership forms from the website |
| | `GET /admin/session-requests`, `PUT …/{id}` | Free session requests |
| | `GET POST /admin/{sports\|locations}`, `PUT …/{id}` | Choices in the forms |
| | `GET /admin/content`, `PUT /admin/content/{contact\|app}`, `PUT /admin/content/pages/{name}` | Website and app texts |
| Only with full access | `GET POST /admin/roles`, `PUT DELETE /admin/roles/{id}` | Roles and what they can see and change |
| | `GET POST /admin/team`, `PUT DELETE /admin/team/{id}`, `PATCH …/{id}/status` | Users of the Admin Panel |

Errors have a `message`. Form errors (422) also have `errors` for each field. Some have a `code` the app acts on: `email_not_verified`, `account_inactive`, `terms_required`, `too_many_tries`.

These are the same addresses and answers as in the PHP version, so the same app works with both.

## 8. Go live

Going live is the last stage of the quotation. In short, on a server with Node.js and a MongoDB database:

1. Upload the folder `backend` without `node_modules`, `.next`, `logs` and `.env.local`.
2. On the server, copy `.env.example` to `.env.local` and set `APP_ENV=production`, `APP_URL=https://YOUR-DOMAIN`, `MONGODB_URI` and the `MAIL_…` settings with `MAIL_MAILER=smtp`. **Production passwords go only into this file on the server, never into this repository.**
3. Run these one by one. With `APP_ENV=production`, the texts and plans are added but no demo people:

   ```bash
   npm ci
   ```

   ```bash
   npm run setup
   ```

   ```bash
   npm run build
   ```

   ```bash
   npm run admin:create
   ```

   ```bash
   npm start
   ```

4. Put a web server with `https` in front of port 8000, and let a service start `npm start` after a restart of the server.

Keep a copy of `APP_SECRET` in a password manager. Without it, nobody can read the medical details.

## 9. Problems and solutions

| Problem | Solution |
| --- | --- |
| `npm.ps1 cannot be loaded because running scripts is disabled` | Windows PowerShell blocks it. Use **Command Prompt** instead. In VS Code: the arrow next to **+** in the terminal, then **Command Prompt** |
| `MongoDB is not running at 127.0.0.1:27017` | Open **Services** in Windows and start **MongoDB Server**. If it is not in the list, install the Community Server (section 1). Compass alone does not run a database |
| `The database "spelthorne" at … is still empty` | Run `npm run setup`, then load the page again. Every database has to be filled once, so also after you change from your own computer to Atlas |
| `Atlas did not answer` | Your internet address is not allowed yet, or it has changed. In Atlas open **Security > Database & Network Access > IP Access List > Add IP Address**, add your current address and wait a minute. A free cluster that nobody used for 30 days is paused: open **Clusters** and press **Resume** |
| `The user name or the password in MONGODB_URI is not right` | Use the **database user** of Atlas, not your Atlas login. In Atlas: **Security > Database & Network Access > Database Users**. A password with only letters and numbers is the easiest |
| `The address in MONGODB_URI was not found` | Check the spelling and your internet connection. If it is right, choose **Connect > Drivers** in Atlas, then an older driver version, and use the address that starts with `mongodb://` |
| Compass says `querySrv ECONNREFUSED` or `ETIMEOUT`, but `npm run setup` works | Your internet provider does not answer addresses with `mongodb+srv://`. The project then asks a public server, but Compass does not. Use the address that starts with `mongodb://` (see the line above), or set the DNS server of Windows to `1.1.1.1` |
| Compass does not show the database `spelthorne` | Run `npm run setup`, then press the refresh button in Compass. Compare the address in Compass with the line `Connected to MongoDB at …` |
| `address already in use 0.0.0.0:8000` | Another server uses port 8000, most of the time `php artisan serve`. Stop it with `Ctrl+C` in its window |
| `APP_SECRET is missing` | Run `npm run setup` |
| The Admin login does not work | The password in `.env.local` is only used when the login is made. Set a new one with `npm run admin:create` |
| A change in `.env.local` does nothing | Stop `npm run dev` with `Ctrl+C` and start it again |
| The website opens through a public address, but its buttons do nothing | `npm run dev` only lets addresses in that it knows: ngrok and phones in the same WiFi. Put any other address after `APP_URL=` in `backend/.env.local` and start `npm run dev` again |
| No code in the inbox | See "Where is the 6-digit code?" in section 3 |
| App says it cannot reach the club | Open `http://<LAPTOP-IP>:8000/api/health` in the phone's browser. If that fails: same WiFi, firewall (section 4). Guest networks often block devices from each other: use a phone hotspot or ngrok |
| "You are already registered" on the website | The form for a free session is only for new players. This email or mobile has an account |
| The **…** buttons in the Admin Panel do nothing | The browser is older than 2024. Update it. An iPhone needs iOS 17 or newer |
| Somebody does not see a page in the Admin Panel | Their role has no access to it. An Admin changes it under **Settings > Team and roles** |
| "Too many tries" | Wait one minute |
