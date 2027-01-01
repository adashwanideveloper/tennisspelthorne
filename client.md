# Spelthorne Community Tennis: milestone checklist

Every module of the quotation (revised version, 18 December 2026) and whether it is achieved.

✅ built and tested on the computer &nbsp;&nbsp; ❌ not built yet, or waiting for something

| Stage | Achieved | Payment |
| --- | --- | --- |
| Advance | | ₹30,000 |
| **Milestone 1** | **17 of 20** | ₹30,000 after the client approves the demo |
| **Milestone 2** | **19 of 20** | ₹30,000 after the client approves the demo |
| **Milestone 3** | **21 of 27** | ₹30,000 after the client approves the demo |
| Final stage | 0 of 8 | ₹30,000 |

Last updated: 1 January 2027. Update this file whenever a line is finished.

---

## Milestone 1: core platform, Admin Panel, parents and players

| | Feature | Note |
| --- | --- | --- |
| | **1. Project set-up** | |
| ✅ | Requirements finalised | `instructions/docs/01-PRD.docx` |
| ❌ | Design approved by the client | Show the app, Admin Panel and website, then ask for approval by email |
| ✅ | Database and backend | Laravel, SQLite or MySQL |
| ❌ | Staging (test) server | Needs hosting. Until then it runs on the laptop |
| | **2. Admin Panel foundation** | |
| ✅ | Secure Admin login | |
| ✅ | Admin Panel structure and menus | Drop-down groups and a button that makes the menu small. Works on desktop, tablet and phone |
| | **3. Mobile app foundation** | |
| ✅ | Android and iOS app with the club's logo and colours | Built on GitHub for both, tried on a simulated iPhone and Android phone |
| ❌ | Tried on a real Android phone and a real iPhone | Follow [install_app_guide.md](install_app_guide.md) |
| | **4. Parent account (UC-01)** | |
| ✅ | Registration with name, mobile and email | |
| ✅ | Verification with a one-time code by email | Real emails need the client's mail account in `.env` |
| ✅ | Login, profile, forgotten password | |
| ✅ | Unique Parent ID | PAR-000001 |
| ✅ | Accepting the terms and privacy policy | The accepted version is saved |
| | **5. Child / player profiles (UC-02)** | |
| ✅ | One or more children under one parent | |
| ✅ | Details, optional photo, sport, location, experience, emergency contact | Age is calculated |
| ✅ | Unique Player ID, and an own login for the child | PLY-000001 |
| | **6. Admin user management** | |
| ✅ | Parents: add, edit, search, activate, deactivate | |
| ✅ | Players: add, edit, search, activate, deactivate | |
| ✅ | Coaches: add, edit, search, activate, deactivate | |
| | **7. Membership plans** | |
| ✅ | Plans with price, billing type and validity | Filled with the club's five real plans |

**What to show the client:** register as a parent in the app, add a child, then find both in the Admin Panel. Change a plan's price and show it on the website and in the app.

## Milestone 2: trials, classes, booking and coach assessment

| | Feature | Note |
| --- | --- | --- |
| | **1. Classes and trial sessions** | |
| ✅ | Classes and beginner trials with coach, location, age group, capacity, booking rules | Admin Panel > Classes and trials |
| ✅ | One-time and weekly recurring sessions | Weekly ones fill the calendar by themselves |
| | **2. Trial search and booking (UC-03 to UC-06)** | |
| ✅ | Search by location, sport, time and age group | The app only shows sessions for the child's age |
| ✅ | Three-week trial calendar with available seats | App > Book |
| ✅ | Book a free trial, with Trial Booking ID and confirmation | TRL-000001. New players on the website, registered parents in the app |
| | **3. Provisional membership and seats (UC-07, UC-08)** | |
| ✅ | Provisional membership after a trial booking | |
| ✅ | Seat reserved, no double booking or overbooking, seat released on cancellation | Tested with 12 bookings at the same moment for 2 places |
| | **4. Coach login, attendance, assessment (UC-09, UC-10)** | |
| ✅ | Coach login with the list of trial players | In the app, with email and password |
| ✅ | Attendance: Present, Absent or Cancelled | |
| ✅ | Assessment with remarks, files, and Approved / Not Approved | Six skills from 1 to 5, remarks, up to 6 files |
| | **5. Membership offer or journey closed (UC-11, UC-12)** | |
| ✅ | Approved: offer with plans, fees and class timings | Valid for 14 days. Buying works in the app since Milestone 3 |
| ✅ | Not Approved: journey closed, parent notified, seat released | The Admin can allow another trial |
| | **6. Class booking** | |
| ✅ | Class timetable and booking by availability in the app | |
| ✅ | Cancel or reschedule, My Bookings | The time limit is set for each class |
| ✅ | Admin bookings, attendance, calendar and recurring batches | Members into classes. On your request, the Admin Panel does not book free sessions |
| | **7. Notifications** | |
| ✅ | Booking confirmations | In the app and by email |
| ✅ | Trial and class reminders | One day before. The server needs its cron job, see the README |
| ✅ | Assessment results | In the app and by email |
| | **Built early, on your request** | |
| ✅ | Free session request on the website, answered in the Admin Panel | For new players who find no date that suits them |
| ❌ | "First 5 slots free, then paid" confirmed by the client | Built as: the first 5 places of each trial date are free, then £10. Both numbers can be changed for each trial. Ask the client if this is what they mean |

