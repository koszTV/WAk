#!/usr/bin/env bash
# Run on YOUR machine. Never upload bundle.json or the keystore to a Git commit.
set -euo pipefail
umask 077
repo="koszTV/WAk"
dir="${XDG_DATA_HOME:-$HOME/.local/share}/wak-signing"
mode="${1:-}"
if [[ -n "$mode" && "$mode" != "--upload" ]]; then
  echo "Użycie: bash setup-signing.sh [--upload]" >&2
  exit 2
fi
command -v python3 >/dev/null || { echo "Potrzebny jest python3." >&2; exit 1; }
if [[ ! -e "$dir" ]]; then
  command -v keytool >/dev/null || { echo "Potrzebny jest keytool (Java JDK, np. openjdk-17-jdk)." >&2; exit 1; }
  mkdir -p "$(dirname "$dir")"
  tmp="$(mktemp -d "$(dirname "$dir")/.wak-signing-XXXXXX")"
  trap 'rm -rf -- "$tmp"' EXIT
  export WAK_SETUP_PASSWORD
  WAK_SETUP_PASSWORD="$(python3 -c 'import secrets; print(secrets.token_hex(24))')"
  keytool -genkeypair -storetype PKCS12 -keystore "$tmp/wak.p12" -alias wak \
    -keyalg RSA -keysize 3072 -validity 12000 -dname "CN=WAk Android, O=WAk" \
    -storepass:env WAK_SETUP_PASSWORD -keypass:env WAK_SETUP_PASSWORD -noprompt
  keytool -exportcert -storetype PKCS12 -keystore "$tmp/wak.p12" -alias wak \
    -storepass:env WAK_SETUP_PASSWORD -file "$tmp/cert.der"
  python3 - "$tmp" <<'PY'
import base64, hashlib, json, os, pathlib, sys
p = pathlib.Path(sys.argv[1])
fingerprint = hashlib.sha256((p / 'cert.der').read_bytes()).hexdigest()
password = os.environ['WAK_SETUP_PASSWORD']
bundle = {'keystore': base64.b64encode((p / 'wak.p12').read_bytes()).decode('ascii'),
          'alias': 'wak', 'storePassword': password, 'keyPassword': password,
          'certificateSha256': fingerprint}
(p / 'bundle.json').write_text(json.dumps(bundle, separators=(',', ':')), encoding='utf-8')
(p / 'certificate.sha256').write_text(fingerprint + '\n', encoding='ascii')
(p / 'cert.der').unlink()
PY
  unset WAK_SETUP_PASSWORD
  # GNU mv -T ensures another invocation cannot nest or replace an existing key.
  mv -T -- "$tmp" "$dir"
  trap - EXIT
else
  [[ -f "$dir/wak.p12" && -f "$dir/bundle.json" && -f "$dir/certificate.sha256" ]] || {
    echo "Niekompletny istniejący katalog $dir. Nie tworzę drugiego klucza; odzyskaj kopię." >&2; exit 1;
  }
  chmod 700 "$dir"
  chmod 600 "$dir/wak.p12" "$dir/bundle.json" "$dir/certificate.sha256"
  python3 - "$dir" <<'PY'
import base64, hashlib, json, pathlib, re, sys
p=pathlib.Path(sys.argv[1])
try:
    b=json.loads((p/'bundle.json').read_text())
    der=(p/'certificate.sha256').read_text().strip()
    assert re.fullmatch(r'[0-9a-f]{64}', der)
    assert b['certificateSha256'] == der
    assert hashlib.sha256(base64.b64decode(b['keystore'], validate=True)).digest()==hashlib.sha256((p/'wak.p12').read_bytes()).digest()
except Exception:
    sys.exit('Dane istniejącej kopii są niespójne. Nie zmieniam klucza.')
PY
fi
fingerprint="$(cat "$dir/certificate.sha256")"
printf '\nKopia prywatna: %s\nPubliczny odcisk SHA-256: %s\n' "$dir" "$fingerprint"
echo "Zabezpiecz cały katalog, np. w zaszyfrowanej kopii offline. Nie wysyłaj bundle.json ani wak.p12 do czatu."
if [[ "$mode" != "--upload" ]]; then
  echo "Aby umieścić klucz w GitHub Secrets: ponownie uruchom skrypt z --upload."
  exit 0
fi
command -v gh >/dev/null || { echo "Brakuje GitHub CLI (gh). Zainstaluj go albo dodaj sekret i zmienną ręcznie zgodnie z README." >&2; exit 1; }
gh auth status --hostname github.com >/dev/null 2>&1 || {
  echo "Najpierw zaloguj GitHub CLI poleceniem: gh auth login --hostname github.com" >&2; exit 1;
}
# Refuse to overwrite an existing secret or certificate. A replaced key breaks updates.
secrets="$(gh secret list --repo "$repo" --json name --jq '.[].name')"
vars="$(gh variable list --repo "$repo" --json name --jq '.[].name')"
if grep -qx 'WAK_SIGNING_BUNDLE' <<< "$secrets"; then
  echo "Sekret WAK_SIGNING_BUNDLE już istnieje. Nie nadpisuję go automatycznie." >&2
  if grep -qx 'WAK_SIGNING_CERT_SHA256' <<< "$vars"; then
    actual="$(gh api --hostname github.com "repos/$repo/actions/variables/WAK_SIGNING_CERT_SHA256" --jq .value)"
    if [[ "$actual" == "$fingerprint" ]]; then
      echo "Publiczny odcisk zgadza się z lokalnym. Uruchamiam kompilację do weryfikacji podpisu."
      gh workflow run build.yml --repo "$repo" --ref feature/wak-hub-v1.1
      exit 0
    fi
  fi
  echo "Sprawdź istniejący klucz i odcisk przed zmianą." >&2; exit 1
fi
if grep -qx 'WAK_SIGNING_CERT_SHA256' <<< "$vars"; then
  actual="$(gh api --hostname github.com "repos/$repo/actions/variables/WAK_SIGNING_CERT_SHA256" --jq .value)"
  [[ "$actual" == "$fingerprint" ]] || { echo "Inny odcisk jest już przypięty. Przerwano." >&2; exit 1; }
else
  # Pin first. If upload fails, rerunning can reuse the same pin and local key.
  gh variable set WAK_SIGNING_CERT_SHA256 --repo "$repo" --body "$fingerprint"
fi
gh secret set WAK_SIGNING_BUNDLE --repo "$repo" < "$dir/bundle.json"
echo "Gotowe: klucz i odcisk skonfigurowane. Nie usuwaj lokalnej kopii."
gh workflow run build.yml --repo "$repo" --ref feature/wak-hub-v1.1
echo "Kompilacja WAk 1.1.2 została zlecona. Sprawdź https://github.com/koszTV/WAk/actions"
