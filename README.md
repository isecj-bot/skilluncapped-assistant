# SkillUncapped Assistant

## Download

**[Download 1.7.3 preview for Chrome, Edge and Firefox (ZIP)](https://github.com/isecj-bot/skilluncapped-assistant/archive/261964178453b3494278db7d6d63365812d100eb.zip)** · [Source](https://github.com/isecj-bot/skilluncapped-assistant/tree/261964178453b3494278db7d6d63365812d100eb) · [Test status](https://github.com/isecj-bot/skilluncapped-assistant/pull/1)

**Playback on the hosted site is unverified.** Version 1.7.3 corrects a specific malformed HLS video playlist observed on two lessons. In that format the first duration tag is joined to the header and the video-on-demand playlist lacks its end marker. The correction keeps the existing media addresses intact. It cannot replace missing video, grant account access or fix inaccurate segment counts.

On the unmodified site, the first lesson in Three Pillars of Jungling reported 5:50 instead of 2:13. The first and third lessons both stalled before the first frame in the test browser.

| Version | What the extension button opens |
| --- | --- |
| 1.7.3 preview | SkillUncapped with a narrow HLS format correction and error messages |
| [1.7.2 preview](https://github.com/isecj-bot/skilluncapped-assistant/archive/5a1962a85af82b16038d13e76898ca3a04fe920a.zip) | SkillUncapped with basic playback status |
| [1.7.1 preview](https://github.com/isecj-bot/skilluncapped-assistant/archive/d8200653e87c2ec61f1e8b42aa117827bb0c0d73.zip) | Official Skill Capped player only. This version redirects Netlify links back to Skill Capped. |
| 1.6 | Original Netlify integration with older browser permissions |

Use the versioned link above. The **Code → Download ZIP** menu downloads whichever branch is open.

## Chrome and Edge

1. Extract the 1.7.3 ZIP to a folder you plan to keep.
2. In `chrome://extensions/` or `edge://extensions/`, disable every older copy.
3. Enable **Developer mode**, click **Load unpacked** and select the extracted folder containing `manifest.json`.
4. Verify version **1.7.3**. Close previous player tabs and reload the course page.
5. Click the extension play icon labelled **Open in SkillUncapped (Netlify)** on a lesson you have permission to view.

## Firefox

Extract the same ZIP and disable older copies. In Firefox 128 or later, open `about:debugging#/runtime/this-firefox`, click **Load Temporary Add-on** and select `manifest.json`. Reload the course page. Firefox removes temporary extensions on restart.

## Playback diagnostics

- **Lista HLS corregida** means the adapter recognized the malformed playlist and corrected it. This message does not confirm playback.
- **Sin datos en el búfer** means no playable ranges are buffered yet. A duration alone is insufficient.
- An HTTP code or an HLS error identifies a failure reported by the site player. A 401 or 403 indicates an access problem. Use the official account and player for restricted lessons.

The extension sends the selected public lesson URL and role and collection filters to the third-party SkillUncapped page. It keeps the course list in local extension storage and submits the Stream form once. The adapter runs on that page to normalize its own inline playlist. It does not rewrite request headers or alter access controls.

## Testing

Run `node --test tests/*.test.cjs` in the 1.7.3 folder with Node.js 22 or newer. The tests simulate browser APIs and media events. In a separate local FFmpeg check, a synthetic 40-second clip played from its first segment after normalization and all 200 frames decoded. This does not verify remote media availability. Report the browser, extension version and visible status only. Do not post cookies, tokens or media URLs.
