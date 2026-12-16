// An app's runtime log, read from the systemd journal on the VPS (`journalctl -u <unit> -o json`).
// Core's user needs the systemd-journal group for this; without it the page says so instead of failing.
import { execFile } from 'node:child_process'

export type LogLine = { at: Date; text: string; bad: boolean }
export type Logs = { lines: LogLine[] } | { problem: string }

export const LIMIT = 200
// journald marks only some errors (priority ≤ 3); Node's stderr arrives as plain info, so the text decides too.
const BAD = /\b(error|errors|exception|fatal|failed|failure|galat|gagal|unhandled|ECONN\w*|EADDRINUSE)\b/i

// One JSON object per line. MESSAGE can be a byte array when the text is not valid UTF-8.
export function parseJournal(out: string): LogLine[] {
  return out.split('\n').flatMap((line) => {
    try {
      let e = JSON.parse(line) as { __REALTIME_TIMESTAMP?: string; MESSAGE?: string | number[]; PRIORITY?: string }
      let text = Array.isArray(e.MESSAGE) ? Buffer.from(e.MESSAGE).toString('utf8') : (e.MESSAGE ?? '')
      let at = new Date(Number(e.__REALTIME_TIMESTAMP ?? 0) / 1000)
      return [{ at, text, bad: Number(e.PRIORITY ?? 6) <= 3 || BAD.test(text) }]
    } catch {
      return []
    }
  })
}

export function readLogs(unit: string, onlyBad: boolean): Promise<Logs> {
  // Read more than shown, so "only errors" still finds some in a chatty log.
  let args = ['-u', unit, '-n', onlyBad ? '2000' : String(LIMIT), '-o', 'json', '--no-pager']
  return new Promise((done) => {
    execFile('journalctl', args, { timeout: 5000, maxBuffer: 8 * 1024 * 1024 }, (error, stdout, stderr) => {
      let lines = parseJournal(stdout)
      if (!lines.length && /permission|insufficient/i.test(stderr)) return done({ problem: 'Core belum punya izin membaca log server (grup systemd-journal).' })
      if (!lines.length && error && 'code' in error && error.code === 'ENOENT') return done({ problem: 'Mesin ini tidak punya journal systemd; log hanya ada di VPS.' })
      if (!lines.length && error) return done({ problem: `Log tidak terbaca: ${stderr.trim().split('\n')[0] || error.message}` })
      let shown = onlyBad ? lines.filter((l) => l.bad) : lines
      done({ lines: shown.slice(-LIMIT).reverse() }) // newest first
    })
  })
}
