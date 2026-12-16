// While a core page is open and visible, tell core once a minute that Ommi is here (shown as "online" on ommiputera.com).
setInterval(() => { if (!document.hidden) fetch('/presence', { method: 'POST' }).catch(() => {}) }, 60_000)
