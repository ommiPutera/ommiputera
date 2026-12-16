// What core can measure about the VPS it runs on, without any provider API (SumoPod has none).
import { execFile } from 'node:child_process'
import { readFile, stat, statfs } from 'node:fs/promises'
import { cpus, freemem, loadavg, totalmem, uptime } from 'node:os'

export type Unit = { name: string; state: string } // systemd: active, inactive, failed, …
export type Backup = { name: string; at: Date | null; note: string | null }
export type ServerInfo = {
  units: Unit[]
  load: number // 5-minute load average divided by CPU count: 1 = all cores busy
  memUsed: number
  memTotal: number
  diskUsed: number
  diskTotal: number
  uptime: number // seconds
  backups: Backup[]
  vpsUntil: Date | null
}

const list = (v?: string) => (v ?? '').split(/[\s,]+/).filter(Boolean)

// One `systemctl is-active a b c` prints one state per line; it exits non-zero when any unit is down, so the
// error is ignored and stdout read anyway. No systemd (a laptop) = every state unknown.
function unitStates(names: string[]): Promise<Unit[]> {
  if (!names.length) return Promise.resolve([])
  return new Promise((resolve) =>
    execFile('systemctl', ['is-active', ...names], { timeout: 3000 }, (_error, stdout) => {
      let lines = String(stdout ?? '').trim().split('\n')
      resolve(names.map((name, i) => ({ name, state: lines[i]?.trim() || 'tidak diketahui' })))
    }),
  )
}

// When each unit last became active, from one `systemctl show`; units come back in the order asked, separated by a
// blank line. A stopped unit, or no systemd (a laptop), gives null.
export function activeSince(names: string[]): Promise<Record<string, Date | null>> {
  let none = () => Object.fromEntries(names.map((n) => [n, null]))
  if (!names.length) return Promise.resolve({})
  return new Promise((resolve) =>
    execFile('systemctl', ['show', '--timestamp=unix', '-p', 'ActiveEnterTimestamp,ActiveState', ...names], { timeout: 3000 }, (error, stdout) => {
      if (error) return resolve(none())
      resolve(Object.fromEntries(names.map((n, i) => [n, parseSince(String(stdout).split(/\n\s*\n/)[i] ?? '')])))
    }),
  )
}

export function parseSince(block: string): Date | null {
  if (!/ActiveState=active\b/.test(block)) return null
  let at = /ActiveEnterTimestamp=@(\d+)/.exec(block)
  return at ? new Date(Number(at[1]) * 1000) : null
}

// The backup cron writes its last log line to <CORE_STATUS_DIR>/<name>-backup.txt; the file's time is the run.
async function backup(dir: string | undefined, name: string): Promise<Backup> {
  if (!dir) return { name, at: null, note: null }
  let file = `${dir.replace(/\/+$/, '')}/${name}-backup.txt`
  try {
    let [info, text] = await Promise.all([stat(file), readFile(file, 'utf8')])
    return { name, at: info.mtime, note: text.trim().split('\n').at(-1) ?? null }
  } catch {
    return { name, at: null, note: null }
  }
}

// Linux MemAvailable counts reclaimable cache as free; os.freemem() does not (so it shows ~98% on a healthy box).
export const memAvailable = (meminfo: string) => Number(/^MemAvailable:\s+(\d+) kB/m.exec(meminfo)?.[1] ?? NaN) * 1024
const available = async () => {
  let m = memAvailable(await readFile('/proc/meminfo', 'utf8').catch(() => ''))
  return Number.isFinite(m) ? m : freemem()
}

export async function server(env = process.env): Promise<ServerInfo> {
  let [units, disk, backups] = await Promise.all([
    unitStates(list(env.CORE_UNITS)),
    statfs('/'),
    Promise.all(list(env.CORE_BACKUPS).map((name) => backup(env.CORE_STATUS_DIR, name))),
  ])
  let until = env.CORE_VPS_UNTIL ? new Date(`${env.CORE_VPS_UNTIL}T00:00:00+07:00`) : null
  return {
    units,
    load: loadavg()[1] / Math.max(1, cpus().length),
    memUsed: totalmem() - (await available()),
    memTotal: totalmem(),
    diskUsed: (disk.blocks - disk.bavail) * disk.bsize,
    diskTotal: disk.blocks * disk.bsize,
    uptime: uptime(),
    backups,
    vpsUntil: until && !Number.isNaN(until.getTime()) ? until : null,
  }
}
