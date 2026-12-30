#!/bin/bash
# The Android part of .github/workflows/app-screens.yml. The emulator action runs a script line by line, so it is a file.
adb install spelthorne-tennis-android.apk
mkdir screens && cd screens
# An emulator reaches the computer it runs on at 10.0.2.2.
maestro test -e SERVER=10.0.2.2:8000 ../mobile/.maestro/screens.yaml || { adb exec-out screencap -p > 99-stopped-here.png; adb logcat -d | tail -300 > logcat.txt; touch failed; }
