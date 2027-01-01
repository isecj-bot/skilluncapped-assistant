# SkillUncapped Assistant

## Download

**[Download SkillUncapped Assistant 1.7.1 for Chrome, Edge and Firefox (ZIP)](https://github.com/isecj-bot/skilluncapped-assistant/archive/d8200653e87c2ec61f1e8b42aa117827bb0c0d73.zip)**

[Installation guide](#chrome-and-edge) · [Source for this ZIP](https://github.com/isecj-bot/skilluncapped-assistant/tree/d8200653e87c2ec61f1e8b42aa117827bb0c0d73) · [Changes and test status](https://github.com/isecj-bot/skilluncapped-assistant/pull/1)

Version **1.7.1** is a test build from **isecj-bot**. Use the ZIP above to get this exact build. GitHub’s **Code → Download ZIP** downloads the branch you are viewing, which may still contain the older **1.6** Netlify player.

The new build opens lessons in the **official Skill Capped player**. Paid lessons require an account with access. The extension does not restore streaming or video downloads on Netlify.

## Chrome and Edge

1. Extract the [1.7.1 ZIP](https://github.com/isecj-bot/skilluncapped-assistant/archive/d8200653e87c2ec61f1e8b42aa117827bb0c0d73.zip) to a folder you plan to keep.
2. Open `chrome://extensions/` in Chrome or `edge://extensions/` in Edge.
3. Disable any older copy of SkillUncapped Assistant, then enable **Developer mode**.
4. Click **Load unpacked** and select the extracted folder containing `manifest.json`.
5. Check that the extension card shows **1.7.1**. Reload your Skill Capped lesson tab.

## Firefox

1. Extract the [1.7.1 ZIP](https://github.com/isecj-bot/skilluncapped-assistant/archive/d8200653e87c2ec61f1e8b42aa117827bb0c0d73.zip). Firefox 128 or later is required.
2. Open `about:debugging#/runtime/this-firefox` and click **Load Temporary Add-on**.
3. Select `manifest.json` in the extracted folder and reload your lesson.

Firefox removes temporary add-ons on restart. Permanent installation requires a signed XPI.

## What to expect in 1.7.1

- Course buttons open official lessons. Old Netlify links with a valid Skill Capped URL redirect to the lesson.
- The companion panel appears at the bottom right. **Anterior** and **Siguiente** follow the course list and preserve the collection and role.
- Accessible HTML videos support play and pause, ten-second jumps, playback speed, picture-in-picture when available, and locally saved progress.
- The extension identifies the official membership prompt and disables unavailable playback controls. The 1.7.1 manifest omits the old CORS rewriting rules and third-party player scripts.

## Troubleshooting

| Symptom | What to check |
| --- | --- |
| The extension shows 1.6 | Extract the ZIP linked above and load the folder with the 1.7.1 manifest. Disable the old copy. |
| A lesson link stays on Netlify | Check site access for both Netlify and Skill Capped, then reload the tab. |
| The lesson asks for membership | Sign in to Skill Capped with an account that has access to the course. |
| The panel cannot control a playing video | Use the official player controls if the video is inside an isolated frame. |

## Testing

Run `node --test tests/*.test.cjs` from the extracted 1.7.1 folder with Node.js 22 or newer. Automated tests use simulated browser APIs and a simulated video element. Signed-in playback still needs a live test.

When reporting a problem, include the browser, extension version and visible error. Keep session cookies, access tokens and signed media URLs private.
