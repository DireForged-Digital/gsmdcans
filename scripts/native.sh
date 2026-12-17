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

# Empty is an error, not "unset": fail before `prebuild --clean` deletes anything.
if [ "${APP_VARIANT+set}" = set ] && [ -z "$APP_VARIANT" ]; then
  echo "APP_VARIANT is empty. Unset it or use one of: development, production." >&2
  exit 1
fi

variant=${APP_VARIANT-development}
marker="$platform/.app-variant"

if [ "$(cat "$marker" 2>/dev/null)" != "$variant" ]; then
  expo prebuild --clean --platform "$platform"
  echo "$variant" > "$marker"
fi

exec expo run:"$platform"
