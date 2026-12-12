// Runs on the StudyPilot tab. Relays the page's focus status to the extension and
// tells the page the extension is installed. It reads nothing else from the page.
const READY = 'studypilot:focus-guard-ready'
const PING = 'studypilot:focus-guard-ping'
const STATUS = 'studypilot:focus-status'

function announce() {
  window.postMessage({ type: READY, version: chrome.runtime.getManifest().version }, window.location.origin)
}

window.addEventListener('message', (event) => {
  if (event.source !== window || !event.data || typeof event.data !== 'object') return
  if (event.data.type === PING) announce()
  if (event.data.type === STATUS) chrome.runtime.sendMessage(event.data).catch(() => {})
})

announce()
