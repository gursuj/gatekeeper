# Gatekeeper

Firefox-only MV3 extension. Plain JS, no build, no dependencies. Use `browser.*`, not `chrome.*`.

- Run: load `manifest.json` via `about:debugging`. See README.
- Storage is `browser.storage.local`. Tab unlocks use `storage.session`.
- Privacy: log domains only, never full URLs.
- Time slots are a hard barrier. Keep the unlock rules enforced in `background.js`, not the content script.
- Don't add friction-free ways to unblock (e.g. an unblock button in the popup).
- User-facing text: natural and short.
