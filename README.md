# SkillUncapped Assistant 1.7.1 — official-player compatibility

The previous hosted player used publicly accessible CloudFront video segments. That delivery path is no longer reliable. This update does **not** restore that server or bypass Skill-Capped access controls. Instead, course buttons open the **official Skill-Capped player**.

## Improvements

- Course cards and lesson buttons open video pages directly.
- A floating **SkillUncapped · Companion** panel provides previous/next episode navigation when playlists are available.
- Playback controls: play/pause, ±10-second seek, 1x–2x speed, and picture-in-picture on accessible HTML video elements.
- Playback position is saved locally in the browser extension storage.
- Old Netlify player links with a valid Skill-Capped URL redirect to the corresponding official page.
- Removes broad CORS header rewriting and access to every website.
- No longer suppresses browser alerts or overrides the native fetch function.

Access to paid courses is still governed by Skill-Capped and your account. This extension cannot unlock courses.

## Install on Chrome or Edge

1. Open the [compatibility branch](https://github.com/isecj-bot/skilluncapped-assistant/tree/fix/official-player-companion-2026).
2. Click **Code → Download ZIP** and extract it.
3. Open chrome://extensions or edge://extensions, and enable Developer mode.
4. Disable the previous extension installation to avoid duplicate buttons.
5. Select Load unpacked and choose the extracted folder containing manifest.json.
6. Visit an accessible Skill-Capped lesson. The companion panel appears at the bottom right.

## Firefox

Firefox 128+ is required. Open about:debugging#/runtime/this-firefox → Load Temporary Add-on → select manifest.json. Temporary add-ons are removed when Firefox closes; permanent installation requires a signed XPI.

## Limitations and diagnostics

If the official video player lives inside an isolated cross-origin iframe, browser security prevents the overlay from controlling it directly. You can still use the original video controls.

Playlist extraction depends on the current Skill-Capped site markup. The extension can cache playlists while navigating courses, but may need further selector updates.

Historical streaming scripts remain in src/automator but are intentionally **not injected** by the updated manifest.

Version 1.7.1 reads direct lesson links and shows a membership notice when the official page requests access.

Reload the lesson tab after loading the extension. Confirm that the companion appears on a lesson, that Next and Previous keep the correct course, and that navigating back to the catalog hides the panel. If a Netlify link with a valid lesson URL stays on Netlify, check that version 1.7.1 is enabled and allowed to run on both sites.

Run `node --test tests/*.test.cjs` from the repository root with Node.js 22 or newer. These tests use simulated extension APIs and a simulated video element. Signed-in playback still needs a live test.

 If playback fails even on the official site without the extension, check account access or contact Skill-Capped support. Never share session cookies, access tokens, authorization headers, or signed media links when reporting errors.
