# Texts and answers for the app stores

Copy these into the Google Play Console and App Store Connect. The pictures are in `google-play/` and `app-store/`. The steps are in [docs/APP-STORES.md](../docs/APP-STORES.md). The client should read the texts before they go live.

| Field | Text |
| --- | --- |
| App name, both stores | Spelthorne Community Tennis |
| Subtitle, Apple | Trials, classes, memberships |
| Short description, Google | Book tennis trials and classes, and manage your family's memberships. |
| Promotional text, Apple | Find a trial, book a class and keep every membership in one place. Made for the families of Spelthorne Community Tennis. |
| Keywords, Apple | coaching,junior,lessons,kids,sport,club,ashford,staines,surrey,pickleball,booking,trial,racket |
| Category | Sports |
| Price | Free |
| Countries | United Kingdom |
| Language | English (UK) |

Addresses, with your own domain:

| Field | Address |
| --- | --- |
| Privacy policy | `https://YOUR-DOMAIN/privacy-policy` |
| Support | `https://YOUR-DOMAIN/contact` |
| Marketing | `https://YOUR-DOMAIN/` |
| Deleting an account, Google | `https://YOUR-DOMAIN/delete-account` |

## Description, both stores

```text
The app of Spelthorne Community Tennis, for families, players and coaches.

FOR FAMILIES
• Add your children, each with their own player card
• Find trials and classes by location, sport and time, and see how many places are left
• Book, move or cancel a place
• See the result of a trial and the membership your child is offered
• Choose a plan, renew, change or cancel it
• Pay by card or at the club, and keep every receipt
• Get a message when something changes: a new time, a reminder, a result

FOR PLAYERS
• Log in with a Player ID and see your own sessions

FOR COACHES
• See your sessions and who is coming
• Mark attendance
• Write trial results with points, remarks and files

You need an account to use the app. Creating one is free, and you can delete it in the app at any time. Trials, classes and memberships take place on our courts.
```

## What is new, version 1.0.0

```text
The first version of our app. Book trials and classes, and manage your family's memberships.
```

## Note for the people who check the app

Both stores want a login that works. Make a family for them on the live server first: register in the app with an email address of the club, confirm it, add a child, and book a trial. Add a coach login in the Admin Panel. Write the passwords only into the store's own form, never into this file.

```text
The app is for families, players and coaches of a tennis club in the UK. Please log in with the parent account below. A coach account is below it.

What to try: Home shows the children. Book shows trials and classes. Membership shows plans. Account > Delete account deletes the account.

Payments: memberships, trials and classes are coaching sessions held in person at our courts. They are services used outside the app, so they are paid by card on Stripe's page and not by in-app purchase (App Review Guideline 3.1.3(e)). You do not need to pay to see the app.

Children do not register themselves. A parent adds a child and can give the child a login.
```

## Privacy answers

The app shows no advertising, has no analytics and does not follow people across other apps. Everything below is used only to run the app, and belongs to a named account.

| What | Apple: App Privacy | Google: Data safety |
| --- | --- | --- |
| Name of parent and child | Contact Info: Name | Personal info: Name |
| Email address | Contact Info: Email Address | Personal info: Email address |
| Mobile number, emergency contact | Contact Info: Phone Number, Other User Contact Info | Personal info: Phone number |
| Address | Contact Info: Physical Address | Personal info: Address |
| Date of birth and gender of the child | Other Data | Personal info: Other info |
| Photo of the child, files from the coach | User Content: Photos or Videos, Other User Content | Photos and videos, Files and docs |
| Playing experience, trial results, attendance | User Content: Other User Content | App activity: Other user-generated content |
| Plans and payments | Purchases: Purchase History | Financial info: Purchase history |
| Parent ID, Player ID | Identifiers: User ID | Personal info: User IDs |
| Address of the phone for notifications | Identifiers: Device ID | Device or other IDs |

| Question | Answer |
| --- | --- |
| Linked to the person (Apple) | Yes, all of it |
| Used for tracking (Apple) | No |
| Purpose | App functionality |
| Shared with others (Google) | No. Stripe, the email service and the notification service only work for the club |
| Card numbers | The app never sees them. They are typed on Stripe's page |
| Health data | The app does not ask for it. The question about medical conditions is only in the membership form on the website |
| Encrypted on the way (Google) | Yes |
| Can people ask for deletion (Google) | Yes, in the app and at the address above |

Some of it is optional: photo, playing experience, notifications.

## Age and audience

- **Apple, age rating:** answer "none" or "no" to violence, gambling, web access, chat and so on. Do not choose the category Kids.
- **Google, content rating:** category "Utility, productivity, communication or other", everything "no", except: people can buy real services.
- **Google, target audience:** parents and coaches are adults, but a parent can give a child a login. Tell Google the ages that will really use it. If that includes children under 13, Google's Families policy applies and the check takes longer. **The client has to decide from which age a child may have a login.**
