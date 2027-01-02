#!/usr/bin/env bash
# For the unit tests: a pack signed with a disposable key. Usage: pack-fixture.sh FOLDER
set -euo pipefail
root="$(cd "$(dirname "$0")/.." && pwd)"
export XDG_DATA_HOME="$1/key"
bash "$root/scripts/setup-signing.sh" > /dev/null 2>&1
WAK_SIGNING_BUNDLE="$(cat "$XDG_DATA_HOME/wak-signing/bundle.json")" WAK_SIGNING_CERT_SHA256="$(cat "$XDG_DATA_HOME/wak-signing/certificate.sha256")" \
  bash "$root/scripts/sign-pack.sh" "$1/pack.json" > /dev/null
python3 - "$XDG_DATA_HOME/wak-signing/bundle.json" "$1" <<'PY'
import base64, json, pathlib, subprocess, sys
b, out = json.load(open(sys.argv[1])), pathlib.Path(sys.argv[2])
(out / 'k.p12').write_bytes(base64.b64decode(b['keystore']))
pem = subprocess.run(['openssl', 'pkcs12', '-in', out / 'k.p12', '-passin', 'pass:' + b['storePassword'], '-nokeys', '-clcerts'], check=True, capture_output=True).stdout
(out / 'cert.der').write_bytes(subprocess.run(['openssl', 'x509', '-outform', 'DER'], input=pem, check=True, capture_output=True).stdout)
PY
