import { readFileSync } from 'node:fs'

// Which commit is running. `git archive` (the deploy) fills /build.txt through export-subst (.gitattributes); a working
// copy still holds the $Format placeholders, which read as "not recorded". The site and core ship from the same archive.
export type Build = { sha: string; at: Date; subject: string }

export function parseBuild(text: string): Build | null {
  let [sha, at, ...subject] = text.split('\n')
  if (!/^[0-9a-f]{40}$/.test(sha ?? '')) return null
  return { sha, at: new Date(at), subject: subject.join('\n').trim() }
}

let read = () => { try { return readFileSync(new URL('../../../../build.txt', import.meta.url), 'utf8') } catch { return '' } }
export const BUILD = parseBuild(read())
