import type { Kind } from './inbox.ts'

// Pings Ommi on Telegram when something lands in the inbox, so the "2–3 jam" promise does not depend on opening core.
// Only the kind goes out, never the visitor's text, name or number: those stay on the VPS and are read in core.
export function notifyText(kind: Kind) {
  return `${kind === 'pesan' ? 'Pesan baru' : 'Ide produk baru'} dari ommiputera.com.\nBuka: https://core.ommiputera.com/inbox`
}

export async function notify(kind: Kind, env = process.env, send: typeof fetch = fetch) {
  let token = env.TELEGRAM_BOT_TOKEN, chat = env.TELEGRAM_CHAT_ID
  if (!token || !chat) return false
  try {
    let res = await send(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ chat_id: chat, text: notifyText(kind), disable_web_page_preview: true }),
      signal: AbortSignal.timeout(5000),
    })
    if (!res.ok) console.error(`notify: Telegram ${res.status}`)
    return res.ok
  } catch (error) {
    // The message is already saved; a failed ping must never fail the visitor's send.
    console.error('notify:', error instanceof Error ? error.message : error)
    return false
  }
}
