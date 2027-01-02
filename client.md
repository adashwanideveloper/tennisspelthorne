# Spelthorne Community Tennis: milestone checklist

Every module of the quotation (revised version, 18 December 2026) and whether it is achieved **in this branch**, with the new technology: Next.js and MongoDB.

✅ built and tested on the computer &nbsp;&nbsp; ❌ not built here yet, or waiting for something

| Stage | Achieved here | PHP version (branch `main`) | Payment |
| --- | --- | --- | --- |
| Advance | | | ₹30,000 |
| **Milestone 1** | **17 of 20** | 17 of 20 | ₹30,000 after the client approves the demo |
| Milestone 2 | 1 of 20 | 19 of 20 | ₹30,000 |
| Milestone 3 | 4 of 22 | finished, without the client's accounts | ₹30,000 |
| Final stage | 0 of 8 | prepared | ₹30,000 |

Milestones 2 and 3 move over from the PHP version step by step. They keep the design and the steps that are already finished there.

Last updated: 2 January 2027. Update this file whenever a line is finished.

---

## Milestone 1: core platform, Admin Panel, parents and players

| | Feature | Note |
| --- | --- | --- |
| | **1. Project set-up** | |
| ✅ | Requirements finalised | `instructions/docs/01-PRD.docx` |
| ❌ | Design approved by the client | Show the app, Admin Panel and website, then ask for approval by email |
| ✅ | Database and backend | Next.js and MongoDB, on the own computer or online with Atlas |
| ❌ | Staging (test) server | Needs hosting. Until then it runs on the laptop |
| | **2. Admin Panel foundation** | |
| ✅ | Secure Admin login | |
| ✅ | Admin Panel structure and menus | Drop-down groups and a button that makes the menu small. Works on desktop, tablet and phone |
| | **3. Mobile app foundation** | |
| ✅ | Android and iOS app with the club's logo and colours | Built on GitHub for both, tried on a simulated iPhone and Android phone |
| ❌ | Tried on a real Android phone and a real iPhone | Follow [install_app_guide.md](install_app_guide.md) |
| | **4. Parent account (UC-01)** | |
| ✅ | Registration with name, mobile and email | |
| ✅ | Verification with a one-time code by email | Real emails need the client's mail account in `backend/.env.local` |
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

**What to show the client** (about 10 minutes). Run `npm run fresh` in `backend/` before, so the demo data is new.

1. **App:** register as a parent, type the 6-digit code (it is in the window of `npm run dev`), and add a child with a photo.
2. **Admin Panel:** open **People > Players**. The new child is at the top with its Player ID. Open it, change something, and show the parent.
3. **Plans:** under **Memberships > Plans**, change a price. The website and the app show the new price at once.
4. **Website:** open Membership, choose a plan and send the form. It appears in the Admin Panel under **Memberships > Sold on the website**.
5. **Team and roles:** log in as `nina.hart@example.com` (password `password`) in a private window. The front desk sees a shorter menu.

## Milestone 2: trials, classes, booking and coach assessment

| | Feature | Note |
| --- | --- | --- |
| | **1. Classes and trial sessions** | |
| ❌ | Classes and beginner trials with coach, location, age group, capacity, booking rules | |
| ❌ | One-time and weekly recurring sessions | |
| | **2. Trial search and booking (UC-03 to UC-06)** | |
| ❌ | Search by location, sport, time and age group | |
| ❌ | Three-week trial calendar with available seats | |
| ❌ | Book a free trial, with Trial Booking ID and confirmation | |
| | **3. Provisional membership and seats (UC-07, UC-08)** | |
| ❌ | Provisional membership after a trial booking | |
| ❌ | Seat reserved, no double booking or overbooking, seat released on cancellation | |
| | **4. Coach login, attendance, assessment (UC-09, UC-10)** | |
| ❌ | Coach login with the list of trial players | The login works already, the list follows |
| ❌ | Attendance: Present, Absent or Cancelled | |
| ❌ | Assessment with remarks, files, and Approved / Not Approved | |
| | **5. Membership offer or journey closed (UC-11, UC-12)** | |
| ❌ | Approved: offer with plans, fees and class timings | |
| ❌ | Not Approved: journey closed, parent notified, seat released | |
| | **6. Class booking** | |
| ❌ | Class timetable and booking by availability in the app | |
| ❌ | Cancel or reschedule, My Bookings | |
| ❌ | Admin bookings, attendance, calendar and recurring batches | |
| | **7. Notifications** | |
| ❌ | Booking confirmations | |
| ❌ | Trial and class reminders | |
| ❌ | Assessment results | |
| | **Built early, on your request** | |
| ✅ | Free session request on the website, answered in the Admin Panel | A request only. It does not reserve a seat yet |
| ❌ | "First 5 slots free, then paid" | In the PHP version: the first 5 places of each trial date are free, then £10. The client has to confirm both |

