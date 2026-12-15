// Builds the pages from the mockup boards (like BunyiBos and YangBiasa): docs/mockup/*.dc.html →
//   app/actions/pages/markup.ts (static markup, interactive spots marked with data-* hooks) and public/halaman.css.
// Change a board, then run `npm run halaman`; do not edit the generated files by hand.
// The boards' own logic (demos, AI matcher, theme) is rebuilt in app/actions/pages/public/behavior.tsx.
import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

import { DOT_OFF, DOT_ON, EXAMPLES, WA } from '../app/actions/pages/public/shared.ts'

const ROOT = join(import.meta.dirname, '..')

const BLOBS: Record<string, string> = {
  '005acd73542d7ac916f69aef657260c1': 'ommi-putera.jpg',
  e9c6cf3ec80018b73e9ff8701de45f96: 'bunyibos-beranda.jpg',
  '8f8350b4ca4047426d64c60c6ad8891e': 'bunyibos-unit.jpg',
  dcce370e3b1be11aebe77ec66b6c89a8: 'bunyibos-catat.jpg',
  '3f119042411cde4bd5bd0ae8c9b84063': 'bunyibos-notif.png',
  e1c969f374918e7c26e67c5812577c30: 'yangbiasa-kartu.png',
  b0e92c4e5d94ebf0ef893954b91cb699: 'yangbiasa-pemilik.png',
  '9a499870eacb4f161971c41cc60a92c8': 'yangbiasa-kasir.png',
  bdfc7b9fd4f85794b2af72f5193b9b83: 'ikon-bunyibos.png',
  '38d3d6a8795fc4670c55a7a5de908282': 'ikon-yangbiasa.png',
}

function read(board: string) {
  let html = readFileSync(join(ROOT, 'docs/mockup', `${board}.dc.html`), 'utf8')
  let style = html.match(/<style>([\s\S]*?)<\/style>/)?.[1]
  let body = html.match(/<\/helmet>\s*([\s\S]*?)\s*<\/x-dc>/)?.[1]
  if (!style || !body) throw new Error(`${board}: <style> atau isi papan tidak ditemukan`)
  return { style, body }
}

// Each replacement must hit, so a changed board fails loudly instead of shipping a dead hook.
function swap(html: string, from: string | RegExp, to: string | ((...m: string[]) => string), board: string) {
  let hits = typeof from === 'string' ? html.split(from).length - 1 : (html.match(new RegExp(from.source, from.flags.includes('g') ? from.flags : from.flags + 'g')) ?? []).length
  if (!hits) throw new Error(`${board}: "${from}" tidak ditemukan`)
  return typeof from === 'string' ? html.replaceAll(from, to as string) : html.replace(from, to as (...m: string[]) => string)
}

const escapeAttr = (s: string) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;')

