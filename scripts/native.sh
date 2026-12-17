#!/bin/sh
# Builds and runs the app, regenerating the native folder only when APP_VARIANT changed.
# Usage: sh scripts/native.sh <android|ios>
set -eu

platform=$1
variant=${APP_VARIANT:-development}
marker="$platform/.app-variant"

if [ "$(cat "$marker" 2>/dev/null)" != "$variant" ]; then
  expo prebuild --clean --platform "$platform"
  echo "$variant" > "$marker"
fi

exec expo run:"$platform"
