# Sprout — AI Habit Tracker (Chrome/Edge extension)

A small MV3 browser extension that notices when you land on ChatGPT, Claude,
Copilot, or Gemini, tracks time-on-page and (approximate) messages sent, and
nudges you toward a break or a greener alternative like Ecosia.

## Load it locally (unpacked)

1. Open `chrome://extensions` (or `edge://extensions`).
2. Turn on **Developer mode** (top right).
3. Click **Load unpacked** and select this folder.
4. Visit claude.ai, chatgpt.com, gemini.google.com, or copilot.microsoft.com —
   you'll see a small green sprout badge appear in the bottom-right corner.

## What it does

- **Visit notification**: a system notification pops up the first time you
  land on a tracked AI site in a given page load.
- **Floating badge → overlay banner**: click the 🌱 badge on the page to open
  a small card showing today's time spent and messages sent on that site,
  plus a growing/wilting sprout visual tied to your goal progress.
- **Popup dashboard** (click the toolbar icon): totals across all sites today,
  a per-site breakdown, and editable daily goals (minutes per site, messages
  per site).
- **Goal nudges**: once you cross your daily time or message goal on a site,
  you get one gentle notification for that site that day.

## How tracking works (so you can extend it)

- `site-config.js` — the list of tracked domains. Add more here (and to
  `manifest.json`'s `host_permissions` / `content_scripts.matches`) to track
  additional sites.
- `content.js` — injected into tracked pages inside a **shadow DOM** (so it
  never touches the host page's styles). It sends a `heartbeat` message every
  5s while the tab is visible and focused, and detects "message sent" via a
  heuristic: Enter-to-submit in a textarea/contenteditable, or a click on a
  button that looks like a send button. This is an approximation — chat UIs
  don't expose a clean "message sent" event, so this catches the common case
  but can occasionally over/under-count on unusual UIs.
- `background.js` — the service worker that owns storage, fires the visit
  notification, aggregates heartbeats/messages into `chrome.storage.local`
  keyed by date, and fires the goal-reached notification.
- `popup.html/js/css` — the dashboard UI.

All data stays in `chrome.storage.local` on the user's own device — nothing
is sent anywhere.

## Before shipping this from your web app

- **Chrome Web Store review**: notifications + tracking of specific sites is
  fine, but be explicit in your store listing description about what's
  tracked (time/messages on AI sites) and that it's local-only — this avoids
  review friction and builds trust.
- **Privacy policy**: even though data never leaves the device, Chrome Web
  Store now requires a privacy policy for extensions requesting host
  permissions — worth drafting one before submitting.
- **Selector fragility**: if you want *exact* message counts instead of the
  Enter/send-button heuristic, you'd need to hardcode per-site DOM selectors
  for each AI tool's chat UI, and revisit them whenever those sites redesign.
  The current heuristic is more maintenance-free but slightly less precise.
- **Firefox port**: this is Manifest V3 for Chromium. Firefox now supports
  MV3 too, but `chrome.*` APIs would need swapping for the `browser.*`
  namespace (or use a polyfill like `webextension-polyfill`) before
  submitting to addons.mozilla.org.
