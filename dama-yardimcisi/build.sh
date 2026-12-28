#!/bin/bash
# APK'yı Google SDK'sı olmadan derler.
# Gerekenler (Ubuntu): apt install aapt2 dalvik-exchange zipalign apksigner openjdk
#   ANDROID_JAR : Robolectric'in android-all jar'ı (Maven Central: org.robolectric:android-all:14-robolectric-10818077)
#   VERI        : motorun tabloları (us.eval rus.eval us.ends rus.ends)
#   ANAHTAR     : imza anahtarı (.p12), ANAHTAR_SIFRE : şifresi; ikisi de depoya konmaz
set -euo pipefail
cd "$(dirname "$0")"
: "${ANDROID_JAR:?}" "${VERI:?}" "${ANAHTAR:?}" "${ANAHTAR_SIFRE:?}"
SURUM=$(cat surum.txt)            # 1.0.0
KOD=$(echo "$SURUM" | awk -F. '{print $1*10000+$2*100+$3}')
O=${CIKTI:-build}; rm -rf "$O"; mkdir -p "$O/gen" "$O/cls" "$O/assets"
cp "$VERI"/{us,rus}.{eval,ends} "$O/assets/"

aapt2 compile --dir android/res -o "$O/res.zip"
aapt2 link -I "$ANDROID_JAR" --manifest android/AndroidManifest.xml -A "$O/assets" --java "$O/gen" \
  --min-sdk-version 26 --target-sdk-version 34 --version-code "$KOD" --version-name "$SURUM" -o "$O/ham.apk" "$O/res.zip"
javac -encoding UTF-8 --release 8 -cp "$ANDROID_JAR" -Xlint:-options -d "$O/cls" \
  $(find "$O/gen" src android/src -name '*.java')
dalvik-exchange --dex --min-sdk-version=26 --output="$O/classes.dex" "$O/cls"
(cd "$O" && zip -q -9 ham.apk classes.dex)
zipalign -f -p 4 "$O/ham.apk" "$O/hizali.apk"
apksigner sign --ks "$ANAHTAR" --ks-type PKCS12 --ks-pass env:ANAHTAR_SIFRE --min-sdk-version 26 --out "$O/DamaYardimcisi-$SURUM.apk" "$O/hizali.apk"
apksigner verify --min-sdk-version 26 --print-certs "$O/DamaYardimcisi-$SURUM.apk" | head -3
ls -l "$O/DamaYardimcisi-$SURUM.apk"
sha256sum "$O/DamaYardimcisi-$SURUM.apk"