## Milestone 3: payments, membership, website forms, API and reports

| | Feature | Note |
| --- | --- | --- |
| | **1. Payments and subscription (UC-13)** | |
| ❌ | Payment gateway live | Needs the client's Stripe keys |
| ❌ | Plan renewal and purchase in the app | The app shows the plans and opens the form on the website |
| ❌ | Receipts with transaction ID, failed and pending payments | |
| | **2. Permanent membership (UC-14)** | |
| ❌ | Provisional becomes permanent after payment | |
| ❌ | Membership ID, coach and training batch | |
| | **3. Recurring classes and subscriptions (UC-15)** | |
| ❌ | Recurring class schedule and attendance | |
| ❌ | Recurring billing, payment reminders and payment history | |
| | **4. Website forms** | |
| ✅ | Membership form | `/membership`. Nothing is charged, the club arranges the payment |
| ❌ | Membership form creates or links the parent's account | |
| ❌ | Class / slot booking form | Needs Milestone 2 |
| ✅ | Enquiry / free trial form | `/group-coaching` |
| ❌ | Link and embed code for the client's website | |
| | **5. API key integration** | |
| ❌ | Create, renew and revoke API keys | |
| ❌ | Forms on other websites with the API key, and an integration guide | |
| | **6. Enquiries, banners, notifications** | |
| ✅ | Enquiries with status and notes | Admin Panel > Free session requests |
| ❌ | Banners, announcements and push notifications | |
| | **7. Login options** | |
| ✅ | Email with a one-time code | For verification, login and forgotten passwords |
| ❌ | Google login (and Sign in with Apple, which Apple then requires) | |
| ❌ | Mobile code | Needs the client's SMS provider |
| | **8. Dashboard and reports** | |
| ❌ | Trial conversion, filters, Excel / CSV export | A first dashboard with counts exists |
| | **9. Existing data import** | |
| ❌ | Trial import of the client's members | Needs the client's file |
| | **10. Testing** | |
| ❌ | Full testing on Android and iOS, UAT build | |

## Final stage: go-live and handover

| | Feature | Note |
| --- | --- | --- |
| ❌ | Backend, Admin Panel and forms on the live domain | Upload only the `backend` folder, see the README |
| ❌ | Final data import on the live system | |
| ❌ | Android app in the Google Play Store | Needs the Google Play account in the client's name |
| ❌ | iPhone app in the App Store | Needs the Apple Developer account in the client's name |
| ❌ | Admin login handed over | |
| ❌ | Online walkthrough for the client's team | |
| ❌ | Documentation | |
| ❌ | Source code after full payment | |

---

## Extra work that is not in the quotation

The quotation says that the client's website is **not** redeveloped, and that medical records are not included. These were built anyway, on your request. Decide whether to mention them to the client as a free extra or to charge for them.

- ✅ Public website: home, group coaching, membership, about, contact
- ✅ Terms, privacy policy, refunds and cancellation pages, which Stripe asks for
- ✅ Medical conditions question in the membership form, copied from the old website and stored encrypted
- ✅ Team and roles in the Admin Panel: make a role, choose what it sees and changes, give people a login with it. The quotation (page 3) says that additional roles are not included
- ✅ Change of the technology from PHP to Next.js and MongoDB

## What we need from the client

- ❌ Approval of the design and of Milestone 1, by email
- ❌ New name and logo, if they change. Then follow "Change the name and logo" in the README
- ❌ Approval of the legal texts. The refund page is new, because the old website has none. The privacy policy was from 2018 and is updated
- ❌ Who receives the payments. The old terms name two businesses: Community Tennis Ltd (courts) and Tennis Focus Academy (coaching). One Stripe account pays one of them
- ❌ Stripe account, with the new domain added, and its keys
- ❌ "First 5 slots free": is it meant for each trial date, and what does a trial cost after that?
- ❌ Is one full calendar month's notice right for cancelling a monthly membership?
- ❌ From which age a child may have a login. Google asks for the ages, and has extra rules for apps used by children under 13
- ❌ Correct group times. The old website shows different times on its coaching page and its adult timetable, and "Sundays 9:30-10:30pm" was changed to am
- ❌ Apple Developer account (a company also needs a D-U-N-S number) and Google Play account
- ❌ Domain, a server with Node.js, and an email account for sending
- ❌ Member data in Excel or CSV
- ❌ Permission to use the photos from the old website, some of which look like stock photos
