chrome.storage.local.get('status').then(({ status }) => {
  if (!status) return
  const { value, target, unit, label } = status.progress
  const pct = target ? Math.min(100, Math.round((value / target) * 100)) : 0
  document.getElementById('summary').textContent =
    `${status.childName ? status.childName + ', finish' : 'Finish'} today’s focus goal (${target} ${unit} of ${label}) to unlock this site.`
  document.getElementById('bar').style.width = `${pct}%`
  document.getElementById('progress').textContent = `${value} / ${target} ${unit} at last sync${status.setBy ? ` · set by ${status.setBy}` : ''}`
  if (status.appUrl) {
    const link = document.getElementById('open')
    link.href = status.appUrl
    link.hidden = false
  }
})
