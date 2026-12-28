# UnitKit 1.1 (2) Android store screenshots

- Source commit `21823b206bd3ddb0c027cd5f87c9c268b30300bd`, [capture run](https://github.com/1981-game-studio/ai-app-factory/actions/runs/51236028513).
- Clean Android 15 Google APIs x86_64 emulator, API 35, 1080 × 1920 at 420 dpi. Debug APK, default offline configuration, no ads or accounts.
- Run `bash apps/unitkit/store/capture.sh /tmp/captures` on a dedicated emulator. Instrumentation uses the app's WebView controls, verifies displayed values, waits for rendering and takes full-display screenshots through Android UiAutomation.
- Both ko-KR and en-US use 01 for light mode (1500 m → 1.5 km) and 02 for dark mode (25 °C → 77 °F). Only numeric examples were entered.
- Converted opaque Android PNGs to 8-bit RGB via ImageMagick `convert input.png -alpha off -depth 8 PNG24:output.png`. No cropping, compositing or synthetic UI.
- Device model sdk_gphone64_x86_64, Android build AE3A.240806.043/12960925. All four frames reviewed for locale, theme and values.
