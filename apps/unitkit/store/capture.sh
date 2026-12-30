#!/usr/bin/env bash
# Use a clean, unlocked, dedicated API 35 emulator. The captures include system bars.
set -euo pipefail
output=${1:?Provide an empty screenshot output directory}
mkdir -p "$output"
output=$(cd "$output" && pwd)
cd "$(dirname "$0")/.."
if [[ $(adb shell getprop ro.kernel.qemu) != 1 ]]; then
  echo "Store capture requires an emulator." >&2
  exit 1
fi
adb shell getprop ro.product.model
adb shell getprop ro.build.fingerprint
adb shell getprop ro.build.version.release
adb shell wm size 1080x1920
adb shell wm density 420
adb shell input keyevent KEYCODE_WAKEUP
adb shell wm dismiss-keyguard
gradle :app:installDebug :app:installDebugAndroidTest
package=com.unitkit.converter
report=$(adb shell am instrument -w "$package.test/$package.StoreScreenshots")
printf '%s\n' "$report"
grep -q 'Captured four UnitKit screenshots' <<<"$report"
for language in ko-KR en-US; do
  mkdir -p "$output/$language"
  for number in 01 02 03; do
    file="$output/$language/$number.png"
    adb exec-out run-as "$package" cat "files/$language-$number.png" > "$file"
    file "$file" | grep 'PNG image data, 1080 x 1920'
  done
done
