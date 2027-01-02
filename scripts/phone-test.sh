#!/usr/bin/env bash
# Runs on an Android emulator in GitHub Actions; prints live what the background page does.
# The APKs are built beforehand, so that the emulator does not compete with Gradle for memory.
set -u
adb install -r -g app/build/outputs/apk/debug/app-debug.apk || exit 1
adb install -r -g app/build/outputs/apk/androidTest/debug/app-debug-androidTest.apk || exit 1
# A freshly started image still updates its own packages (WebView included) and closes apps that use them.
adb shell am start -W -n com.wak.app/.MainActivity
sleep 75
adb logcat -d -b all -v time -s ActivityManager:I | grep -i "com.wak.app.*\(kill\|died\)\|\(kill\|died\).*com.wak.app" | tail -5
adb shell am force-stop com.wak.app
adb shell settings put secure show_ime_with_hard_keyboard 1
adb logcat -c
timeout 2900 adb logcat -b all -v time -s WAkTest:I WAk:I AndroidRuntime:E DEBUG:F libc:F chromium:E cr_AwContents:W OpenGLRenderer:F HWUI:F lowmemorykiller:I &
failed=0
for name in ${PHONE_ONLY:-splashShowsWak plainCardInRecents penguinAboveTheList penguinShowsUpdates liveWallpaperMoves wallpaperBecomesAFile bubbleFrames cameraInACall cameraInAPageThatStartedAtLogin galleryForPictures speakerInACall buttonsOfNotifications buttonsOfACall callOnTheWholeScreen storeOfAddons storeOfNotes speechBecomesText exactSpeechBecomesText keyboardStaysAfterSending ownPictureOnTheHubButton leavingAndReturningManyTimes minimisedPageKeepsRunning closedWindowKeepsListening lostPageProcessDoesNotCloseTheApp}; do
  echo "=== $name"
  class=BackgroundDeliveryTest; case "$name" in *peechBecomesText) class=SpeechRecognitionTest;; storeOf*) class=StoreTest;; buttonsOf*|callOn*) class=NotificationTest;; cameraIn*|speakerIn*|gallery*) class=CameraTest;; splash*|plain*|penguin*|live*|wallpaper*|bubble*) class=BrandTest;; esac
  # Read by the WebView only when the app starts.
  [[ "$name" == live* || "$name" == bubble* ]] && motion=1 || motion=0
  adb shell settings put global animator_duration_scale $motion
  # Live wallpapers follow the tilt: the emulator is turned from side to side meanwhile.
  tilting=""
  if [[ "$name" == live* ]]; then
    ( while :; do adb emu sensor set acceleration 0:8.5:4.9; sleep 4; adb emu sensor set acceleration -4.9:7:4.9; sleep 4; done ) >/tmp/tilt.log 2>&1 & tilting=$!
  fi
  out="$(timeout 1300 adb shell am instrument -w -e class "com.wak.app.$class#$name" com.wak.app.test/androidx.test.runner.AndroidJUnitRunner 2>&1)"
  [ -n "$tilting" ] && { kill "$tilting" 2>/dev/null; tail -2 /tmp/tilt.log; }
  echo "$out" | head -30
  grep -q "OK (1 test)" <<<"$out" && echo "PASS $name" || { echo "FAIL $name"; failed=1; }
  # Why the microphone or the camera was refused: Android and WebView say more than the test sees.
  [[ "$name" == cameraIn* ]] && ! grep -q "OK (1 test)" <<<"$out" && adb logcat -d -b all -v time | grep -iE "permission|appops|audiorecord|cameraservice|cr_|GrantPerm|WAk" | grep -v "WAkTest.*PIC" | tail -60 | cut -c1-260
  grep -q "Process crashed" <<<"$out" && adb logcat -d -b all -v time -s ActivityManager:I | grep -i "kill\|died" | tail -8
  timeout 20 adb shell am force-stop com.wak.app
done
exit $failed
