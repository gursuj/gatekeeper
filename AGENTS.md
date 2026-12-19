# Gatekeeper

Firefox-only MV3 extension. Plain JS, no bundler, no runtime dependencies. `web-ext` is a pinned dev dependency (signing/lint only). Use `browser.*`, not `chrome.*`.

- Run: `scripts/build.sh dev`, then load `dist/dev/manifest.json` via `about:debugging`. See README.
- Storage is `browser.storage.local`. Tab unlocks use `storage.session`.
- Privacy: log domains only, never full URLs.
- Time slots are a hard barrier. Keep the unlock rules enforced in `background.js`, not the content script.
- Don't add friction-free ways to unblock (e.g. an unblock button in the popup).
- Never commit AMO API keys. They live in the gitignored `.env` (`WEB_EXT_API_KEY`, `WEB_EXT_API_SECRET`), read by `scripts/sign.sh`. Don't read or print that file.
- User-facing text: natural and short.
- IDs: `manifest.json` holds the published ID. Dev builds get `gatekeeper-dev@local` via `scripts/build.sh dev`. Never load the repo root manifest for dev.
