#!/usr/bin/env bash
# promo_screen.sh <page.html> <out.png> : render an HTML screen to a 2x PNG (3200x1800 for a
# 1600x900 page), the size the promo template's Plane expects. For mocked or demo screens; a
# real product is captured from the running app at the same size (deviceScaleFactor 2).
# Chrome: $CHROME, else the usual install paths.
set -euo pipefail
[ $# -eq 2 ] || { sed -n '2,5p' "$0"; exit 2; }
IN="$1"; OUT="$2"
CHROME="${CHROME:-}"
LOCAL=""
[ -n "${LOCALAPPDATA:-}" ] && command -v cygpath >/dev/null && LOCAL="$(cygpath -u "$LOCALAPPDATA")"
for c in "/c/Program Files/Google/Chrome/Application/chrome.exe" \
         "/c/Program Files (x86)/Google/Chrome/Application/chrome.exe" \
         "${LOCAL:+$LOCAL/Google/Chrome/Application/chrome.exe}" \
         "/c/Program Files (x86)/Microsoft/Edge/Application/msedge.exe" \
         "/c/Program Files/Microsoft/Edge/Application/msedge.exe" \
         "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" \
         "$(command -v google-chrome || true)" "$(command -v chrome || true)" \
         "$(command -v chromium || true)" "$(command -v chromium-browser || true)"; do
  [ -z "$CHROME" ] && [ -n "$c" ] && [ -x "$c" ] && CHROME="$c"
done
[ -n "$CHROME" ] || { echo "Chrome or Edge not found: set CHROME" >&2; exit 1; }
mkdir -p "$(dirname "$OUT")"
rm -f "$OUT"
abs() { (cd "$(dirname "$1")" && printf '%s/%s' "$(pwd)" "$(basename "$1")"); }
SRC="$(abs "$IN")"; DST="$(abs "$OUT")"
if command -v cygpath >/dev/null; then URL="file:///$(cygpath -m "$SRC")"; DST="$(cygpath -w "$DST")"; else URL="file://$SRC"; fi
PROFILE="$(mktemp -d)"; PROFILE_ARG="$PROFILE"
command -v cygpath >/dev/null && PROFILE_ARG="$(cygpath -w "$PROFILE")"
"$CHROME" --headless=new --disable-gpu --hide-scrollbars --force-device-scale-factor=2 --window-size=1600,900 \
  --virtual-time-budget=4000 --user-data-dir="$PROFILE_ARG" --screenshot="$DST" "$URL" 2>/dev/null
rm -rf "$PROFILE"
[ -s "$OUT" ] || { echo "no screenshot written to $OUT (Chrome: $CHROME)" >&2; exit 1; }
echo "wrote $OUT"
