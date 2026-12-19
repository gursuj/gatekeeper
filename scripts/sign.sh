#!/usr/bin/env bash
# Signs an unlisted build on AMO. Reads WEB_EXT_API_KEY (JWT issuer) and WEB_EXT_API_SECRET (JWT secret)
# from the gitignored .env file, or from the environment if already set there.
# Keys: AMO > Tools > Manage API Keys. Never commit them. Bump "version" in manifest.json first.
# Output: dist/signed/*.xpi
set -euo pipefail
cd "$(dirname "$0")/.."
if [ -f .env ]; then
  set -a
  # shellcheck disable=SC1091
  . ./.env
  set +a
fi
: "${WEB_EXT_API_KEY:?set WEB_EXT_API_KEY in .env}"
: "${WEB_EXT_API_SECRET:?set WEB_EXT_API_SECRET in .env}"
scripts/build.sh release
./node_modules/.bin/web-ext sign --source-dir dist/release --artifacts-dir dist/signed --channel unlisted
