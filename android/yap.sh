#!/bin/bash
# APK ýygnaýar: ./yap.sh <android-sdk> <açar.p12> <açar paroly faýly> <çykyş.apk>
# Gradle gerek däl: aapt2 + javac + d8 + zipalign + apksigner. Açar faýly ammara goýulmaýar.
# SYNAG=1 ./yap.sh …: synag üçin (brauzer gurallary bilen barlap bolýar), paýlamak üçin däl.
set -euo pipefail
SDK=$1; ACAR=$2; PAROL=$3; CIKIS=$4; BT=$SDK/build-tools/34.0.0; AJ=$SDK/platforms/android-34/android.jar
YER=$(cd "$(dirname "$0")" && pwd); KOK=$(dirname "$YER"); T=$(mktemp -d); trap 'rm -rf "$T"' EXIT
mkdir -p "$T/assets" "$T/gen" "$T/cls"; cp "$KOK/asgabat.html" "$T/assets/"; cp -r "$KOK/asgabat" "$T/assets/"
"$BT/aapt2" compile --dir "$YER/res" -o "$T/res.zip"
"$BT/aapt2" link ${SYNAG:+--debug-mode} -o "$T/oyun.apk" -I "$AJ" --manifest "$YER/AndroidManifest.xml" -A "$T/assets" --java "$T/gen" "$T/res.zip"
javac -nowarn -source 8 -target 8 -bootclasspath "$AJ:$BT/core-lambda-stubs.jar" -d "$T/cls" $(find "$YER/java" "$T/gen" -name '*.java') 2>&1 | grep -v "warning\|^1 \|^[0-9]* warn" || true
"$BT/d8" --release --lib "$AJ" --min-api 24 --output "$T" $(find "$T/cls" -name '*.class')
(cd "$T" && zip -q -j oyun.apk classes.dex)
"$BT/zipalign" -f -p 4 "$T/oyun.apk" "$T/duz.apk"
"$BT/apksigner" sign --ks "$ACAR" --ks-pass "file:$PAROL" --out "$CIKIS" "$T/duz.apk"
"$BT/apksigner" verify --min-sdk-version 24 "$CIKIS" && ls -l "$CIKIS"
