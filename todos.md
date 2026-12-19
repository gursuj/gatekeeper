# TODOs

## Analytics / behaviour insights
Goal: see if blocking changes behaviour, or just gets clicked through.
- Log per unlock: domain (never full URL), method (minutes / tab / blackout), minutes chosen, timestamp
- Unlock count per day / per domain, time-of-day heatmap
- "Rapid re-unlock" streaks: unlock again within X min of expiry = locking not stopping distraction
- Actual time spent on domain after unlock vs time requested
- Auto-escalate friction after N unlocks/day (longer pause, typed reason)
- Privacy: local-only, domain-only, export + clear buttons
- Currently built: blackout unlock log only (see options page)

## Features
- Toolbar badge: remaining unlock time + quick "relock now"
- Per-site / grouped configs (different pauses, max durations)
- Sync across devices
- Strict toggle per blackout window
- Chrome port

## Firefox for Android (findings, not started)
- Works as-is: alarms, storage, popup, options page, content script overlay
- Fix: `browser.notifications` missing on Android. Guard `notifyWarn` in `background.js`. No heads-up on mobile
- Weaker: Android suspends background scripts, so time slot alarms can lag. Blocking still enforced on page load / visibility (state recomputed from clock)
- Install: release Android Firefox mostly installs AMO-listed add-ons only. Unlisted `.xpi` sideload is limited (unsure of options). Realistic routes: list on AMO, or USB `about:debugging` (temporary)
- Manifest: `gecko` min 140 (desktop), `gecko_android` min 142 (data_collection_permissions support)
- Check: popup UI and options page layout at phone width

## Narrower host permissions (alternative, not started)
- Today: content script `matches` on all http/https, which triggers "access your data on all websites". Removing `host_permissions` alone doesn't change the prompt.
- Option: make host access optional. Request each domain via `permissions.request` when it's added to the blocklist, and register the content script dynamically (`scripting.registerContentScripts`).
- Cost: extra permission popup per blocked domain. Needs `scripting` permission. More code.
- Caveat: time slots block every site, so they still need all-sites access. Either keep that permission for time slots, or accept that slots only cover domains already granted.
- Decision for now: keep broad access (personal tool, no network code).

## Add-on ID (decided)
- Published ID is `{5f85072a-3891-439a-b06e-7522c96a9f10}` (random GUID, no personal info, fine for a public listing). Dev builds use `gatekeeper-dev@local` via `scripts/build.sh dev`
- The old `gatekeeper@local` signed install is a separate add-on. It doesn't share settings with the new one. Uninstall it after moving over, and optionally delete it on AMO
- Migration: Export settings from the old install, install the new signed `.xpi`, Import (theme isn't exported)
- IDs are permanent per add-on. Don't change again after the first public listing
