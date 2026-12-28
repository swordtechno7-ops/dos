#!/bin/bash
# Builds dist/Vake-Rush.apk from dist/Alpine-Rush-V21.html.
# Needs: apt install aapt apksigner zipalign dalvik-exchange libandroid-23-java default-jdk-headless
# Signing: export VAKE_KEYSTORE=/path/to/keystore and VAKE_KEYSTORE_PASS. Keep that file:
# Android only installs an update that is signed with the same key. Never commit it.
set -euo pipefail
cd "$(dirname "$0")/.."
: "${VAKE_KEYSTORE:?Set VAKE_KEYSTORE to your signing key}" "${VAKE_KEYSTORE_PASS:?Set VAKE_KEYSTORE_PASS}"
code=${VERSION_CODE:-1}; name=${VERSION_NAME:-21.0}
jar=${ANDROID_JAR:-/usr/lib/android-sdk/platforms/android-23/android.jar}
out=$(mktemp -d); trap 'rm -rf "$out"' EXIT
mkdir -p "$out/assets" "$out/classes"
cp dist/Alpine-Rush-V21.html "$out/assets/index.html"
javac -nowarn --release 8 -cp "$jar" -d "$out/classes" $(find android/src -name '*.java') 2>/dev/null ||
 javac -nowarn -source 8 -target 8 -bootclasspath "$jar" -d "$out/classes" $(find android/src -name '*.java')
(cd "$out" && dalvik-exchange --dex --min-sdk-version=24 --output=classes.dex classes)
aapt package -f -M android/AndroidManifest.xml -S android/res -A "$out/assets" -I "$jar" \
 --min-sdk-version 24 --target-sdk-version 34 --version-code "$code" --version-name "$name" -F "$out/raw.apk"
(cd "$out" && aapt add raw.apk classes.dex >/dev/null)
zipalign -f 4 "$out/raw.apk" "$out/aligned.apk"
apksigner sign --ks "$VAKE_KEYSTORE" --ks-pass env:VAKE_KEYSTORE_PASS --out dist/Vake-Rush.apk "$out/aligned.apk"
rm -f dist/Vake-Rush.apk.idsig
ls -l dist/Vake-Rush.apk
