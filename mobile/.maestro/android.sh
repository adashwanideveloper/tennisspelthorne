#!/bin/bash
# The Android part of .github/workflows/app-screens.yml. The emulator action runs a script line by line, so it is a file.
adb install spelthorne-tennis-android.apk
# The emulator can run the app's ARM code, but React Native looks for its libraries next to the app instead of inside it.
app=$(dirname "$(adb shell pm path com.spelthornecommunitytennis.app | head -1 | cut -d: -f2)")
unzip -qo spelthorne-tennis-android.apk 'lib/arm64-v8a/*' -d libs
adb root && adb wait-for-device
adb shell mkdir -p "$app/lib/arm64" && adb push libs/lib/arm64-v8a/. "$app/lib/arm64/" && adb shell "chmod 755 $app/lib $app/lib/arm64 $app/lib/arm64/*; restorecon -R $app/lib"
# The emulator is slow, and its own apps would cover ours with "isn't responding" messages.
adb shell settings put global hide_error_dialogs 1
mkdir screens && cd screens
# An emulator reaches the computer it runs on at 10.0.2.2.
maestro test -e SERVER=10.0.2.2:8000 ../mobile/.maestro/screens.yaml || { adb exec-out screencap -p > 99-stopped-here.png; touch failed; }
adb logcat -b crash -d > crash.txt
adb logcat -d | grep -iE 'spelthorne|ReactNative|SoLoader|hermes|FATAL|am_|libc  ' | tail -300 > logcat.txt
