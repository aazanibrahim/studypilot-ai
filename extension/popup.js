function dayKey(d = new Date()) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

chrome.storage.local.get(['status', 'syncedAt']).then(({ status, syncedAt }) => {
  if (!status) return
  const state = document.getElementById('state')
  const detail = document.getElementById('detail')
  const { value, target, unit, label } = status.progress
  if (!status.enabled) {
    state.textContent = 'No focus goal set'
    detail.textContent = `${status.childName || 'This child'} has no parent focus goal. Nothing is blocked.`
  } else if (status.completedToday && status.day === dayKey()) {
    state.textContent = 'Goal done — sites unlocked'
    detail.textContent = `${status.childName} reached today’s goal. Sites lock again tomorrow.`
  } else {
    state.textContent = `Blocking ${status.domains.length} site${status.domains.length === 1 ? '' : 's'}`
    detail.textContent = `${status.childName}: ${value} / ${target} ${unit} of ${label} today.`
    document.getElementById('barWrap').hidden = false
    document.getElementById('bar').style.width = `${target ? Math.min(100, Math.round((value / target) * 100)) : 0}%`
  }
  const chips = document.getElementById('chips')
  for (const domain of status.domains) {
    const chip = document.createElement('span')
    chip.className = 'chip'
    chip.textContent = domain
    chips.appendChild(chip)
  }
  if (syncedAt) document.getElementById('synced').textContent = `Last synced ${new Date(syncedAt).toLocaleTimeString()}`
})
