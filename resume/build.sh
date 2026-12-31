#!/bin/sh
# Regenerates the downloadable PDF from resume/index.html using headless Chrome.
set -e
cd "$(dirname "$0")"
CHROME="${CHROME:-/Applications/Google Chrome.app/Contents/MacOS/Google Chrome}"
PROFILE="$(mktemp -d)"
trap 'rm -rf "$PROFILE"' EXIT
"$CHROME" --headless=new --user-data-dir="$PROFILE" --no-first-run --no-pdf-header-footer \
  --virtual-time-budget=10000 --print-to-pdf="$PWD/Adis-Nabawi-Resume.pdf" "file://$PWD/index.html"
