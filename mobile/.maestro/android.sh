#!/bin/bash
# The Android part of .github/workflows/app-screens.yml. The emulator action runs a script line by line, so it is a file.
adb install spelthorne-tennis-android.apk
mkdir screens && cd screens
# An emulator reaches the computer it runs on at 10.0.2.2.
maestro test -e SERVER=10.0.2.2:8000 ../mobile/.maestro/screens.yaml || { adb exec-out screencap -p > 99-stopped-here.png; touch failed; }
adb logcat -b crash -d > crash.txt
adb logcat -d | grep -iE 'spelthorne|ReactNative|SoLoader|hermes|FATAL|am_|libc  ' | tail -300 > logcat.txt
