// While a core page is open and visible, tell core once a minute that Ommi is here (shown as "online" on ommiputera.com).
setInterval(() => { if (!document.hidden) fetch('/presence', { method: 'POST' }).catch(() => {}) }, 60_000)

// "Salin URL" buttons on an app page.
document.addEventListener('click', (e) => {
  let b = e.target.closest?.('[data-copy]')
  if (!b) return
  navigator.clipboard?.writeText(b.dataset.copy).then(() => { b.textContent = 'Tersalin'; setTimeout(() => (b.textContent = 'Salin URL'), 1500) })
})

// Back from saving a display choice (/settings redirects to …#settings): open the settings dialog again on Tampilan.
if (location.hash === '#settings') {
  document.getElementById('settings')?.showPopover?.()
  let look = document.getElementById('set-look')
  if (look) look.checked = true
  history.replaceState(null, '', location.pathname + location.search)
}
