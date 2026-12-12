// StudyPilot Focus Guard — blocks listed websites until the child's daily goal is met.
const STATUS = 'studypilot:focus-status'
const RULE_BASE = 1000
const DOMAIN = /^[a-z0-9.-]+\.[a-z]{2,}$/

function dayKey(d = new Date()) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

// Same rule as shouldBlock() in src/lib/focusBridge.ts.
function shouldBlock(status, today) {
  if (!status || !status.enabled || !status.domains.length) return false
  return !(status.completedToday && status.day === today)
}

function clean(raw) {
  if (!raw || raw.type !== STATUS || raw.version !== 1) return null
  const text = (v, max = 80) => (typeof v === 'string' ? v.slice(0, max) : '')
  const num = (v) => (Number.isFinite(v) ? v : 0)
  const appUrl = typeof raw.appUrl === 'string' && /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?\//.test(raw.appUrl) ? raw.appUrl : ''
  return {
    type: STATUS,
    version: 1,
    enabled: raw.enabled === true,
    completedToday: raw.completedToday === true,
    day: text(raw.day, 10),
    childName: text(raw.childName),
    setBy: text(raw.setBy),
    domains: Array.isArray(raw.domains) ? raw.domains.filter((d) => typeof d === 'string' && DOMAIN.test(d)).slice(0, 50) : [],
    progress: {
      value: num(raw.progress?.value),
      target: num(raw.progress?.target),
      unit: text(raw.progress?.unit, 20),
      label: text(raw.progress?.label, 40),
    },
    appUrl,
  }
}

async function apply() {
  const { status } = await chrome.storage.local.get('status')
  const block = shouldBlock(status, dayKey())
  const existing = await chrome.declarativeNetRequest.getDynamicRules()
  const addRules = block
    ? status.domains.map((domain, i) => ({
        id: RULE_BASE + i,
        priority: 1,
        action: { type: 'redirect', redirect: { extensionPath: '/blocked.html' } },
        condition: { requestDomains: [domain], resourceTypes: ['main_frame'] },
      }))
    : []
  await chrome.declarativeNetRequest.updateDynamicRules({ removeRuleIds: existing.map((r) => r.id), addRules })
  await chrome.action.setBadgeText({ text: block ? 'ON' : '' })
  await chrome.action.setBadgeBackgroundColor({ color: '#d9480f' })
}

chrome.runtime.onMessage.addListener((message, sender) => {
  // Only accept status from our content script on a StudyPilot tab.
  if (!sender.tab || sender.id !== chrome.runtime.id) return
  const status = clean(message)
  if (!status) return
  chrome.storage.local.set({ status, syncedAt: Date.now() }).then(apply)
})

// Re-check regularly so a new day locks again even if StudyPilot is closed.
chrome.alarms.create('focus-check', { periodInMinutes: 5 })
chrome.alarms.onAlarm.addListener(apply)
chrome.runtime.onStartup.addListener(apply)
chrome.runtime.onInstalled.addListener(apply)
