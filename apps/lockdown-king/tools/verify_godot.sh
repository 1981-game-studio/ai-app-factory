#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
engine="${GODOT_BIN:-godot}"
if ! command -v "$engine" >/dev/null; then echo 'Godot 4.4.x executable required; set GODOT_BIN.' >&2; exit 127; fi
"$engine" --version
"$engine" --headless --path . --editor --import
"$engine" --headless --path . --check-only --script res://scripts/main.gd
# Keep _ready() in every Linux test away from the developer's user:// data.
if [[ "$(uname -s)" == Linux ]]; then
    profile="$(mktemp -d /tmp/lk-restart.XXXXXXXX)"
    trap 'rm -rf -- "$profile"' EXIT
    export HOME="$profile" XDG_DATA_HOME="$profile/data"
fi
"$engine" --headless --path . --script res://tests/smoke.gd
"$engine" --headless --path . --script res://tests/smoke_settings.gd
"$engine" --headless --path . --script res://tests/reboot_smoke.gd
"$engine" --headless --path . --script res://tests/evac_smoke.gd

if [[ "$(uname -s)" == Linux ]]; then
    for phase in write read defaults; do
        LK_TEST_PROFILE="$profile" "$engine" --headless --path . --script res://tests/restart.gd -- "$phase"
    done
fi

