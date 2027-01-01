# AMO listing text

Name: Gatekeeper Site Blocker

## Screenshots (upload in this order)

1. `docs/screenshots/1-block-screen.png`: The pause screen on a blocked site
2. `docs/screenshots/2-preferences.png`: Blocked sites, allowed pages and time slots
3. `docs/screenshots/3-settings-and-log.png`: Settings, backup and the unlock log
4. `docs/screenshots/4-block-screen-dark.png`: The pause screen in dark mode

## Summary (250 characters max)

Block distracting sites, then choose how long to unlock them each time. Set quiet hours that block everything, like bedtime. No account and no tracking. Your settings stay on your device.

## Description

Gatekeeper makes you stop and decide before you open a distracting site.

Open a blocked site and you see a pause screen with the title of the page you were heading to. After a short wait, you choose how long you need. Each site has its own timer.

What you can do:

- Block any domain, including its subdomains
- Unlock for 5, 15, 30 or 60 minutes, or your own length
- Unlock one page only, which locks again when you move on
- Set time slots, such as bedtime, that block every site
- Postpone a time slot once when you really need to
- Keep chosen pages open on a blocked site, such as call links
- Save a link for later: it copies the address and closes the tab
- Get a warning before a time slot starts (desktop only)
- Export and import your settings
- Use a light or dark theme, or follow your system

Why it asks for access to all websites:

The block screen has to appear on whichever sites you choose, and time slots block every site. The extension checks the address of the page you are on against your list. It sends nothing over the network. Your settings and unlock log stay in the browser. The log records domain names only.

Good to know: this is a speed bump, not a lock. You can always turn the extension off.

## Notes for reviewers

No account is needed. The code is plain JavaScript with no build step, no minification and no network requests. `web-ext` is used only to lint and sign. It is not in the package.

To test:

1. Open the toolbar button on any site and choose to block it. The block screen appears.
2. Choose Unlock, wait for the countdown, then pick 5 minutes.
3. In preferences, add a time slot that includes the current time and save. Every http and https page is now blocked.
4. Choose Postpone to unlock all sites once.