**What to show the client:** in the app, book a trial for Leo (`alex.morgan@example.com`). Log in as the coach (`rachel.stone@example.com`), mark who was there and approve Hanna. Log in as `taylor.evans@example.com` to see what an approved family gets. Then open the calendar and Harry's journey in the Admin Panel.

## Milestone 3: payments, membership, website forms, API and reports

| | Feature | Note |
| --- | --- | --- |
| | **1. Payments and subscription (UC-13)** | |
| ✅ | Buying and renewing a plan in the app and on the website | Without Stripe keys a demo payment page opens, where no money moves |
| ✅ | Receipts with transaction ID, failed and pending payments, refunds | In the app, on the website and in the Admin Panel |
| ✅ | Payment at the club: cash, card machine, bank transfer | Entered by the Admin |
| ❌ | Payment gateway live | Needs the client's Stripe keys. So far tested with a pretend Stripe only. One real test payment has to follow |
| | **2. Permanent membership (UC-14)** | |
| ✅ | Provisional becomes permanent after payment | |
| ✅ | Membership ID, coach and training batch | MEM-000001 |
| | **3. Recurring classes and subscriptions (UC-15)** | |
| ✅ | Recurring class schedule and attendance, linked to the paid membership | Places are kept 7 days after a late payment, then released |
| ✅ | Renewals, payment reminders, payment history, change and cancel | Cards renew by themselves once Stripe is live |
| ✅ | Optional limit of sessions for each plan, price for players without a plan | |
| | **4. Website forms** | |
| ✅ | Membership form, creates or links the parent's account | `/membership` |
| ✅ | Booking form | `/book`: free sessions, only for new players. Changed on your request: registered families book in the app, and `/classes` shows the timetable. The quotation also has classes and existing members in this form, so tell the client |
| ✅ | Enquiry / free trial form | `/group-coaching` |
| ✅ | Link and embed code for the client's website | Admin Panel > Website forms and keys |
| | **5. API key integration** | |
| ✅ | Create, renew and revoke API keys | |
| ✅ | Forms on other websites with the API key, and an integration guide | [docs/WEBSITE-FORMS.md](docs/WEBSITE-FORMS.md) |
| | **6. Enquiries, banners, notifications** | |
| ✅ | Enquiries with status and notes | Admin Panel > Free session requests |
| ✅ | Banners and announcements | To everybody, members, one class or one level |
| ❌ | Push notifications on phones | Built. Needs an Expo project, Firebase and the Apple Developer account |
| | **7. Login options** | |
| ✅ | Email with a one-time code | |
| ❌ | Google login and Sign in with Apple | Built. Needs keys from the client's Google and Apple accounts |
| ❌ | Mobile code | Built. Needs the client's SMS provider |
| | **8. Dashboard and reports** | |
| ✅ | Trial conversion, members, income, attendance, filters, charts | Day, week, month, year or your own dates |
| ✅ | Excel and CSV export | Members, bookings, payments |
| | **9. Existing data import** | |
| ✅ | Import of up to 5,000 members with a check first, invitations and undo | Tested with made-up members in the Coacha format |
| ❌ | Trial import of the client's members | Needs the client's file |
| | **10. Testing** | |
| ✅ | Full testing on the computer and on simulated phones | |
| ❌ | UAT with the client, on real phones | |

