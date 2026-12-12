# StudyPilot Focus Guard (Chrome extension)

Makes the parent focus goal real in Chrome: the websites on the parent's blocked list are
blocked until the child reaches today's goal, then unblocked. They lock again the next day.

## Install (on the child's Chrome)

1. Open `chrome://extensions`.
2. Turn on **Developer mode** (top right).
3. Click **Load unpacked** and choose this `extension` folder.
4. Open StudyPilot (`http://localhost:5173`) and sign in as the child once. The child's
   dashboard banner should say "Focus Guard is active in this browser".

## How it works

- `content.js` runs only on StudyPilot tabs (`http://localhost/*`, `http://127.0.0.1/*`). It tells
  the page the extension is installed and forwards the child's focus status, which the app sends
  with `window.postMessage` (see `src/lib/focusBridge.ts`). It reads nothing else from the page.
- `background.js` saves the status and adds Chrome `declarativeNetRequest` rules that redirect the
  listed sites (and their subdomains) to `blocked.html`. It re-checks every 5 minutes, so a new day
  locks the sites again even when StudyPilot is closed.
- The toolbar popup shows what is blocked and the child's progress at the last sync.

## Limits

- Changes reach the extension when the child next has StudyPilot open in that browser. A goal set
  by a parent on another device does not sync (StudyPilot has no server).
- Phone and desktop apps (TikTok, Roblox, …) cannot be blocked from Chrome; their websites are.
- A child with access to `chrome://extensions` could turn the extension off. Parents can prevent
  this with Chrome's family or managed-browser settings.
- Hosting StudyPilot somewhere other than localhost? Add that address to `content_scripts.matches`
  in `manifest.json` and to the `appUrl` check in `background.js`.
