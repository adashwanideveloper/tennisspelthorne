# Bring the app into Google Play and the App Store

Do this after the backend runs on its live domain, because the address is built into the app. Texts, pictures and answers for all forms are in [`store/`](../store/LISTING.md).

**What has been tried, and what has not:** GitHub builds the Android file, and builds the iPhone app without a signature. Signing with the client's real keys, the upload to Apple and both store checks can only be tried with the client's accounts.

## 1. Accounts, in the client's name

| | Needed | Good to know |
| --- | --- | --- |
| Google | [Play Console](https://play.google.com/console), as an **organisation**, one payment | Google checks the business and asks for a D-U-N-S number. A **personal** account must first run a test with 12 people for 14 days |
| Apple | [Apple Developer Program](https://developer.apple.com/programs/), as an **organisation**, paid every year | Also needs a D-U-N-S number. Start early, both checks can take days or weeks |

The client invites you to both accounts, so nobody has to share a password.

## 2. Android

**Make the key once.** On your computer (`keytool` comes with Java):

```bash
keytool -genkeypair -v -keystore upload.jks -alias upload -keyalg RSA -keysize 2048 -validity 10000
```

Keep `upload.jks` and its password in the client's password manager, never in the repository.

**Give it to GitHub:** repository > **Settings > Secrets and variables > Actions**.

| Kind | Name | Value |
| --- | --- | --- |
| Secret | `ANDROID_KEYSTORE_BASE64` | The file as text. Windows: `certutil -encode upload.jks key.txt`, then copy the text between the first and last line. Mac: `base64 -i upload.jks` |
| Secret | `ANDROID_KEYSTORE_PASSWORD` | Its password |
| Secret, for notifications | `GOOGLE_SERVICES_JSON` | Content of `google-services.json` from Firebase |
| Variable, for notifications | `EAS_PROJECT_ID` | Project ID from expo.dev |

**Build:** **Actions > Build for the app stores > Run workflow**. Type the live address with `/api` at the end and choose `android`. The file `spelthorne-tennis-google-play.aab` is at the bottom of the finished run.

**Publish:**

1. Play Console > **Create app**. Fill in the store page from `store/`.
2. Fill in everything under **App content**: privacy policy, login for the checkers, data safety, audience, content rating.
3. **Test and release > Internal testing**: upload the `.aab` file and invite your own email addresses. Install it on a real phone and go through the list in the go-live checklist.
4. When all is well, promote the same version to **Production** and send it for review.

## 3. iPhone

1. [developer.apple.com](https://developer.apple.com/account) > **Identifiers**: add the App ID `com.spelthornecommunitytennis.app`, with **Push Notifications** and **Sign in with Apple** switched on.
2. [App Store Connect](https://appstoreconnect.apple.com) > **Apps > +**: new app with this ID. The SKU can be `spelthorne-tennis`.
3. **Users and Access > Integrations > App Store Connect API**: make a **team key** with the role **Admin** (GitHub needs it to make the certificate). Download the `.p8` file; Apple shows it only once.
4. Add these secrets on GitHub:

| Secret | Value |
| --- | --- |
| `APPLE_TEAM_ID` | Membership details in the developer account, 10 characters |
| `APP_STORE_KEY_ID` | Shown next to the key |
| `APP_STORE_ISSUER_ID` | Shown above the list of keys |
| `APP_STORE_KEY` | Content of the `.p8` file |

5. Run **Build for the app stores** with `ios`. The app goes straight to **TestFlight** and is there after some minutes.
6. Install it with the TestFlight app on a real iPhone and go through the go-live checklist.
7. Fill in the store page from `store/`, choose the build, and **Submit for Review**.

If the client offers login with Google, switch on **Sign in with Apple** on the server too (`docs/GO-LIVE.md`). Apple refuses the app otherwise.

## 4. Later updates

- Change the server only: no new app is needed. Texts, plans, classes and banners change at once.
- Change the app: raise `version` in `mobile/app.config.ts`, run the workflow again, and send the new version for review. The build number goes up by itself.
- Google asks for a newer Android version about once a year. Updating Expo takes care of it.

**Try the build without any keys:** tick **rehearsal**. Android gets a throw-away signature, and nothing goes to Apple. These files cannot be published.

## 5. When a store says no

| Reason | Answer |
| --- | --- |
| "Use in-app purchase" (Apple 3.1.1) | The plans are coaching in person, used outside the app: guideline 3.1.3(e). The note in `store/LISTING.md` says this |
| "We could not log in" | Check the login in a private window, and that the account was not deleted during an earlier check |
| "Account deletion is missing" | Account > Delete account, and `https://YOUR-DOMAIN/delete-account` |
| "The data safety form is not right" | Compare it with the table in `store/LISTING.md` |
