# Accounts and keys for going live

The platform works without all of these. Each one switches something on. All accounts should belong to the client.

The server itself is set up with one script: [README, "Go live"](../README.md#go-live).

**Where the values go:** in `/var/www/spelthorne/.env` on the server, never in this repository. After a change, run `sudo bash /var/www/spelthorne/deploy/update.sh`.

| You want | You need | Settings in `backend/.env` |
| --- | --- | --- |
| Real card payments | Stripe account | `STRIPE_SECRET`, `STRIPE_WEBHOOK_SECRET` |
| Login with Google | Google Cloud project (free) | `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` |
| Sign in with Apple | Apple Developer account | `APPLE_CLIENT_ID` |
| Login codes by text message | Twilio account, paid per message | `SMS_DRIVER=twilio`, `TWILIO_SID`, `TWILIO_TOKEN`, `TWILIO_FROM` |
| Notifications on phones | Expo account (free), Firebase (free), Apple Developer account | none, see below |

Buttons for Google, Apple and text messages appear by themselves once the values are there.

## Card payments

Follow "Switch on card payments" in the [README](../README.md). Before the first real family pays, test with Stripe's test keys: buy a plan, renew it, let a card be refused, refund it, and cancel.

## Google

1. Open <https://console.cloud.google.com>, make a project, and fill in **OAuth consent screen** with the club's name, logo and privacy policy address.
2. Under **Credentials**, make an **OAuth client ID** of the type **Web application**.
3. Add the redirect address `https://YOUR-DOMAIN/login/google/back`.
4. Copy the client ID and secret into `backend/.env`.

The phone app uses the same client: it opens Google's page in the browser. Apple asks for "Sign in with Apple" as soon as an iPhone app offers Google, so switch both on together.

## Apple

1. At <https://developer.apple.com>, open the App ID `com.spelthornecommunitytennis.app` and switch on **Sign in with Apple** and **Push Notifications**.
2. Set `APPLE_CLIENT_ID=com.spelthornecommunitytennis.app`.

It works only in an iPhone app that is signed with this Apple account (TestFlight or App Store), not in the unsigned test build.

## Notifications on phones

Messages always appear behind the bell in the app, and by email where that is important. For notifications on the lock screen:

1. Make a project at <https://expo.dev>, and copy its project ID.
2. **Android:** make a project at <https://console.firebase.google.com>, add the Android app `com.spelthornecommunitytennis.app`, and download `google-services.json`. Upload the Firebase service account key at expo.dev under **Credentials**.
3. **iPhone:** make a push key (`.p8`) in the Apple Developer account and upload it at expo.dev under **Credentials**.
4. Save the project ID and the content of `google-services.json` on GitHub, as in [APP-STORES.md](APP-STORES.md). The next build for the stores has notifications.

The server needs an internet connection to `exp.host`. Expo Go and the test builds from GitHub do not receive notifications.

## Bringing in the members

1. Export the members from the old system as CSV or Excel. The columns of a Coacha export are recognised. There is also a template in the Admin Panel.
2. **Admin Panel > Import members**: choose the file. Nothing is saved yet; you see which rows are fine and what is wrong with the others.
3. Start the import. Up to 5,000 members for each file. An import can be undone. People who have already logged in, booked or paid stay.
4. Send the invitations. Families log in with a code, so nobody gets a password by email.

Do a trial run on the test server first, and import the final file on the day of the change.

## Logins for the club's team

`php artisan admin:create` on the server makes the first Admin. This Admin does the rest in the Admin Panel under **Settings > Team and roles**: make the roles, choose what each one sees and changes, and give every person their own login.

## Links to the apps

As soon as the apps are in the stores, paste both addresses in the Admin Panel under **Website and app texts > App in the stores**. The website then shows the two buttons. Until then it says that the app is coming soon.
