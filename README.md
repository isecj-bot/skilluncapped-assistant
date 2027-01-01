# SkillUncapped Assistant

## Download

**[Download 1.7.2 preview for Chrome, Edge and Firefox (ZIP)](https://github.com/isecj-bot/skilluncapped-assistant/archive/8073249cd252797f44cb1131edd2c411d8570855.zip)** · [Source](https://github.com/isecj-bot/skilluncapped-assistant/tree/8073249cd252797f44cb1131edd2c411d8570855) · [Test status](https://github.com/isecj-bot/skilluncapped-assistant/pull/1)

**Playback is still unresolved.** This build restores the handoff to SkillUncapped. In a manual test, the hosted player calculated 5:40 for the third lesson of Three Pillars of Jungling, then stayed at 0:00 with no buffered video. The test did not establish why the media failed to load.

| Version | Where the extension button takes you |
| --- | --- |
| 1.7.2 preview | SkillUncapped on Netlify, with a playback status panel |
| [1.7.1 preview](https://github.com/isecj-bot/skilluncapped-assistant/archive/d8200653e87c2ec61f1e8b42aa117827bb0c0d73.zip) | Official Skill Capped player only. This version also redirects Netlify links back to Skill Capped. |
| 1.6 | Original Netlify integration with older browser permissions |

Use the versioned link above. The **Code → Download ZIP** menu downloads whichever branch is open.

## Chrome and Edge

1. Extract the [1.7.2 ZIP](https://github.com/isecj-bot/skilluncapped-assistant/archive/8073249cd252797f44cb1131edd2c411d8570855.zip) to a folder you plan to keep.
2. Go to `chrome://extensions/` or `edge://extensions/`. **Disable older copies**, especially 1.7.1, which can send Netlify links back to Skill Capped.
3. Enable **Developer mode**, click **Load unpacked** and select the extracted folder containing `manifest.json`.
4. Check the version is **1.7.2**. Close old player tabs and reload the course page.
5. Click the extension's play icon labelled **Open in SkillUncapped (Netlify)**. The site's own lesson links still open Skill Capped.

## Firefox

Extract the same ZIP. Disable earlier copies. In Firefox 128 or later, open `about:debugging#/runtime/this-firefox`, click **Load Temporary Add-on** and select `manifest.json`. Reload the course page. Firefox removes temporary extensions on restart.

## What happens after a click

The extension sends the selected public lesson URL and its role and collection filters to the third-party SkillUncapped site. It keeps the course list in local extension storage. A content script fills the site's form and clicks **Stream** once if the controls are available. The external site handles playback. The extension leaves site alerts visible, does not rewrite CORS headers and does not grant access to restricted videos. Only use lessons you are authorized to view.

The Spanish status panel distinguishes a missing form, a player still searching, an empty buffer, a media error and actual playback. A displayed duration alone does not confirm that the video loaded. When the course list is available, **Anterior** and **Siguiente** stay on SkillUncapped.

## Testing

Run `node --test tests/*.test.cjs` from the extracted 1.7.2 folder with Node.js 22 or newer. The tests simulate browser APIs and media events. They do not verify the hosted video service or an installed extension. When reporting a problem, include the browser version, extension version and visible status. Keep cookies, tokens and signed media links private.
