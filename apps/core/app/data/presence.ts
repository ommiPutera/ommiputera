// "Ommi is online": the last time a logged-in request reached core. ommiputera.com shows it next to Ommi's name.
// shortcut: kept in process memory, so a restart shows offline until the next page view; fine for one core process.
let seen = 0
export const ONLINE_MS = 3 * 60_000
export const markSeen = (now = Date.now()) => { seen = now }
export const isOnline = (now = Date.now()) => now - seen < ONLINE_MS
