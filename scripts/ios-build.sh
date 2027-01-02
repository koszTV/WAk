#!/usr/bin/env bash
# Builds the iPhone app: "sim" for the simulator, "phone" for an unsigned .ipa that everyone signs with his own Apple ID.
set -euo pipefail
cd "$(dirname "$0")/../ios"
# Which scripts the app carries. A downloaded pack is used only when it is newer.
git log -1 --format='{"revision":"%H","serial":%ct}' > WAk/js/bundle.json
command -v xcodegen >/dev/null || brew install xcodegen >/dev/null
xcodegen generate --quiet
if [ "$1" = sim ]; then
  # WhatsApp keeps its keys in the database of the page and iOS seals them with the keychain. An unsigned app has none.
  xcodebuild -project WAk.xcodeproj -scheme WAk -configuration Debug -sdk iphonesimulator -derivedDataPath build -quiet CODE_SIGN_IDENTITY=- CODE_SIGN_STYLE=Manual CODE_SIGN_ENTITLEMENTS=test/Simulator.entitlements ARCHS="$(uname -m)" ONLY_ACTIVE_ARCH=NO build
else
  xcodebuild -project WAk.xcodeproj -scheme WAk -configuration Release -sdk iphoneos -derivedDataPath build -quiet CODE_SIGNING_ALLOWED=NO CODE_SIGNING_REQUIRED=NO build
  rm -rf Payload WAk-iOS.ipa && mkdir Payload && cp -R build/Build/Products/Release-iphoneos/WAk.app Payload/
  test -f Payload/WAk.app/plugins/List.json && test -f Payload/WAk.app/js/shim.js && test -s Payload/WAk.app/js/bundle.json
  zip -qry WAk-iOS.ipa Payload && rm -rf Payload && ls -la WAk-iOS.ipa && shasum -a 256 WAk-iOS.ipa
fi
