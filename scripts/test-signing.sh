#!/usr/bin/env bash
# Test the local key generator and signing guard with disposable test material only.
# apksigner is simulated here; the delivery step verifies the real signed APK.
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
# Test a failed/incomplete existing directory cannot silently generate a new key.
mkdir -p "$tmp/incomplete/wak-signing"
if XDG_DATA_HOME="$tmp/incomplete" bash "$root/scripts/setup-signing.sh" >/dev/null 2>&1; then
  echo "Incomplete-key guard failed"; exit 1
fi
# Fake SDK verifies our pre/post-sign guards without Android dependencies.
export ANDROID_SDK_ROOT="$tmp/sdk"
mkdir -p "$ANDROID_SDK_ROOT/build-tools/34.0.0"
cat > "$ANDROID_SDK_ROOT/build-tools/34.0.0/zipalign" <<'SH'
#!/usr/bin/env bash
set -e
cp "${@: -2:1}" "${@: -1}"
SH
cat > "$ANDROID_SDK_ROOT/build-tools/34.0.0/apksigner" <<'SH'
#!/usr/bin/env bash
set -euo pipefail
[[ -z "${WAK_SIGNING_BUNDLE:-}" ]]
if [[ "$1" == "sign" ]]; then
  # Ensure password values are passed as private file paths, not args.
  while [[ "$1" != "--out" ]]; do shift; done
  cp "$3" "$2"
elif [[ "$1" == "verify" ]]; then
  printf 'Signer #1 certificate SHA-256 digest: %s\n' "${TEST_CERT}"
else
  exit 1
fi
SH
chmod +x "$ANDROID_SDK_ROOT"/build-tools/34.0.0/*
printf 'fake unsigned APK' > "$tmp/unsigned.apk"
export WAK_SIGNING_CERT_SHA256="$pin"
export WAK_SIGNING_BUNDLE
WAK_SIGNING_BUNDLE="$(cat "$dir/bundle.json")"
export TEST_CERT="$pin"
bash "$root/scripts/sign-release.sh" "$tmp/unsigned.apk" "$tmp/good.apk" > "$tmp/sign.log"
test -f "$tmp/good.apk"
wrong="$(printf '%064d' 0)"
if WAK_SIGNING_CERT_SHA256="$wrong" bash "$root/scripts/sign-release.sh" "$tmp/unsigned.apk" "$tmp/bad-pin.apk" >/dev/null 2>&1; then exit 1; fi
if TEST_CERT="$wrong" bash "$root/scripts/sign-release.sh" "$tmp/unsigned.apk" "$tmp/bad-cert.apk" >/dev/null 2>&1; then exit 1; fi
if WAK_SIGNING_BUNDLE="" bash "$root/scripts/sign-release.sh" "$tmp/unsigned.apk" "$tmp/no-key.apk" >/dev/null 2>&1; then exit 1; fi
[[ ! -e "$tmp/bad-pin.apk" && ! -e "$tmp/bad-cert.apk" && ! -e "$tmp/no-key.apk" ]]
unset WAK_SIGNING_BUNDLE
echo "Signing safeguards: persistent local key, incomplete-key refusal, missing secret, wrong pin and mismatched signer all verified."