function build(board: string, hp: boolean) {
  let { style, body } = read(board)
  let b = body
  for (let [id, file] of Object.entries(BLOBS)) b = b.replaceAll(`/_blob/${id}`, `/img/${file}`)
  b = swap(b, 'data-theme="{{theme}}"', 'data-theme="light"', board)
  // shortcut: the desktop boards were drawn without a theme button, so the HP one is added here; move it into the boards if they are redrawn.
  if (!hp) {
    b = swap(b, />Kontak<\/a><\/nav>/, '>Kontak</a><button type="button" onClick="{{cycleTheme}}" aria-label="{{themeAria}}" style="min-height:48px;padding:0 16px;border-radius:14px;border:2px solid var(--line);background:transparent;color:var(--fg);font:inherit;font-weight:600;cursor:pointer">{{themeLabel}}</button></nav>', board)
  }
  if (b.includes('{{cycleTheme}}')) {
    b = swap(b, 'onClick="{{cycleTheme}}" aria-label="{{themeAria}}"', 'data-act="cycle-theme" aria-label="Tampilan: Terang. Ketuk untuk ganti."', board)
    b = swap(b, '{{themeLabel}}', '<span data-out="theme-label">Terang</span>', board)
  }
  if (b.includes('{{ring}}')) {
    b = swap(b, 'onClick="{{ring}}"', 'data-act="ring"', board)
    b = swap(b, '{{totalLabel}}', '<span data-out="total">Rp0</span>', board)
    b = swap(b, '{{countLabel}}', '<span data-out="count">Belum ada uang masuk.</span>', board)
    b = swap(b, 'onClick="{{stamp}}"', 'data-act="stamp"', board)
    b = swap(b, '{{stamps}}', '<span data-out="stamps">3</span>', board)
    b = swap(b, '{{stampLabel}}', '<span data-out="stamp-label">Tinggal 7 lagi untuk 1 kopi gratis</span>', board)
    b = swap(b, /<sc-for list="\{\{dots\}\}"[^>]*>([\s\S]*?)<\/sc-for>/, (_m, inner) =>
      Array.from({ length: 10 }, (_, i) => inner.replace('{{d.style}}', i < 3 ? DOT_ON : DOT_OFF).replace('<span', '<span data-dot')).join(''), board)
    // "Ceritakan masalah": the AI matcher.
    b = swap(b, / value="\{\{q\}\}" onInput="\{\{typeQ\}\}"/, ' data-in="q"', board)
    b = swap(b, /<sc-for list="\{\{examples\}\}"[^>]*>([\s\S]*?)<\/sc-for>/, (_m, inner) =>
      EXAMPLES.map((label) => inner.replace('onClick="{{e.pick}}"', `data-example="${escapeAttr(label)}"`).replace('{{e.label}}', label)).join(''), board)
    b = swap(b, 'onClick="{{search}}" disabled="{{loading}}" aria-busy="{{loading}}"', 'data-act="search"', board)
    b = swap(b, '{{searchLabel}}', '<span data-out="search-label">Carikan solusinya</span>', board)
    b = swap(b, /<sc-for list="\{\{matches\}\}"[^>]*>([\s\S]*?)<\/sc-for>/, (_m, inner) =>
      `<template data-tpl="match">${inner.replace(/\{\{m\.(\w+)\}\}/g, '%$1%')}</template><div data-out="matches" style="display:contents"></div>`, board)
    b = swap(b, '{{sourceNote}}', '<span data-out="source"></span>', board)
    for (let k of ['Ask', 'Pay', 'Use']) b = swap(b, `href="{{wa${k}}}"`, `href="${WA}" data-wa="${k.toLowerCase()}"`, board)
    b = swap(b, /<sc-if value="\{\{(\w+)\}\}">([\s\S]*?)<\/sc-if>/g, (_m, name, inner) => `<div data-show="${name}" hidden>${inner}</div>`, board)
  }
  let left = b.match(/\{\{[^}]*\}\}|<sc-[a-z]+/)
  if (left) throw new Error(`${board}: masih ada "${left[0]}" yang belum diterjemahkan`)
  // Phone copy: its own ids, so in-page links land in the visible copy.
  if (hp) {
    b = b.replace(/ id="([\w-]+)"/g, ' id="$1-hp"').replace(/ for="([\w-]+)"/g, ' for="$1-hp"').replace(/href="#([\w-]+)"/g, 'href="#$1-hp"')
  }
  return { style, body: b }
}

let pages = {
  LANDING_DESK: build('ArahStudio', false),
  LANDING_HP: build('ArahStudioHP', true),
  ABOUT_DESK: build('Tentang', false),
  ABOUT_HP: build('TentangHP', true),
}
let styles = new Set(Object.values(pages).map((p) => p.style.trim()))
if (styles.size !== 1) throw new Error('Gaya papan berbeda-beda; samakan <style> di keempat papan dulu')

// shortcut: desktop and phone boards ship as two copies switched by width; merge into one responsive markup if the boards converge.
let css = `/* Dibuat dari docs/mockup/*.dc.html oleh scripts/halaman.ts; jangan diubah langsung. */
${[...styles][0]}
.v-hp{display:none}
@media (max-width:899px){.v-desk{display:none}.v-hp{display:block}}
`
let ts = `// Dibuat dari docs/mockup/*.dc.html oleh scripts/halaman.ts (npm run halaman); ubah papannya, bukan file ini.\n` +
  Object.entries(pages).map(([k, p]) => `export const ${k} = ${JSON.stringify(p.body)}\n`).join('')
writeFileSync(join(ROOT, 'public/halaman.css'), css)
writeFileSync(join(ROOT, 'app/actions/pages/markup.ts'), ts)
console.log(`halaman: ${Object.entries(pages).map(([k, p]) => `${k} ${p.body.length}`).join(', ')}; CSS ${css.length}`)
