#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
: "${ANDROID_HOME:?SDK 35}" "${KOTLIN_LIB:?compiler jars}" "${OUT:?external output directory}"
SDK=${PLATFORM:-$ANDROID_HOME/platforms/android-35/android.jar}
BT=${BUILD_TOOLS:-$ANDROID_HOME/build-tools/35.0.0}
mkdir -p "$OUT"
job=$(mktemp -d)
trap 'rm -rf "$job"' EXIT
source ./engine.sh
java -cp "$KOTLIN_LIB/*" org.jetbrains.kotlin.cli.jvm.K2JVMCompiler -no-stdlib -no-reflect -jvm-target 17 -classpath "$SDK:$KOTLIN_LIB/kotlin-stdlib.jar" core/*.kt "$job"/engine/*.kt src/main/kotlin/*.kt -d "$job/app.jar"
"$BT/aapt2" link -I "$SDK" --manifest src/main/AndroidManifest.xml --version-code 1 --version-name 0.1-lab -o "$job/base.apk"
java -cp "${R8_JAR:?R8 8.9.35}" com.android.tools.r8.D8 --min-api 33 --lib "$SDK" --output "$job" "$job/app.jar" "$KOTLIN_LIB/kotlin-stdlib.jar"
(cd "$job" && zip -q base.apk classes*.dex)
"$BT/zipalign" -f -p 4 "$job/base.apk" "$job/aligned.apk"
if ! test -f "$OUT/nr04-debug.jks"; then
  (umask 077; keytool -genkeypair -keystore "$OUT/nr04-debug.jks" -storepass android -keypass android -keyalg RSA -keysize 2048 -validity 365 -alias androiddebugkey -dname "CN=Android Debug,O=NR04 LAB,C=PL")
fi
apk="$OUT/NR04-debug.apk"
"$BT/apksigner" sign --ks "$OUT/nr04-debug.jks" --ks-pass pass:android --out "$apk" "$job/aligned.apk"
"$BT/apksigner" verify --verbose --print-certs "$apk"
"$BT/zipalign" -c 4 "$apk"
"$BT/aapt2" dump badging "$apk" | head -n 12 || true
sha256sum "$apk"
