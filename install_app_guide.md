# How to install the test app

GitHub builds the app after every change. Download the newest files here:

**https://github.com/adashwanideveloper/tennisspelthorne/releases/tag/test-app-nodejs**

| File (tap to download) | For |
| --- | --- |
| [`spelthorne-tennis-android.apk`](https://github.com/adashwanideveloper/tennisspelthorne/releases/download/test-app-nodejs/spelthorne-tennis-android.apk) | Any Android phone |
| [`spelthorne-tennis-iphone-simulator.zip`](https://github.com/adashwanideveloper/tennisspelthorne/releases/download/test-app-nodejs/spelthorne-tennis-iphone-simulator.zip) | Showing the iPhone app in a browser (Appetize) |
| [`spelthorne-tennis-iphone-unsigned.ipa`](https://github.com/adashwanideveloper/tennisspelthorne/releases/download/test-app-nodejs/spelthorne-tennis-iphone-unsigned.ipa) | A real iPhone, with Sideloadly |

Which way should you use?

| You want to | Use | Cost |
| --- | --- | --- |
| Test on your own Android phone | [1. Android](#1-android) | Free |
| Show the client the iPhone app this week, from India | [2. iPhone in the browser](#2-show-the-iphone-app-in-a-browser) | Free for short tests |
| Test on an iPhone that is next to you | [3. Real iPhone near you](#3-a-real-iphone-near-you) | Free, works 7 days |
| Put the app on the client's own iPhone, far away | [4. TestFlight](#4-the-clients-iphone-testflight) | Apple Developer account |

## First: the app needs your backend

The app has no data of its own. It must reach your backend.

**Same Wi-Fi (you and your phone):**

1. In the `backend` folder, start it. Phones in the same Wi-Fi can reach it:

   ```bash
   npm run dev
   ```

   If this is the first time, follow the [README](README.md) first: section 1 for the database, and section 4 for the Windows Firewall.
2. Run `ipconfig` and note the IPv4 address, for example `192.168.1.20`.
3. In the app, tap **Test version: enter server address** and type `192.168.1.20:8000`.

**Far away (the client, or Appetize):** they cannot reach your laptop's IP address. Give the backend a public address:

- Best: put the backend on hosting and use its address, for example `https://test.your-domain.com`.
- Quick: [ngrok](https://ngrok.com/download). Create a free account, start the backend as above, and in a second window run:

  ```bash
  ngrok http 8000
  ```

  Copy the `https://...` address it shows. It works only while your laptop and both windows stay on.

> Before you share a public address, set your own `DEMO_PASSWORD` and `DEMO_ADMIN_PASSWORD` in `backend/.env.local` and run `npm run fresh`. This deletes the data in your database and makes the demo people again. The normal demo passwords are public on GitHub.

## 1. Android

1. On the phone, open the download page above and tap `spelthorne-tennis-android.apk`. You can also send the file by WhatsApp or Google Drive.
2. Open the file. If Android asks, allow your browser or file app to **install unknown apps**.
3. If Play Protect warns you, choose **More details > Install anyway**. It warns because the app is not from the Play Store.
4. Open **Spelthorne**, enter the server address and log in.

A newer build installs over the old one.

## 2. Show the iPhone app in a browser

[Appetize](https://appetize.io) shows a real iPhone simulator inside a web page. The client opens a link and taps through the app. They need no iPhone, no installation and no Apple account.

1. Give your backend a public `https://` address (see above).
2. Create an account on appetize.io and choose **Upload**.
3. Upload `spelthorne-tennis-iphone-simulator.zip`. Do not unzip it.
4. Choose a recent iPhone and start it. Enter the server address in the app and test it yourself.
5. Copy the share link and send it to the client with a demo login. Anyone with the link can open the app.
6. For a newer build, upload it to the same app in Appetize, not as a new app. The client's link then stays the same.

The free plan gives about 30 minutes a month, in sessions of about 3 minutes. Check [their prices](https://appetize.io/pricing) before you rely on it. If the time is too short, start the app yourself and share your screen in a video call.

To save the client from typing the server address, build the app with the address inside: on GitHub open **Actions > Build the app > Run workflow** and enter `https://your-address/api`.

## 3. A real iPhone near you

Apple only installs signed apps. [Sideloadly](https://sideloadly.io) signs the file with a normal, free Apple ID. You need a Windows PC or Mac, a cable and the iPhone.

1. Install Sideloadly. On Windows, also install iTunes and iCloud from Apple's website, not from the Microsoft Store. If you already have the Store versions, uninstall them first.
2. Connect the iPhone, unlock it and tap **Trust**.
3. Drag `spelthorne-tennis-iphone-unsigned.ipa` into Sideloadly, enter an Apple ID and press **Start**. Use a spare Apple ID, not the client's.
4. On the iPhone, switch on **Settings > Privacy & Security > Developer Mode**. The iPhone restarts.
5. Open **Settings > General > VPN & Device Management**, tap the Apple ID and choose **Trust**.
6. Open the app, allow local network access, and enter the server address.

With a free Apple ID the app stops after 7 days, then you repeat steps 2 and 3. An iPhone can hold 3 such apps.

This does not work well for the client: they would need a computer, a cable and these steps every week.

## 4. The client's iPhone: TestFlight

TestFlight is Apple's own app for test versions. It is the right way for a client in another country: they tap a link and install, and updates arrive by themselves.

It needs an [Apple Developer account](https://developer.apple.com/programs/) (99 US dollars a year). The first year is included in your quotation, and the account must be in the client's name. A company also needs a D-U-N-S number, which can take days or weeks. **Ask the client to start now.**

When the account exists:

1. In App Store Connect, create the app with the bundle ID `com.spelthornecommunitytennis.app`.
2. Create an API key under **Users and Access > Integrations**. Save it as a GitHub secret, never in the code.
3. The build on GitHub then needs one more step that signs the app and sends it to Apple. This step is not built yet, because it cannot be tested without the account.
4. Add the client's email as a tester in TestFlight. Testers outside the team need a short check by Apple first.
5. The client installs **TestFlight** from the App Store and opens the invitation. A test version works for 90 days.

## New builds

- **While the repository is public:** every push that changes the `mobile` folder builds both apps, free of charge.
- **When it is private again:** builds start only by hand (**Actions > Build the app > Run workflow**), because private repositories have limited free minutes and Mac machines use them up much faster. The download page is then only visible to you, so send the files yourself.
- If a build fails, open it under **Actions**. The red step shows the reason.

These files are test versions. The Play Store and App Store need separately signed builds.
