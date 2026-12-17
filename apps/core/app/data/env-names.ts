import { readFile, stat } from 'node:fs/promises'

export type EnvName = { name: string; filled: boolean }
export type EnvNames = { at: Date; names: EnvName[] } | null

// deploy/env-names.sh (root cron) writes "NAME 1" / "NAME 0" lines; core never sees the values.
export const parseEnvNames = (text: string): EnvName[] =>
  text
    .split('\n')
    .map((line) => /^([A-Za-z_][A-Za-z0-9_]*) ([01])$/.exec(line.trim()))
    .filter((m) => m !== null)
    .map((m) => ({ name: m[1], filled: m[2] === '1' }))

export async function readEnvNames(unit: string, dir = process.env.CORE_STATUS_DIR): Promise<EnvNames> {
  if (!dir) return null
  let file = `${dir.replace(/\/+$/, '')}/${unit}-env.txt`
  try {
    let [info, text] = await Promise.all([stat(file), readFile(file, 'utf8')])
    return { at: info.mtime, names: parseEnvNames(text) }
  } catch {
    return null
  }
}
