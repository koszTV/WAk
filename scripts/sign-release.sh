#!/usr/bin/env bash
# Only run in a trusted delivery job. No secrets reach Gradle or the APK artifact.
set -euo pipefail
umask 077
[[ "$#" == 2 ]] || { echo "Usage: sign-release.sh UNSIGNED_APK FINAL_APK" >&2; exit 2; }
input="$1"
output="$2"
[[ -f "$input" && ! -e "$output" ]] || { echo "Missing unsigned APK or output already exists." >&2; exit 1; }
: "${WAK_SIGNING_BUNDLE:?Missing WAK_SIGNING_BUNDLE GitHub secret}"
: "${WAK_SIGNING_CERT_SHA256:?Missing pinned WAK_SIGNING_CERT_SHA256 repository variable}"
sdk="${ANDROID_SDK_ROOT:-${ANDROID_HOME:-}}"
[[ -d "$sdk/build-tools" ]] || { echo "Android SDK build tools are unavailable." >&2; exit 1; }
signer="$(find "$sdk/build-tools" -type f -name apksigner | sort -V | tail -1)"
[[ -n "$signer" && -x "$signer" ]] || { echo "apksigner is unavailable." >&2; exit 1; }
aligner="$(dirname "$signer")/zipalign"
[[ -x "$aligner" ]] || { echo "zipalign is unavailable." >&2; exit 1; }
tmp="$(mktemp -d)"
trap 'rm -rf -- "$tmp"' EXIT
python3 - "$tmp" <<'PY'
import base64, json, os, pathlib, re, sys
p=pathlib.Path(sys.argv[1])
def fail():
    sys.exit('Invalid signing bundle or certificate pin. No APK published.')
try:
    b=json.loads(os.environ['WAK_SIGNING_BUNDLE'])
    pin=os.environ['WAK_SIGNING_CERT_SHA256'].strip().lower()
    if not re.fullmatch(r'[0-9a-f]{64}', pin) or b['certificateSha256'] != pin:
        fail()
    alias=b['alias']
    if not re.fullmatch(r'[A-Za-z0-9._-]{1,64}', alias): fail()
    for f, key in [('store.pass','storePassword'), ('key.pass','keyPassword')]:
        v=b[key]
        if not isinstance(v,str) or not v or len(v)>512 or '\n' in v or '\r' in v or '\x00' in v: fail()
        (p/f).write_text(v+'\n', encoding='utf-8')
    data=base64.b64decode(b['keystore'],validate=True)
    if not 0 < len(data) <= 48000: fail()
    (p/'wak.p12').write_bytes(data)
    (p/'alias').write_text(alias,encoding='ascii')
    (p/'pin').write_text(pin,encoding='ascii')
except Exception:
    fail()
PY
# Avoid inheriting the encrypted bundle into child processes. Password files are private
# and removed with the temporary directory, including on failure.
unset WAK_SIGNING_BUNDLE
# Verify the real certificate in the keystore before signing, not just the
# bundle's metadata. Both fingerprints are public, never print key material.
expected="$(cat "$tmp/pin")"
keytool -exportcert -storetype PKCS12 -keystore "$tmp/wak.p12" \
  -alias "$(cat "$tmp/alias")" -storepass:file "$tmp/store.pass" \
  -file "$tmp/cert.der"
key_cert="$(sha256sum "$tmp/cert.der" | cut -d ' ' -f1)"
if [[ "$key_cert" != "$expected" ]]; then
  printf 'Keystore certificate mismatch. Expected: %s; actual: %s\n' "$expected" "$key_cert" >&2
  exit 1
fi
printf 'Keystore certificate verified: %s\n' "$key_cert"
"$aligner" -f -p 4 "$input" "$tmp/aligned.apk"
"$signer" sign --ks "$tmp/wak.p12" --ks-key-alias "$(cat "$tmp/alias")" \
  --ks-pass "file:$tmp/store.pass" --key-pass "file:$tmp/key.pass" \
  --out "$tmp/signed.apk" "$tmp/aligned.apk"
"$signer" verify --verbose --print-certs "$tmp/signed.apk" > "$tmp/verify.txt"
# Accept formatting differences between Android build-tools versions, while
# requiring exactly one signer with the pinned SHA-256 certificate digest.
actual="$(python3 - "$tmp/verify.txt" "$expected" <<'PYVERIFY'
import pathlib, re, sys
report = pathlib.Path(sys.argv[1]).read_text(encoding="utf-8")
expected = sys.argv[2]
matches = re.findall(
    r"^\s*Signer\s+#(\d+)\s+certificate\s+SHA-?256\s+digest\s*:\s*([^\r\n]+)",
    report, re.IGNORECASE | re.MULTILINE
)
digests = [(number, re.sub(r"[:\s]", "", value).lower()) for number, value in matches]
if digests != [("1", expected)]:
    print("APK certificate verification failed; expected SHA-256: " + expected, file=sys.stderr)
    for number, digest in digests:
        if re.fullmatch(r"[a-f0-9]{64}", digest):
            print(f"Signer #{number} certificate SHA-256: {digest}", file=sys.stderr)
    print(f"Recognized signer digest records: {len(digests)}", file=sys.stderr)
    sys.exit(1)
print(expected)
PYVERIFY
)"
mkdir -p "$(dirname "$output")"
mv -- "$tmp/signed.apk" "$output"
printf 'APK signature verified. Certificate SHA-256: %s\n' "$actual"
