import { readFile, stat } from 'node:fs/promises'

// Each repo's deploy/vps-deploy.sh tees its run to <CORE_STATUS_DIR>/<repo>-deploy.txt and ends with "selesai … kode N".
// ok is null while the run is still going (or was cut off before the last line).
export type DeployLog = { at: Date; lines: string[]; ok: boolean | null } | null

const LIMIT = 200

export function parseDeployLog(text: string): { lines: string[]; ok: boolean | null } {
  let lines = text.replace(/\x1b\[[0-9;]*m/g, '').split('\n').filter((l) => l.trim() !== '')
  let code = /^selesai .* kode (\d+)$/.exec(lines.at(-1) ?? '')
  return { lines: lines.slice(-LIMIT), ok: code ? code[1] === '0' : null }
}

export async function readDeployLog(repo: string, dir = process.env.CORE_STATUS_DIR): Promise<DeployLog> {
  if (!dir) return null
  let file = `${dir.replace(/\/+$/, '')}/${repo}-deploy.txt`
  try {
    let [info, text] = await Promise.all([stat(file), readFile(file, 'utf8')])
    return { at: info.mtime, ...parseDeployLog(text) }
  } catch {
    return null
  }
}
