#!/bin/sh
# Builds and runs the app, regenerating the native folder only when APP_VARIANT changed.
# Usage: sh scripts/native.sh <android|ios>
set -eu

platform=${1-}
case "$platform" in
  android | ios) ;;
  *)
    echo "Usage: sh scripts/native.sh <android|ios>" >&2
    exit 1
    ;;
esac

# Reading the config rejects an empty or unknown APP_VARIANT (see src/config/variant.ts).
# Check on every run: inside the `if` below, an empty APP_VARIANT matches a missing marker.
expo config --type public > /dev/null

variant=${APP_VARIANT-development}
marker="$platform/.app-variant"

if [ "$(cat "$marker" 2>/dev/null)" != "$variant" ]; then
  expo prebuild --clean --platform "$platform"
  echo "$variant" > "$marker"
fi

exec expo run:"$platform"
