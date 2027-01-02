#!/usr/bin/env bash
# Lists the scripts of this revision with their checksums and signs the list with the key of the APK.
# Only run in a trusted delivery job. Usage: sign-pack.sh OUTPUT (WAK_SIGNING_BUNDLE, WAK_SIGNING_CERT_SHA256)
set -euo pipefail
umask 077
[[ "$#" == 1 ]] || { echo "Usage: sign-pack.sh OUTPUT" >&2; exit 2; }
: "${WAK_SIGNING_BUNDLE:?Missing WAK_SIGNING_BUNDLE}"
: "${WAK_SIGNING_CERT_SHA256:?Missing WAK_SIGNING_CERT_SHA256}"
root="$(cd "$(dirname "$0")/.." && pwd)"
tmp="$(mktemp -d)"
trap 'rm -rf -- "$tmp"' EXIT
python3 - "$tmp" <<'PY'
import base64, json, os, pathlib, sys
p = pathlib.Path(sys.argv[1])
try:
    b = json.loads(os.environ['WAK_SIGNING_BUNDLE'])
    (p / 'wak.p12').write_bytes(base64.b64decode(b['keystore'], validate=True))
    (p / 'pass').write_text(b['storePassword'] + '\n', encoding='utf-8')
except Exception:
    sys.exit('Invalid signing bundle. No pack published.')
PY
unset WAK_SIGNING_BUNDLE
openssl pkcs12 -in "$tmp/wak.p12" -passin "file:$tmp/pass" -nodes -nocerts -out "$tmp/key.pem" 2>/dev/null
openssl pkcs12 -in "$tmp/wak.p12" -passin "file:$tmp/pass" -nokeys -clcerts 2>/dev/null | openssl x509 -out "$tmp/cert.pem"
pin="$(openssl x509 -in "$tmp/cert.pem" -outform DER | sha256sum | cut -d ' ' -f1)"
[[ "$pin" == "$(tr 'A-F' 'a-f' <<< "${WAK_SIGNING_CERT_SHA256}" | tr -d '[:space:]')" ]] || { echo "The certificate is not the one of WAk. No pack published." >&2; exit 1; }
[[ -z "$(git -C "$root" status --porcelain -- plugins)" ]] || { echo "Scripts differ from the commit." >&2; exit 1; }
python3 - "$root" "$tmp/data" "$(git -C "$root" rev-parse HEAD)" "$(git -C "$root" log -1 --format=%ct)" <<'PY'
import hashlib, json, pathlib, re, sys
root, out, revision, serial = pathlib.Path(sys.argv[1]), sys.argv[2], sys.argv[3], int(sys.argv[4])
names = ['List.json'] + [e['file'] for e in json.loads((root / 'plugins/List.json').read_text('utf-8'))]
apk = int(re.search(r'versionCode = (\d+)', (root / 'app/build.gradle.kts').read_text()).group(1))
data = {'format': 1, 'revision': revision, 'serial': serial, 'apk': apk,
        'minApk': 25,  # 1.2.0, the first one that reads this list; raise it when scripts need a newer app
        'files': {n: hashlib.sha256((root / 'plugins' / n).read_bytes()).hexdigest() for n in names}}
pathlib.Path(out).write_text(json.dumps(data, separators=(',', ':')), encoding='utf-8')
PY
{ printf 'WAk script pack v1\n'; cat "$tmp/data"; } > "$tmp/message"
openssl dgst -sha256 -sign "$tmp/key.pem" -out "$tmp/sig" "$tmp/message"
openssl x509 -in "$tmp/cert.pem" -pubkey -noout > "$tmp/pub.pem"
openssl dgst -sha256 -verify "$tmp/pub.pem" -signature "$tmp/sig" "$tmp/message" > /dev/null
mkdir -p "$(dirname "$1")"
printf '{"data":"%s","sig":"%s"}\n' "$(base64 -w0 "$tmp/data")" "$(base64 -w0 "$tmp/sig")" > "$1"
echo "Script pack signed. Certificate SHA-256: $pin"
