#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
engine="${GODOT_BIN:-godot}"
if ! command -v "$engine" >/dev/null; then echo 'Godot 4.4.x executable required; set GODOT_BIN.' >&2; exit 127; fi
"$engine" --version
"$engine" --headless --path . --editor --import
"$engine" --headless --path . --check-only --script res://scripts/main.gd
"$engine" --headless --path . --script res://tests/smoke.gd
"$engine" --headless --path . --script res://tests/smoke_settings.gd
