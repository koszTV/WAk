#!/usr/bin/env bash
# Runs on an Android emulator in GitHub Actions; prints live what the background page does.
# The APKs are built beforehand, so that the emulator does not compete with Gradle for memory.
set -u
adb install -r -g app/build/outputs/apk/debug/app-debug.apk || exit 1
adb install -r -g app/build/outputs/apk/androidTest/debug/app-debug-androidTest.apk || exit 1
adb logcat -c
timeout 1500 adb logcat -v time -s WAkTest:I AndroidRuntime:E ActivityManager:W &
failed=0
for name in minimisedPageKeepsRunning closedWindowKeepsListening lostPageProcessDoesNotCloseTheApp; do
  echo "=== $name"
  out="$(timeout 780 adb shell am instrument -w -e class "com.wak.app.BackgroundDeliveryTest#$name" com.wak.app.test/androidx.test.runner.AndroidJUnitRunner 2>&1)"
  echo "$out" | head -30
  grep -q "OK (1 test)" <<<"$out" && echo "PASS $name" || { echo "FAIL $name"; failed=1; }
  timeout 20 adb shell am force-stop com.wak.app
done
exit $failed
