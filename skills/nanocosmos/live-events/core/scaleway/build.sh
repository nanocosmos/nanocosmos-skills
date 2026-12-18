#!/usr/bin/env bash
# Build the Scaleway Function zip from a built site.
# Usage: bash core/scaleway/build.sh OUTPUT_DIR     (OUTPUT_DIR = where build_site.py wrote worker.js)
# Result: OUTPUT_DIR/scaleway-function.zip (runtime node22, handler "handler.handle")
set -euo pipefail
SKILL="$(cd "$(dirname "$0")/../.." && pwd)"
OUT="$(cd "$1" && pwd)"
WORK="$(mktemp -d)"
cp "$SKILL/core/scaleway/handler.js" "$SKILL/core/scaleway/d1-pg.js" "$WORK/"
python3 "$SKILL/scripts/make_node_site.py" "$OUT/worker.js" "$WORK/site.mjs"
cd "$WORK"
npm init -y >/dev/null
npm i --silent pg@8 esbuild@0.24 >/dev/null
npx esbuild handler.js --bundle --platform=node --target=node22 --format=cjs --external:pg-native --outfile=dist/handler.js --log-level=warning
(cd dist && rm -f "$OUT/scaleway-function.zip" && zip -q -9 "$OUT/scaleway-function.zip" handler.js)
rm -rf "$WORK"
echo "Built $OUT/scaleway-function.zip"
