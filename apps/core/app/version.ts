import { readFileSync } from 'node:fs'

// Version from apps/core/package.json, read once at start (the server has no .git). Bump it with each change, as in MMG.
export const VERSION: string = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8')).version
