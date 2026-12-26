#!/usr/bin/env bash
# The emulator runs the x86_64 engine; this makes sure that the arm64 one for phones is complete in the release.
set -euo pipefail
apk="${1:?APK}"
dir="$(mktemp -d)"; trap 'rm -rf "$dir"' EXIT
unzip -q "$apk" 'lib/*' 'assets/licenses/*' -d "$dir"
libs="$dir/lib/arm64-v8a"
[ "$(ls "$dir/lib")" = arm64-v8a ] || { echo "Unexpected architectures: $(ls "$dir/lib")"; exit 1; }
for name in wakspeech whisper ggml ggml-base c++_shared; do test -s "$libs/lib$name.so" || { echo "Missing lib$name.so"; exit 1; }; done
count="$(ls "$libs" | grep -c '^libggml-cpu-')"
[ "$count" -ge 4 ] || { echo "Only $count processor variants"; exit 1; }
for so in "$libs"/*.so; do
  # Phones with 16 KB memory pages refuse smaller alignment.
  readelf -lW "$so" | awk '$1=="LOAD" && ($NF=="0x1000" || $NF=="0x2000") {bad=1} END {exit bad}' || { echo "$(basename "$so"): 4 KB pages"; exit 1; }
  # Everything it needs must be in the APK or in Android itself.
  for need in $(readelf -d "$so" | sed -n 's/.*NEEDED.*\[\(.*\)\]/\1/p'); do
    case "$need" in libc.so|libm.so|libdl.so|liblog.so|libandroid.so) ;; *) test -e "$libs/$need" || { echo "$(basename "$so") needs missing $need"; exit 1; };; esac
  done
done
test -s "$dir/assets/licenses/whisper.cpp.txt"
ls "$libs" | tr '\n' ' '
echo; echo "Speech engine for arm64: $count processor variants, 16 KB pages, nothing missing."
