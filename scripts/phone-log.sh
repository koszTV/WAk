#!/usr/bin/env bash
# Podgląd na żywo podczas próby na telefonie (połączenie przychodzące, powiadomienie od firmy).
# Pokazuje tylko rodzaj i ważność powiadomień WAka, stan ekranu i błędy aplikacji. Bez nazw, numerów i treści.
# Użycie: scripts/phone-log.sh [plik]     zakończenie: Ctrl+C
set -u
PKG="${PKG:-com.wak.app}"; OUT="${1:-}"
adb get-state >/dev/null 2>&1 || { echo "Telefon niepodłączony (adb devices)"; exit 1; }
say() { local line; line="$(date +%H:%M:%S)  $*"; echo "$line"; [ -z "$OUT" ] || echo "$line" >>"$OUT"; }
state() {
  adb shell 'dumpsys notification; echo "@@"; dumpsys power | grep -m1 mWakefulness=; dumpsys window | grep -m1 mCurrentFocus; dumpsys audio | grep -m1 -E "mMode|Audio mode"; pidof '"$PKG" 2>/dev/null | awk -v pkg="$PKG" '
    function flush() { if (rec) print "powiadomienie kanał=" ch " ważność=" imp " rodzaj=" (cat == "" ? "-" : cat) " na-cały-ekran=" full " nr=" id; rec = 0 }
    /^@@/ { flush(); tail = 1; next }
    tail && /mWakefulness=/ { sub(/.*=/, ""); print "ekran " $0; next }
    tail && /mCurrentFocus/ { print "na wierzchu " (index($0, pkg) ? "WAk" : "inny ekran"); next }
    tail && /[Mm]ode/ { if (match($0, /mMode=[0-9]+/)) { m = substr($0, RSTART + 6, RLENGTH - 6); print "dźwięk " (m == 0 ? "zwykły" : m == 1 ? "dzwonek" : m >= 2 ? "rozmowa" : m) } next }
    tail && /^[0-9 ]+$/ { print "proces WAka działa"; next }
    / NotificationRecord\(/ { flush(); if (index($0, "pkg=" pkg " ")) { rec = 1; ch = "?"; cat = ""; full = "nie"; imp = $0; sub(/.*importance=/, "", imp); sub(/ .*/, "", imp); n++; id = n } next }
    /mArchive=|^  [A-Z][A-Za-z ]*List:/ { flush() }
    rec && /fullscreenIntent=/ && !/=null/ { full = "tak" }
    rec && /category=/ { c = $0; sub(/.*category=/, "", c); sub(/[^a-z_].*/, "", c); if (c != "") cat = c }
    rec && /mId=/ { c = $0; sub(/.*mId=\x27/, "", c); sub(/\x27.*/, "", c); ch = c }'
}
trap 'trap - EXIT; pkill -P $$; exit 0' INT TERM EXIT
since="$(adb shell "date '+%m-%d %H:%M:%S.000'" | tr -d '\r')"
adb logcat -T "$since" -v tag -s WAk:W AndroidRuntime:E ActivityManager:E 2>/dev/null | grep --line-buffered -E "WAk|com\.wak\.app" | grep --line-buffered -oE "^./[A-Za-z]+ *(\([ 0-9]+\))?: (Odmowa mikrofonu lub kamery|Nie udało się sprawdzić nowości|Nieprawidłowa zapisana paczka|Process: com\.wak\.app|ANR in com\.wak\.app)" | while read -r line; do say "dziennik: $line"; done &
say "Start. Możesz zaczynać próbę."
old=""
while :; do
  new="$(state)"
  if [ "$new" != "$old" ]; then
    diff <(echo "$old") <(echo "$new") | sed -n 's/^> /+ /p; s/^< /- /p' | grep -v '^[+-] $' | while read -r line; do say "$line"; done
    old="$new"
  fi
  sleep 0.7
done
