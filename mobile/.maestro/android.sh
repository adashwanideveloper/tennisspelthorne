#!/bin/bash
# The Android part of .github/workflows/app-screens.yml. The emulator action runs a script line by line, so it is a file.
adb install spelthorne-tennis-android.apk
# The emulator can run the app's ARM code, but React Native looks for its libraries next to the app instead of inside it.
app=$(dirname "$(adb shell pm path com.spelthornecommunitytennis.app | head -1 | cut -d: -f2)")
unzip -qo spelthorne-tennis-android.apk 'lib/arm64-v8a/*' -d libs
copy_libraries() {
  adb root; adb wait-for-device
  [ "$(adb shell whoami | tr -d '\r')" = root ] &&
    adb shell mkdir -p "$app/lib/arm64" && adb push libs/lib/arm64-v8a/. "$app/lib/arm64/" &&
    adb shell "chmod 755 $app/lib $app/lib/arm64 $app/lib/arm64/*; restorecon -R $app/lib; ls $app/lib/arm64/libreactnative.so"
}
# The emulator can go offline for a moment. Without these files the app cannot start, so stop here if it never works.
for try in 1 2 3 4 5 6; do copy_libraries && copied=1 && break; sleep 5; done
[ -n "$copied" ] || { echo 'The libraries could not be copied to the emulator.'; exit 1; }
# On GitHub's slow computers Android's own home screen can hang, and its message then covers the app. Real crashes still land in crash.txt.
adb shell settings put global hide_error_dialogs 1
# Chrome on this Android is from 2023, and its driver has to be just as old.
curl -fsSL -o chromedriver.zip https://chromedriver.storage.googleapis.com/113.0.5672.63/chromedriver_linux64.zip && unzip -qo chromedriver.zip chromedriver
mkdir screens && cd screens
# A tool that crashed can wait for ever, so each part has 20 minutes. An emulator reaches the computer it runs on at 10.0.2.2.
for part in $PARTS; do
  if [ "$part" = browser ]; then timeout 1200 node ../mobile/.maestro/browser.mjs
  else timeout 1200 maestro test -e SERVER=10.0.2.2:8000 "../mobile/.maestro/$part.yaml"
  fi || { adb exec-out screencap -p > "99-$part-stopped-here.png"; touch failed; }
done
adb logcat -b crash -d > crash.txt
grep -q spelthorne crash.txt && touch failed
adb logcat -d | grep -iE 'spelthorne|ReactNative|SoLoader|hermes|FATAL|am_|libc  ' | tail -300 > logcat.txt
