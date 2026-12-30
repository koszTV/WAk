#!/usr/bin/env bash
# Opens the app in an iPhone simulator with a mock of the chats and with the real login page; pictures leave through the log.
set -u
cd "$(dirname "$0")/../ios"
# macOS has no "timeout"; a stuck simulator must not take the whole job with its log.
sim() { local most="$1"; shift; perl -e 'alarm shift; exec @ARGV' "$most" xcrun simctl "$@"; }
id="$(xcrun simctl list devices available -j | python3 -c '
import json,sys,re
d=json.load(sys.stdin)["devices"]; best=None
for rt in sorted(d,key=lambda r:[int(x) for x in re.findall(r"\d+",r)]):
    if "iOS" in rt:
        for x in d[rt]:
            if x["name"].startswith("iPhone") and "SE" not in x["name"]: best=(rt,x); 
print(best[1]["udid"]); print(best[0],best[1]["name"],file=sys.stderr)')"
sim 120 boot "$id"; sim 420 bootstatus "$id" -b >/dev/null; echo "booted after ${SECONDS}s"
app_dir=build/Build/Products/Debug-iphonesimulator/WAk.app
sim 240 install "$id" "$app_dir" || { echo "not installed"; exit 1; }; echo "installed after ${SECONDS}s"
fresh() { sim 60 uninstall "$id" com.kosztv.wak; sim 240 install "$id" "$app_dir"; }
export SIMCTL_CHILD_WAK_PROBE="$PWD/test/probe.js"
failed=0
run() { # name, check, mock
  echo "=== $1"
  export SIMCTL_CHILD_WAK_CHECK="$PWD/test/$2" SIMCTL_CHILD_WAK_MOCK="${3:+$PWD/test/$3}"
  [ -n "${3:-}" ] || unset SIMCTL_CHILD_WAK_MOCK
  xcrun simctl launch --console-pty --terminate-running-process "$id" com.kosztv.wak > /tmp/app.log 2>&1 & local app=$! seen=0 result="" until=$((SECONDS+420))
  while [ "$SECONDS" -lt "$until" ]; do
    while IFS= read -r line; do
      seen=$((seen+1)); case "$line" in *"WAK "*) echo "${line#*WAK }" | tr -d '\r' ;; esac
      case "$line" in
        *"SHOT "*) shot="$(echo "${line##*SHOT }" | tr -d '\r')"; sim 30 io "$id" screenshot --type=jpeg "/tmp/$shot.jpg" >/dev/null 2>&1; sips -Z 900 -s formatOptions 60 "/tmp/$shot.jpg" >/dev/null 2>&1; base64 -i "/tmp/$shot.jpg" | tr -d '\n' | fold -w 3000 | awk -v n="$shot" '{print "PIC " n " " NR-1 " " $0}'; echo ;;
        *"RESULT "*) result="$line" ;;
      esac
    done < <(tail -n +$((seen+1)) /tmp/app.log)
    [ -n "$result" ] && break; kill -0 $app 2>/dev/null || { echo "the app ended"; tail -5 /tmp/app.log; break; }; sleep 0.5
  done
  [ -n "$result" ] || { echo "no result in 420 s, last lines:"; tail -25 /tmp/app.log | cut -c1-300; }
  sim 30 terminate "$id" com.kosztv.wak >/dev/null 2>&1
  case "$result" in *"RESULT PASS"*) echo "PASS $1 after ${SECONDS}s";; *) echo "FAIL $1"; failed=1;; esac
}
case "${IOS_TRY:-all}" in
  why) # which part of the app upsets the login page
    fresh; SIMCTL_CHILD_WAK_PLAIN=1 run plain login.js
    fresh; run wak login.js
    exit 0 ;;
  login) fresh; run login login.js ;;
  update) export SIMCTL_CHILD_WAK_OLD=1; run update update.js mock.html ;;
  *) run login login.js; ( export SIMCTL_CHILD_WAK_OLD=1; run update update.js mock.html; exit $failed ) || failed=1; fresh; run chats check.js mock.html; run again check.js mock.html ;;
esac
exit $failed
