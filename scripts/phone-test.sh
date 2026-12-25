#!/usr/bin/env bash
# Runs on an Android emulator in GitHub Actions; prints what the background page did.
set -u
adb logcat -c
gradle connectedDebugAndroidTest --stacktrace
result=$?
adb logcat -d -s WAkTest:I AndroidRuntime:E TestRunner:I | tail -150
exit $result
