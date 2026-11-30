# Gatekeeper

Gatekeeper is a Firefox extension that blocks distracting sites. When you open a blocked site, you choose how long to unlock it. You can also set time slots (like bedtime) where everything is blocked.

Settings and logs stay in local extension storage. The code makes no network requests.

## Features

- **Blocked domains.** Block a domain and its subdomains. `youtube.com` also covers `m.youtube.com`.
- **Timed unlock.** Pick 5, 15, 30 or 60 minutes, or type your own length up to 24 hours. Timers are per domain.
- **Unlock one page.** "This page only" opens that exact URL. Reloads stay unlocked. Navigating away relocks it. The unlock also ends when the tab closes or Firefox restarts.
- **Wait before unlocking.** A countdown runs first (5 seconds by default). Set it to 0 to skip.
- **Allowed URLs.** Keep specific pages open on a blocked site, like a call link. These don't apply during time slots.
- **Time slots.** Block every site on set days and times, like 22:00 to 06:00. You get one unlock per slot. It ends at the slot's end time at the latest.
- **Heads-up notification.** A warning before a time slot starts (5 minutes by default, 0 to turn off).
- **Unlock log.** Counts time slot unlocks for the last 7 and 30 days. Only domains are logged, never full URLs.
- **Backup.** Export and import domains, allowed URLs, time slots and settings as JSON.
- **Theme.** System, light or dark. Applies to the options page, popup and block screen.

## Install

Needs Firefox 115 or later.

1. Open `about:debugging#/runtime/this-firefox`.
2. Click **Load Temporary Add-on…**.
3. Select `manifest.json` in this folder.

Firefox removes temporary add-ons when it closes. Repeat these steps after each restart.

After code changes, click **Reload** on the same page.

## Use

1. Open the toolbar popup on a site and click **Block {site}**. Or add domains in Preferences, one per line.
2. Open a blocked site. The block screen appears.
3. Click **Unlock…**, wait for the countdown, then pick a length.
4. Click **For later** to copy the page title and URL and close the tab. Click **Close tab** to just close it.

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
- `<all_urls>`: needed to block any site you choose.

## Limits

- The block screen is a page overlay. Anyone who disables the extension can get past it. It's a speed bump, not a lock.
- Temporary installs are removed on restart (see Install).
- Firefox only. Chrome is on the list in `todos.md`.
