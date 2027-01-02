#!/usr/bin/env bash
# Test persistent local key creation and APK signature guards with disposable keys.
set -euo pipefail
umask 077
root="$(cd "$(dirname "$0")/.." && pwd)"
tmp="$(mktemp -d)"
trap 'rm -rf -- "$tmp"' EXIT
export XDG_DATA_HOME="$tmp/local"
bash "$root/scripts/setup-signing.sh" > "$tmp/setup.log" 2>&1
dir="$XDG_DATA_HOME/wak-signing"
pin="$(cat "$dir/certificate.sha256")"
[[ "$pin" =~ ^[0-9a-f]{64}$ ]]
bash "$root/scripts/setup-signing.sh" > "$tmp/setup2.log" 2>&1
[[ "$(cat "$dir/certificate.sha256")" == "$pin" ]]
mkdir -p "$tmp/incomplete/wak-signing"
if XDG_DATA_HOME="$tmp/incomplete" bash "$root/scripts/setup-signing.sh" >/dev/null 2>&1; then
  echo "Incomplete-key guard failed"; exit 1
fi
export WAK_SIGNING_CERT_SHA256="$pin"
export WAK_SIGNING_BUNDLE
WAK_SIGNING_BUNDLE="$(cat "$dir/bundle.json")"
wrong="$(printf '%064d' 0)"
# When provided the build output, use the actual SDK and verify a genuinely
# signed APK in CI, before any production signing secret is made available.
if [[ "$#" == 1 ]]; then
  unsigned="$1"
  test -f "$unsigned"
  bash "$root/scripts/sign-release.sh" "$unsigned" "$tmp/good.apk"
  test -s "$tmp/good.apk"
  if WAK_SIGNING_CERT_SHA256="$wrong" bash "$root/scripts/sign-release.sh" "$unsigned" "$tmp/bad-pin.apk" >/dev/null 2>&1; then exit 1; fi
  if WAK_SIGNING_BUNDLE="" bash "$root/scripts/sign-release.sh" "$unsigned" "$tmp/no-key.apk" >/dev/null 2>&1; then exit 1; fi
  # The same verifier must also refuse a correct signature with a wrong pin.
  sdk="${ANDROID_SDK_ROOT:-${ANDROID_HOME:-}}"
  signer="$(find "$sdk/build-tools" -type f -name apksigner | sort -V | tail -1)"
  verifier_jar="$(dirname "$signer")/lib/apksigner.jar"
  if java --class-path "$verifier_jar" "$root/scripts/VerifyApkSigner.java" "$tmp/good.apk" "$wrong" >/dev/null 2>&1; then
    echo "Wrong APK signer accepted"; exit 1
  fi
  forged="$(python3 -c 'import json,sys; b=json.load(sys.stdin); b["certificateSha256"]=sys.argv[1]; print(json.dumps(b))' "$wrong" < "$dir/bundle.json")"
  if WAK_SIGNING_BUNDLE="$forged" WAK_SIGNING_CERT_SHA256="$wrong" bash "$root/scripts/sign-release.sh" "$unsigned" "$tmp/forged.apk" >/dev/null 2>&1; then exit 1; fi
  [[ ! -e "$tmp/bad-pin.apk" && ! -e "$tmp/no-key.apk" && ! -e "$tmp/forged.apk" ]]
  # Tamper with the ZIP central directory/end record so Android must reject it.
  cp "$tmp/good.apk" "$tmp/tampered.apk"
  python3 - "$tmp/tampered.apk" <<'PY'
import pathlib, sys
p=pathlib.Path(sys.argv[1])
b=bytearray(p.read_bytes())
i=b.rfind(b'PK\x05\x06')
assert i>=0
b[i]=0
p.write_bytes(b)
PY
  if java --class-path "$verifier_jar" "$root/scripts/VerifyApkSigner.java" "$tmp/tampered.apk" "$pin" >/dev/null 2>&1; then
    echo "Tampered APK accepted"; exit 1
  fi
  echo "Real APK signing and verifier rejection tests passed."
elif [[ "$#" != 0 ]]; then
  echo "Usage: test-signing.sh [UNSIGNED_APK]" >&2; exit 2
fi
unset WAK_SIGNING_BUNDLE
echo "Signing safeguards: persistent local key and incomplete-key refusal verified."
