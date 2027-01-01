# Gatekeeper Site Blocker

Gatekeeper is a Firefox extension that blocks distracting sites. When you open a blocked site, you choose how long to unlock it. You can also set time slots (like bedtime) where everything is blocked.

Settings and logs stay in local extension storage. The code makes no network requests.

## Screenshots

![Block screen](docs/screenshots/1-block-screen.png)
![Preferences](docs/screenshots/2-preferences.png)

## Features

- **Blocked domains.** Block a domain and its subdomains. `youtube.com` also covers `m.youtube.com`.
- **Timed unlock.** Pick 5, 15, 30 or 60 minutes, or type your own length up to 24 hours. Timers are per domain.
- **Unlock one page.** "This page only" opens that exact URL. Reloads stay unlocked. Navigating away relocks it. The unlock also ends when the tab closes or Firefox restarts.
- **Wait before unlocking.** A countdown runs first (5 seconds by default). Set it to 0 to skip.
- **Allowed URLs.** Keep specific pages open on a blocked site, like a call link. These don't apply during time slots.
- **Time slots.** Block every site on set days and times, like 22:00 to 06:00. You get one postpone per slot. It unlocks every site for the time you pick, up to the slot's end. Your normal blocked domains stay blocked.
- **Heads-up notification.** A warning before a time slot starts (5 minutes by default, 0 to turn off).
- **Unlock log.** Counts time slot unlocks for the last 7 and 30 days. Entries older than 90 days are dropped, and at most 500 are kept. Only domains are logged, never full URLs.
- **Backup.** Export and import domains, allowed URLs, time slots and settings as JSON.
- **Theme.** System, light or dark. Applies to the options page, popup and block screen.

## Dev and release builds

- `scripts/build.sh dev` builds `dist/dev/` with ID `gatekeeper-dev@local` and name "[DEV] Gatekeeper". Load `dist/dev/manifest.json` via `about:debugging`. It has its own settings and can run next to the signed install. Rerun the script, then click **Reload**, after code changes.
- `scripts/build.sh release` builds `dist/gatekeeper-<version>.zip` with the published ID, for manual AMO upload. Bump `version` in `manifest.json` first.
- `scripts/sign.sh` builds, then signs an unlisted version on AMO and saves the `.xpi` to `dist/signed/`. Run `npm install` once. Put `WEB_EXT_API_KEY` (JWT issuer) and `WEB_EXT_API_SECRET` (JWT secret) from AMO > Tools > Manage API Keys in a `.env` file in this folder. It is gitignored.

### Release workflow

1. Bump `version` in `manifest.json`. AMO rejects a repeat version.
2. Run `scripts/sign.sh`. It builds, uploads as unlisted and waits for signing.
3. Install the signed `.xpi` from `dist/signed/` via `about:addons` > gear menu > Install Add-on From File.

If the script hangs on "waiting for approval" or you cancel it, the upload already happened. Download the signed `.xpi` from the add-on's page in the AMO developer hub. Don't rerun without bumping `version`.

The signed install and the dev build use different IDs, so they keep separate settings. Use Export/Import to copy settings between them.

## Waterfox on Android

Needs Waterfox 1.2.13 or later. The signed `.xpi` stays installed after app restarts.

1. Run `scripts/sign.sh` (bump `version` first if that version was already uploaded).
2. Copy the `.xpi` from `dist/signed/` to the phone.
3. In Waterfox, open Settings and choose the install add-on from file option, then pick the `.xpi`.

No heads-up notification on Android. To move your settings over, export on desktop and import on the phone.

## Install

Needs Firefox 140 or later (Android: 142).

1. Open `about:debugging#/runtime/this-firefox`.
2. Click **Load Temporary Add-on…**.
3. Run `scripts/build.sh dev` first, then select `dist/dev/manifest.json`.

Firefox removes temporary add-ons when it closes. Repeat these steps after each restart.

After code changes, click **Reload** on the same page.

## Use

1. Open the toolbar popup on a site and click **Block {site}**. Or add domains in Preferences, one per line.
2. Open a blocked site. The block screen appears.
3. Click **Unlock…**, wait for the countdown, then pick a length.
4. Click **For later** to copy the page URL and close the tab. Click **Close tab** to just close it.

### Set a time slot

1. Open Preferences and go to **Time slots**.
2. Click **+ Add time slot**. Set a label, the days, and the start and end times.
3. Click **Save**.

## Settings

| Setting | Default | What it does |
| --- | --- | --- |
| Heads-up before a time slot | 5 min | Notification lead time. 0 turns it off. Max 120. |
| Wait before unlocking | 5 sec | Countdown before the unlock picker. 0 skips it. Max 60. |
| Theme | System | System follows your OS. Light and dark override it. |

Domains, allowed URLs, time slots and settings save with **Save**. The theme saves straight away.

## Backup

- **Export** downloads a JSON file with domains, allowed URLs, time slots and settings.
- **Import** replaces your current settings with the file. You confirm first.

Export leaves out the unlock log, current unlocks and theme.

Files exported before the `windows` → `timeslots` rename won't bring their time slots across.

## Files

| File | Role |
| --- | --- |
| `manifest.json` | Extension manifest (Manifest V3) |
| `background.js` | State, unlock rules, time slot logic, alarms, messages |
| `content.js` | Block screen, shown on http/https pages |
| `popup.html`, `popup.js` | Toolbar popup: block the current site |
| `options.html`, `options.js`, `options.css` | Preferences, backup, unlock log |
| `theme.js`, `theme.css` | Applies the saved theme to extension pages |
| `icon.svg` | Toolbar and notification icon |
| `todos.md` | Planned work: analytics, badge, per-site configs, sync, Chrome |

## Permissions

- `storage`: saves settings and unlocks locally.
- `alarms`: ends unlocks and time slots on time.
- `notifications`: time slot heads-up.
- `webNavigation`: rechecks single-page apps (like YouTube) when the URL changes.
- `tabs`: closes tabs from the block screen and ties page unlocks to tabs.
- `<all_urls>`: Firefox words this as "access your data on all websites". Why it's needed:
  - The block screen is a content script that runs on every http/https page. You pick blocked sites at runtime, so they can't be listed in the manifest.
  - Time slots block every site, so the script must be able to run anywhere.
  - What it does with that access: reads the page URL (copied by "For later") and title (shown on the block screen), pauses `<video>`/`<audio>`, and draws the overlay.
  - There are no network calls in the code. Data stays in local extension storage. The log holds domains only.

## Limits

- The block screen is a page overlay. Anyone who disables the extension can get past it. It's a speed bump, not a lock.
- Temporary installs are removed on restart (see Install).
- Firefox only. Chrome is on the list in `todos.md`.
