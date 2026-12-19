#!/usr/bin/env bash
# Usage: scripts/build.sh dev|release
#   dev     -> dist/dev/ (dir, id gatekeeper-dev@local, name "Gatekeeper (dev)"). Load its manifest.json via about:debugging.
#   release -> dist/release/ (dir) + dist/gatekeeper-<version>.zip (id from manifest.json). Zip is for manual AMO upload; dir is for web-ext sign.
set -euo pipefail
cd "$(dirname "$0")/.."
FILES=(manifest.json background.js content.js popup.html popup.js options.html options.js options.css theme.css theme.js icon.svg)
DEV_ID="gatekeeper-dev@local"

case "${1:-}" in
  dev)
    rm -rf dist/dev && mkdir -p dist/dev
    cp "${FILES[@]}" dist/dev/
    python3 -I - <<PY
import json
p = "dist/dev/manifest.json"
m = json.load(open(p))
m["browser_specific_settings"]["gecko"]["id"] = "$DEV_ID"
m["name"] += " (dev)"
json.dump(m, open(p, "w"), indent=2)
PY
    echo "Built dist/dev. about:debugging -> Load Temporary Add-on -> dist/dev/manifest.json"
    ;;
  release)
    v=$(python3 -I -c "import json;print(json.load(open('manifest.json'))['version'])")
    rm -rf dist/release && mkdir -p dist/release
    cp "${FILES[@]}" dist/release/
    rm -f "dist/gatekeeper-$v.zip"
    (cd dist/release && zip -q -X "../gatekeeper-$v.zip" "${FILES[@]}")
    echo "Built dist/gatekeeper-$v.zip"
    ;;
  *) echo "usage: $0 dev|release" >&2; exit 1 ;;
esac
