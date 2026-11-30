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