**What to show the client:** first run `php artisan migrate:fresh --seed`, so the dates are fresh. In the app, log in as `taylor.evans@example.com`, open Membership, buy a plan for Harry and pay on the demo page. Log in as `chris.nguyen@example.com` to see a membership that ends soon. In the Admin Panel show Members, Payments, Reports with the Excel file, Import members, Banners and messages, and Website forms and keys. Then open Settings > Team and roles, and log in as `nina.hart@example.com` (password `password`) in a private window: the front desk sees a shorter menu.

## Final stage: go-live and handover

Everything that can be prepared without the client's accounts is ready. **The platform is not live yet.**

| | Feature | Note |
| --- | --- | --- |
| | **Ready** | |
| ✅ | Script that sets up the live server, with own user, firewall, updates, cron job and database | Tried by GitHub on an empty Ubuntu 24.04 server |
| ✅ | Update script, and a check that lists what is still missing | `club:check` |
| ✅ | Locked backups every month, week or day, with restore and restore test | |
| ✅ | Delete account in the app, on the website and in the Admin Panel | Apple and Google ask for it |
| ✅ | Admins change their own password | |
| ✅ | Signed builds for both stores, by one click on GitHub | Android tried with a throw-away key, iPhone without a signature. [docs/APP-STORES.md](docs/APP-STORES.md) |
| ✅ | Store pictures, texts and privacy answers | [store](store/LISTING.md). The client should approve them |
| ✅ | Documentation: Admin guide, security and backup plan, go-live checklist | [docs/handover](docs/handover) |
| | **Waiting for the client** | |
| ❌ | Backend, Admin Panel and forms on the live domain | Needs the server and the domain. HTTPS can only be tried there |
| ❌ | Second copy of the backups, away from the server | Hosting provider |
| ❌ | Final data import on the live system | Needs the member file |
| ❌ | Android app in the Google Play Store | Needs the Google Play account in the client's name |
| ❌ | iPhone app in the App Store | Needs the Apple Developer account in the client's name |
| ❌ | Admin login handed over | After going live |
| ❌ | Online walkthrough for the client's team | Agenda for 60 minutes is in the checklist |
| ❌ | Source code after full payment | One command, see the README |

---

## Extra work that is not in the quotation

The quotation says that the client's website is **not** redeveloped, and that medical records are not included. These were built anyway, on your request. Decide whether to mention them to the client as a free extra or to charge for them.

- ✅ Public website: home, group coaching, membership, about, contact
- ✅ Terms, privacy policy, refunds and cancellation pages, which Stripe asks for
- ✅ Medical conditions question in the membership form, copied from the old website and stored encrypted
- ✅ Team and roles in the Admin Panel: make a role, choose what it sees and changes, give people a login with it. The quotation (page 3) says that additional roles are not included
- ✅ Second design of the Admin Panel, the website and the app, made for every screen from a small phone to a desktop

## What we need from the client

- ❌ Approval of the design and of Milestone 1, by email
- ❌ New name and logo, if they change. Then follow "Change the name and logo" in the README
- ❌ Approval of the legal texts. The refund page is new, because the old website has none. The privacy policy was from 2018 and is updated for the app and Stripe
- ❌ Who receives the payments. The old terms name two businesses: Community Tennis Ltd (courts) and Tennis Focus Academy (coaching). One Stripe account pays one of them
- ❌ Stripe account, with the new domain added, and its keys
- ❌ Google account for the login, Apple Developer keys, SMS provider, and Firebase for notifications. Steps: [docs/GO-LIVE.md](docs/GO-LIVE.md)
- ❌ Is the notice for cancelling right? Built as one full calendar month for cards that renew by themselves, as in the refund policy
- ❌ Correct group times. The old website shows different times on its coaching page and its adult timetable, and "Sundays 9:30-10:30pm" was changed to am
- ❌ Apple Developer account (a company also needs a D-U-N-S number) and Google Play account
- ❌ Domain and hosting access, email account for sending
- ❌ Backup plan: monthly (free), weekly or daily. Daily is what we advise
- ❌ From which age a child may have a login. Google asks for the ages, and has extra rules for apps used by children under 13
- ❌ Signature under the security and backup plan, and a data processing agreement
- ❌ Member data in Excel or CSV
- ❌ Permission to use the photos from the old website, some of which look like stock photos
