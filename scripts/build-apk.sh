#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
: "${JAVA_HOME:?Set JAVA_HOME to JDK 17}"
: "${ANDROID_HOME:?Set ANDROID_HOME to Android SDK}"
export PATH="$JAVA_HOME/bin:$PATH"
BUILD_TOOLS="$(find "$ANDROID_HOME/build-tools" -mindepth 1 -maxdepth 1 -type d | sort -V | tail -1)"
PLATFORM="$(find "$ANDROID_HOME/platforms" -mindepth 1 -maxdepth 1 -type d | sort -V | tail -1)"
ANDROID_JAR="$PLATFORM/android.jar"
BUILD="$ROOT/android/build/manual"
ASSETS="$BUILD/assets"
OUT_DIR="$ROOT/dist"
mkdir -p "$BUILD/gen" "$BUILD/classes" "$BUILD/dex" "$ASSETS/src" "$ASSETS/assets" "$OUT_DIR"
cp "$ROOT/index.html" "$ROOT/styles.css" "$ROOT/manifest.webmanifest" "$ROOT/service-worker.js" "$ASSETS/"
cp "$ROOT/src/agri-core.js" "$ROOT/src/app.js" "$ASSETS/src/"
cp "$ROOT/assets/icon.svg" "$ASSETS/assets/"

"$BUILD_TOOLS/aapt2" compile --dir "$ROOT/android/app/src/main/res" -o "$BUILD/compiled-res.zip"
"$BUILD_TOOLS/aapt2" link \
  -o "$BUILD/unsigned.apk" \
  -I "$ANDROID_JAR" \
  --manifest "$ROOT/android/app/src/main/AndroidManifest.xml" \
  --java "$BUILD/gen" \
  -A "$ASSETS" \
  --min-sdk-version 26 \
  --target-sdk-version 35 \
  --version-code 1 \
  --version-name 1.0 \
  "$BUILD/compiled-res.zip"

find "$ROOT/android/app/src/main/java" "$BUILD/gen" -name '*.java' > "$BUILD/sources.txt"
javac -source 17 -target 17 -cp "$ANDROID_JAR" -d "$BUILD/classes" @"$BUILD/sources.txt"
find "$BUILD/classes" -name '*.class' > "$BUILD/classes.txt"
"$BUILD_TOOLS/d8" --lib "$ANDROID_JAR" --output "$BUILD/dex" @"$BUILD/classes.txt"
python3 - "$BUILD/unsigned.apk" "$BUILD/dex/classes.dex" <<'PY'
import sys, zipfile
apk, dex = sys.argv[1], sys.argv[2]
with zipfile.ZipFile(apk, 'a', compression=zipfile.ZIP_DEFLATED) as z:
    z.write(dex, 'classes.dex')
PY
"$BUILD_TOOLS/zipalign" -f 4 "$BUILD/unsigned.apk" "$BUILD/aligned.apk"
KEYSTORE="$ROOT/android/debug.keystore"
if [[ ! -f "$KEYSTORE" ]]; then
  keytool -genkeypair -v -keystore "$KEYSTORE" -storepass android -alias agrisense -keypass android \
    -keyalg RSA -keysize 2048 -validity 10000 -dname "CN=Vinay, OU=AgriSense AI, O=Built by Vinay, L=Bangalore, C=IN" >/dev/null
fi
"$BUILD_TOOLS/apksigner" sign --ks "$KEYSTORE" --ks-pass pass:android --key-pass pass:android \
  --out "$OUT_DIR/AgriSense-AI-by-Vinay.apk" "$BUILD/aligned.apk"
"$BUILD_TOOLS/apksigner" verify --verbose "$OUT_DIR/AgriSense-AI-by-Vinay.apk"
ls -lh "$OUT_DIR/AgriSense-AI-by-Vinay.apk"
