import { unsafeHTML, type Handle } from 'remix/component'

import { Document, SITE } from '../document.tsx'
import { seats, type Seat, type Quota } from '../../data/quota.ts'
import { HeroBehavior } from './public/mode.tsx'

// Board "Tentang saya · desktop/HP": both copies ship, CSS shows one by width.

// Beranda ala halaman login: kolom kiri (65%) di-scroll berisi jendela chat lalu perkenalan; panel gelap kanan (35%) diam berisi bidang miring screenshot.
// Mode terang default; aksen cyan dan radius bulat dari tema 21st.dev "webly-liquid-neon", font General Sans di-host sendiri.
const SHOTS = ['bunyibos-beranda.webp', 'yangbiasa-kartu.webp', 'bunyibos-unit.webp', 'yangbiasa-pemilik.webp', 'bunyibos-catat.webp', 'yangbiasa-kasir.webp', 'bunyibos-notif.webp']
const HERO_CSS = `
img{width:auto;height:auto}
:root{--bg:#fff;--fg:oklch(.18 0 0);--muted-fg:oklch(.48 0 0);--border:oklch(.9 0 0);--card:oklch(.985 0 0);--surface:#fff;--primary:oklch(.855 .146 206.481);--primary-ink:oklch(.52 .12 215);--panel:oklch(.116 0 0);--scheme:light;--on-light:block;--on-dark:none}
/* Mode gelap: dipilih langsung, atau "Ikuti perangkat" saat perangkatnya gelap. Token dari tema webly-liquid-neon. */
body:has(#mode-dark:checked){--bg:oklch(.116 0 0);--fg:oklch(.985 0 0);--muted-fg:oklch(.724 0 0);--border:oklch(.26 0 0);--card:oklch(.15 0 0);--surface:oklch(.2 0 0);--primary-ink:oklch(.855 .146 206.481);--panel:oklch(.17 0 0);--scheme:dark;--on-light:none;--on-dark:block}
/* Browser lama tanpa oklch (sebelum sekitar 2023): nilai hex yang sama, supaya warna tidak hilang. */
@supports not (color:oklch(0 0 0)){:root{--fg:#121212;--muted-fg:#5d5d5d;--border:#dedede;--card:#fafafa;--primary:#06eaff;--primary-ink:#007994;--panel:#050505}body:has(#mode-dark:checked){--bg:#050505;--fg:#fafafa;--muted-fg:#a6a6a6;--border:#242424;--card:#0b0b0b;--surface:#161616;--primary-ink:#06eaff;--panel:#0f0f0f}}
@media (prefers-color-scheme:dark){body:has(#mode-system:checked){--bg:oklch(.116 0 0);--fg:oklch(.985 0 0);--muted-fg:oklch(.724 0 0);--border:oklch(.26 0 0);--card:oklch(.15 0 0);--surface:oklch(.2 0 0);--primary-ink:oklch(.855 .146 206.481);--panel:oklch(.17 0 0);--scheme:dark;--on-light:none;--on-dark:block}}
body{margin:0;background:var(--bg);color:var(--fg);font-family:'General Sans','DM Sans',system-ui,sans-serif;color-scheme:var(--scheme);transition:background-color .2s,color .2s}
.mode{position:absolute;top:20px;left:20px;z-index:2;display:flex;gap:2px;margin:0;padding:4px;border:1px solid var(--border);border-radius:3rem;background:var(--card)}
.mode legend{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}
.mode label{position:relative;padding:7px 14px;border-radius:3rem;font-size:13px;font-weight:500;color:var(--muted-fg);cursor:pointer;white-space:nowrap}
.mode input{position:absolute;inset:0;margin:0;opacity:0;cursor:pointer}
.mode label:has(input:checked){background:var(--fg);color:var(--bg)}
.mode label:has(input:focus-visible){outline:2px solid var(--primary-ink);outline-offset:2px}
.hero{position:relative}
/* Panel kanan 35%: menjorok 10px dari tepi seperti kartu foto di halaman login, diam saat kolom kiri di-scroll. */
.wall{position:fixed;top:10px;right:10px;bottom:10px;width:calc(var(--wall) - 20px);border-radius:24px;background:var(--panel);overflow:hidden;perspective:1100px}
.wall::after{content:"";position:absolute;inset:0;pointer-events:none;background:linear-gradient(var(--panel),transparent 18%,transparent 82%,var(--panel))}
/* Bidang miring: kolom ganjil naik, kolom genap turun. */
.plane{position:absolute;top:-35%;left:-12%;width:150%;height:170%;display:grid;grid-template-columns:repeat(4,1fr);gap:16px;transform:rotateX(24deg) rotateY(18deg) rotateZ(14deg)}
.col{overflow:hidden}
.track{display:flex;flex-direction:column;gap:16px;padding-bottom:16px;animation:wall-up 70s linear infinite}
.col:nth-child(even) .track{animation-direction:reverse}
.track img{display:block;width:100%;border-radius:20px;border:1px solid rgb(255 255 255/.08);box-sizing:border-box}
@keyframes wall-up{to{transform:translateY(-50%)}}
.wall.still .track{animation-play-state:paused}
/* Kolom kiri: isi selebar 440px di tengah area 65%. */
.hero-copy{position:relative;box-sizing:border-box;width:var(--left);min-height:100vh;min-height:100svh;display:flex;flex-direction:column;justify-content:center;padding:64px max(24px,calc((var(--left) - var(--col))/2))}
.sr-only{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}
/* Jendela chat mini: kolom "tulis pesan" adalah tautan WhatsApp, jadi ajakan utamanya berbentuk percakapan. */
.products{display:flex;justify-content:center;flex-wrap:wrap;gap:12px clamp(20px,3vw,36px);margin:0 0 28px}
.products a{display:block;border-radius:14px}
.products a:hover{opacity:.85}
.products a:focus-visible{outline:3px solid var(--fg);outline-offset:6px}
.products img{height:clamp(32px,4.4vw,44px);width:auto}
/* Tulisan logo gelap hilang di mode gelap, jadi ada versi krem yang ditukar lewat variabel tema. */
.on-light{display:var(--on-light)}
.on-dark{display:var(--on-dark)}
.chatbox{background:var(--card);border:1px solid var(--border);border-radius:28px;padding:8px}
.chatbox-head{display:flex;align-items:center;gap:12px;padding:10px 12px 6px}
.chatbox-head img{flex:none;width:44px;height:44px;border-radius:50%;object-fit:cover}
.chatbox-head b{display:block;font-size:16px;font-weight:600}
.chatbox-head span{font-size:13px;color:var(--muted-fg)}
.msg{margin:8px 12px 14px;width:fit-content;max-width:88%;background:var(--surface);border:1px solid var(--border);border-radius:22px 22px 22px 6px;padding:12px 16px;font-size:16px;line-height:1.45}
.msg-meta{margin:-6px 14px 12px;font-size:12px;color:var(--muted-fg)}
.msg-meta::before{content:"";display:inline-block;width:7px;height:7px;margin-right:6px;border-radius:50%;background:#22c55e;vertical-align:1px}
.compose{display:flex;align-items:flex-end;gap:10px;min-height:56px;padding:6px 6px 6px 20px;box-sizing:border-box;border-radius:28px;background:var(--surface);border:1px solid var(--border);transition:border-color .2s}
.compose:hover,.compose:focus-within{border-color:var(--primary-ink)}
.compose textarea{flex:1;min-width:0;align-self:center;max-height:160px;padding:8px 0;border:0;background:none;color:var(--fg);font:inherit;font-size:16px;line-height:1.45;resize:none;outline:none;field-sizing:content}
.compose textarea::placeholder{color:var(--muted-fg)}
.compose:has(textarea:focus-visible){outline:3px solid var(--fg);outline-offset:3px}
button.send{border:0;cursor:pointer;font:inherit}
button.send:disabled{opacity:.5;cursor:progress}
button.send:focus-visible{outline:3px solid var(--fg);outline-offset:2px}
.chat-more{margin:10px 6px 2px;display:grid;gap:8px;animation:rise .3s both}
.chat-more[hidden]{display:none}
.chat-more label{display:flex;flex-wrap:wrap;align-items:baseline;gap:6px 4px;font-size:13px;font-weight:600}
.chat-more label input{flex-basis:100%}
.chat-more label span{font-weight:400;color:var(--muted-fg)}
.chat-more input:not(.trap){box-sizing:border-box;width:100%;padding:11px 16px;border:1px solid var(--border);border-radius:3rem;background:var(--surface);color:var(--fg);font:inherit;font-size:16px}
.chat-more input:focus-visible{outline:3px solid var(--primary-ink);outline-offset:2px}
.chat-note{margin:0;font-size:12px;color:var(--muted-fg)}
.chat-status{margin:8px 12px 2px;font-size:13px;color:oklch(.55 .17 25)}
.chat-status:empty{display:none}
/* Pesan yang sudah terkirim, balon kanan seperti di aplikasi chat. */
.chat-log:empty{display:none}
.chat-log{display:grid;gap:4px;margin:0 12px 12px}
.msg.me{justify-self:end;margin:0;max-width:88%;background:var(--fg);color:var(--bg);border-color:var(--fg);border-radius:22px 22px 6px 22px;white-space:pre-wrap;overflow-wrap:anywhere;animation:rise .3s both}
.me-meta{justify-self:end;font-size:12px;color:var(--muted-fg)}
.compose:focus-visible,.hero-more:focus-visible{outline:3px solid var(--fg);outline-offset:3px}
.send{margin-left:auto;flex:none;width:44px;height:44px;border-radius:50%;display:grid;place-items:center;background:var(--primary);color:#000}
.hero-more{align-self:flex-start;margin:20px 0 0 20px;padding:0 0 2px;border:0;border-bottom:1px solid var(--border);background:none;color:var(--fg);font:inherit;font-weight:500;cursor:pointer}
.jump{position:fixed;z-index:15;top:20px;right:calc(var(--wall) + 20px)}
.jump summary{display:grid;place-items:center;width:44px;height:44px;box-sizing:border-box;border:1px solid var(--border);border-radius:50%;background:var(--card);color:var(--fg);list-style:none;cursor:pointer}
.jump summary::-webkit-details-marker{display:none}
.jump summary:hover{border-color:var(--primary-ink)}
.jump svg path{fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round}
.jump .i-close,.jump[open] .i-open{display:none}
.jump[open] .i-close{display:inline}
.jump nav{position:absolute;top:52px;right:0;display:grid;min-width:220px;padding:6px;border:1px solid var(--border);border-radius:20px;background:var(--surface);box-shadow:0 18px 40px -18px rgb(0 0 0/.35);animation:jump-in .16s ease-out}
.jump nav a{padding:11px 14px;border-radius:14px;color:var(--fg);font-weight:500;text-decoration:none}
.jump nav a:hover,.jump nav a:focus-visible{background:var(--card)}
@keyframes jump-in{from{opacity:0;transform:translateY(-4px)}}
@media (prefers-reduced-motion:reduce){.jump nav{animation-duration:.32s}}
#chat,main section[id],#kontak{scroll-margin-top:84px}
.skip{position:absolute;left:12px;top:-60px;z-index:20;padding:10px 16px;border-radius:99px;background:var(--fg);color:var(--bg);font-weight:600;text-decoration:none}
.skip:focus{top:12px}
.hero-more:hover{border-color:var(--primary-ink)}
/* Petunjuk scroll di dasar layar pertama; tautan ke perkenalan, panahnya memantul pelan. */
html{scroll-behavior:smooth}
.more{position:absolute;left:50%;bottom:28px;transform:translateX(-50%);display:flex;flex-direction:column;align-items:center;gap:6px;font-size:13px;color:var(--muted-fg);text-decoration:none;transition:opacity .3s,visibility .3s}
.more.gone{opacity:0;visibility:hidden}
.more:hover{color:var(--fg)}
.more:focus-visible{outline:3px solid var(--fg);outline-offset:4px;border-radius:8px}
.more svg{animation:nudge 1.6s ease-in-out infinite}
@keyframes nudge{50%{transform:translateY(6px)}}
/* Footer memakai bahasa visual yang sama: kartu seperti jendela chat, tautan berupa pil seperti tombol mode. */
.site-foot{box-sizing:border-box;width:var(--left);padding:48px max(24px,calc((var(--left) - var(--col))/2)) 32px}
/* Dua kolom: profil di kiri, kelompok tautan di kanan; bertumpuk di layar sempit. */
.foot-card{display:grid;grid-template-columns:minmax(0,2fr) minmax(0,3fr);gap:8px 16px;align-items:start;background:var(--card);border:1px solid var(--border);border-radius:28px;padding:16px 16px 20px}
.foot-head{flex-direction:column;align-items:flex-start}
.foot-links h2:first-child{margin-top:12px}
@media (max-width:900px){.foot-card{grid-template-columns:1fr}.foot-head{flex-direction:row;align-items:center}}
.foot-head{gap:16px;padding:12px 12px 4px}
.foot-head img{width:64px;height:64px}
.foot-head b{font-size:18px}
.foot-head span{display:block;margin-top:2px;font-size:14px;line-height:1.45}
/* Sheet Peta situs: menutup panel screenshot kanan persis seukurannya, tanpa blur; isinya fakta tentang saya. */
/* Sheet = latar persegi warna kartu (sama dengan kartu lain), sepenuh kolom kanan, sebagai pemisah dari isi kiri; kartunya duduk di atasnya. */
.sheet{box-sizing:border-box;position:fixed;inset:0 0 0 auto;width:var(--wall);height:auto;max-width:none;max-height:none;margin:0;padding:10px;border:0;border-left:1px solid var(--border);border-radius:0;background:var(--card);color:var(--fg);overflow-y:auto;overscroll-behavior:contain}
.sheet[open]{animation:sheet-in .28s cubic-bezier(.2,.8,.2,1)}
@keyframes sheet-in{from{transform:translateX(24px);opacity:0}}
.sheet::backdrop{background:transparent}
/* Sheet menutup penuh panel layar gelap; panelnya disembunyikan supaya tepinya tidak mengintip di sudut. */
body:has(.sheet[open]) .wall{visibility:hidden}
/* Kartu sheet memakai warna permukaan (putih di mode terang); kotak di dalamnya bertukar ke warna kartu supaya tetap terlihat. */
.sheet{--sheet-bg:var(--surface);--sheet-inner:color-mix(in oklch,var(--card),#000 3%)}
.sheet-in{--surface:var(--sheet-inner);box-sizing:border-box;min-height:100%;padding:28px 28px 32px;border:1px solid var(--border);border-radius:24px;background:var(--sheet-bg)}
.sheet header{display:flex;align-items:flex-start;justify-content:space-between;gap:16px}
.sheet h2{margin:0;font-size:30px;line-height:1.1;font-weight:600;letter-spacing:-.02em;color:var(--fg)}
.sheet h2 img{height:40px;width:auto}
.sheet-lead{margin:12px 0 0;font-size:16px;line-height:1.5;color:var(--muted-fg)}
.sheet header button{flex:none;width:36px;height:36px;border:1px solid var(--border);border-radius:50%;background:var(--surface);color:var(--fg);font:inherit;font-size:18px;cursor:pointer}
.sheet h3{margin:0;font-size:15px;font-weight:600}
.sheet-list p{margin:4px 0 0;font-size:14px;line-height:1.55;color:var(--muted-fg)}
/* Layar asli, bisa digeser ke samping. */
.sheet-shots{display:flex;gap:12px;margin:24px -28px 0;padding:0 28px 4px;overflow-x:auto;scroll-snap-type:x mandatory;scroll-padding:0 28px;scrollbar-width:none}
.sheet-shots figure{flex:none;margin:0;scroll-snap-align:start}
.sheet-shots img{display:block;height:300px;width:auto}
.sheet-shots figcaption{max-width:150px;margin-top:8px;font-size:12px;line-height:1.4;color:var(--muted-fg)}
/* Tiga angka kunci. */
.sheet-stats{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;margin:24px 0 0;padding:0;list-style:none}
.sheet-stats li{padding:14px 12px;border-radius:18px;background:var(--surface)}
.sheet-stats strong{display:block;white-space:nowrap;font-size:clamp(17px,1.6vw,22px);line-height:1.1;font-weight:600;letter-spacing:-.02em;color:var(--fg)}
.sheet-stats span{display:block;margin-top:6px;font-size:12px;line-height:1.35;color:var(--muted-fg)}
.sheet .one,.sheet .split,.sv-vs,.sv-del,.sv-ladder,.sv-digits{margin:20px 0 0}
.sv-vs{display:grid;grid-template-columns:1fr auto 1fr;align-items:center;gap:10px}
.sv-vs>div{display:grid;gap:8px;padding:14px;border:1px solid var(--border);border-radius:20px;background:var(--surface)}
.sv-vs>div+b+div{border-color:var(--primary);box-shadow:0 0 0 3px color-mix(in oklch,var(--primary) 22%,transparent)}
.sv-vs small{font-size:12px;color:var(--muted-fg)}
.sv-vs span{display:flex;flex-wrap:wrap;gap:6px}
.sv-vs s,.sv-vs em{padding:3px 10px;border-radius:99px;font-size:13px;font-style:normal}
.sv-vs s{border:1px dashed var(--border);color:var(--muted-fg);text-decoration-color:#ec4899;text-decoration-thickness:2px}
.sv-vs em{border:1.5px dashed var(--primary-ink);font-weight:600}
.sv-vs b{font-size:20px;color:var(--muted-fg)}
.sv-del{display:grid;gap:10px;padding:16px;border:1px solid var(--border);border-radius:20px;background:var(--surface)}
.sv-del-bar{position:relative;height:8px;border-radius:99px;background:repeating-linear-gradient(90deg,var(--border) 0 6px,transparent 6px 10px)}
.sv-del-bar::before,.sv-del-bar::after{content:"";position:absolute;top:50%;width:14px;height:14px;border-radius:50%;transform:translateY(-50%)}
.sv-del-bar::before{left:0;background:var(--primary)}
.sv-del-bar::after{right:0;border:2px solid #10b981;background:var(--surface)}
.sv-del-bar i{position:absolute;inset:0 auto 0 0;width:35%;border-radius:inherit;background:var(--primary)}
.sv-del-ends{display:flex;justify-content:space-between;gap:12px;font-size:12px;color:var(--muted-fg)}
.sv-del-ends>span{display:grid;gap:2px}
.sv-del-ends>span+span{text-align:right}
.sv-del-ends b{font-size:14px;font-weight:600;color:var(--fg)}
.sv-del figcaption,.sv-digits figcaption{font-size:12px;line-height:1.45;color:var(--muted-fg)}
.sv-ladder{display:grid;grid-template-columns:repeat(3,1fr);align-items:end;gap:10px;height:170px;padding:16px 16px 12px;border:1px solid var(--border);border-radius:20px;background:var(--surface)}
.sv-ladder span{display:grid;grid-template-rows:1fr auto auto;height:100%;text-align:center}
.sv-ladder i{align-self:end;height:var(--h);margin:0 10px 8px;border-radius:12px 12px 4px 4px;background:color-mix(in oklch,var(--primary) 60%,var(--surface))}
.sv-ladder span:first-child i{background:#fde047}
.sv-ladder b{font-size:15px;font-weight:600}
.sv-ladder small{font-size:11px;color:var(--muted-fg)}
.sv-digits{display:grid;grid-template-columns:auto auto 1fr;align-items:center;gap:12px;padding:16px;border:1px solid var(--border);border-radius:20px;background:var(--surface)}
.sv-keys{display:flex;gap:5px}
.sv-keys i{display:grid;place-items:center;width:28px;height:36px;border:2px solid var(--fg);border-radius:9px;font-style:normal;font-weight:700}
.sv-keys i:last-child{border-color:#f59e0b}
.sv-arrow{color:var(--muted-fg);font-size:18px}
.sv-stamps{display:grid;grid-template-columns:repeat(5,1fr);gap:4px;justify-self:start}
.sv-stamps i{width:16px;height:16px;border:1.5px dashed var(--border);border-radius:50%}
.sv-stamps i.on{border:0;background:#f59e0b}
.sv-digits figcaption{grid-column:1/-1}
.sheet-quote{margin:24px 0 0;padding:4px 0 4px 18px;border-left:3px solid var(--primary);font-size:19px;line-height:1.45;font-weight:500;letter-spacing:-.01em;color:var(--fg)}
.sheet-list{margin:28px 0 0;padding:0;list-style:none;display:grid;gap:10px;counter-reset:n}
.sheet-list li{counter-increment:n;position:relative}
.sheet[open] .sheet-list li{animation:rise .45s both}
.sheet-list li:nth-child(2){animation-delay:.05s}.sheet-list li:nth-child(3){animation-delay:.1s}.sheet-list li:nth-child(4){animation-delay:.15s}.sheet-list li:nth-child(5){animation-delay:.2s}
@keyframes rise{from{opacity:0;transform:translateY(8px)}}
/* timeline: garis vertikal dengan titik per babak. */
.timeline{gap:0}
.timeline li{padding:0 0 22px 28px}
.timeline li::before{content:"";position:absolute;left:5px;top:16px;bottom:-2px;width:2px;background:var(--border)}
.timeline li:last-child::before{display:none}
.timeline li::after{content:"";position:absolute;left:0;top:4px;width:12px;height:12px;border-radius:50%;background:var(--card);box-shadow:inset 0 0 0 3px var(--primary)}
.timeline li:last-child::after{background:var(--primary)}
.timeline h3{font-size:13px;font-weight:600;letter-spacing:.02em;color:var(--primary-ink)}
.timeline p{margin-top:2px;font-size:15px;color:var(--fg)}
/* pillars: angka besar di samping. */
.pillars li{display:grid;grid-template-columns:56px 1fr;gap:4px 12px;padding:18px 18px 18px 14px;border-radius:20px;background:var(--surface)}
.pillars li::before{content:counter(n);grid-row:span 2;font-size:44px;line-height:.9;font-weight:600;letter-spacing:-.04em;color:var(--primary)}
.pillars p{margin:0}
/* checks: tanda centang. */
.checks li{padding:14px 16px 14px 50px;border-radius:18px;background:var(--surface)}
.checks li::before{content:"";position:absolute;left:16px;top:15px;width:22px;height:22px;border-radius:50%;background:var(--primary) url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Cpath d='m6 12.5 4 4 8-9' fill='none' stroke='%23000' stroke-width='2.6' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E") center/14px no-repeat}
/* numbered: 01, 02, ... */
.numbered li{padding:14px 16px 14px 56px;border-radius:18px;background:var(--surface)}
.numbered li::before{content:counter(n,decimal-leading-zero);position:absolute;left:16px;top:14px;font-size:15px;font-weight:600;font-variant-numeric:tabular-nums;color:var(--primary-ink)}
.sheet-note{margin:12px 0 0;padding:14px 16px;border:1px dashed var(--border);border-radius:18px;font-size:14px;line-height:1.55;color:var(--muted-fg)}
.sheet-price{margin-top:28px;padding:6px 18px 16px;border-radius:20px;border:1px solid var(--border)}
.sheet-price dl{margin:0}
.sheet-price div{display:flex;justify-content:space-between;gap:12px;padding:12px 0;border-bottom:1px solid var(--border);font-size:14px}
.sheet-price dt{color:var(--muted-fg)}
.sheet-price dd{margin:0;font-weight:600;text-align:right}
.sheet-price p{margin:12px 0 0;font-size:13px;line-height:1.5;color:var(--muted-fg)}
.sheet-cta{display:flex;flex-wrap:wrap;align-items:center;gap:10px 18px;margin-top:28px}
.sheet-chat{font-size:14px;font-weight:500;color:var(--fg);text-decoration:none;border-bottom:1px solid var(--border)}
.sheet-chat:hover{border-color:var(--primary-ink)}
.sheet-chat:only-child{padding:12px 20px;border:0;border-radius:3rem;background:var(--fg);color:var(--bg);font-size:15px;font-weight:600}
.foot-card h2{margin:16px 12px 8px;font-size:12px;font-weight:500;color:var(--muted-fg)}
.foot-card ul{margin:0;padding:0 8px;list-style:none;display:flex;flex-wrap:wrap;gap:6px}
.foot-card :is(a,button){display:flex;font-family:inherit;cursor:pointer;align-items:center;gap:8px;padding:7px 14px;border:1px solid var(--border);border-radius:3rem;background:var(--surface);font-size:13px;font-weight:500;color:var(--fg);text-decoration:none}
.foot-card a:has(img){padding-left:6px}
/* Logo resmi apa adanya, tanpa ubin. */
.foot-card a img,.foot-card a svg{width:20px;height:20px;object-fit:contain}
/* Jendela chat berkedip cyan saat dibuka dari tautan "chat saya" di bagian lain. */
.chatbox.ping{animation:ping 1.2s ease-out}
@keyframes ping{0%{box-shadow:0 0 0 0 color-mix(in oklch,var(--primary) 70%,transparent)}100%{box-shadow:0 0 0 14px transparent}}
@media (prefers-reduced-motion:reduce){.chatbox.ping{animation-duration:2.4s}}
.foot-card a.foot-logo{padding:4px 6px;border:0;background:none}
.foot-card a.foot-logo img{width:auto;height:26px}
.foot-card :is(a,button):hover{border-color:var(--primary-ink)}
.site-foot small{display:block;margin-top:20px;text-align:center;font-size:12px;color:var(--muted-fg)}
/* Perkenalan: paragraf besar dengan coretan tangan (stabilo, lingkaran, garis bawah) di kata kunci. */
/* Satu lebar kolom untuk semua section di bawah layar pertama, supaya tepinya lurus. */
/* Panel kanan 35% layar, minimal 420px supaya screenshot tetap terbaca di tablet; kolom kiri sisanya. */
:root{--col:500px;--wall:max(35vw,420px);--left:calc(100% - var(--wall))}
.intro{box-sizing:border-box;width:var(--left);padding:24px max(24px,calc((var(--left) - var(--col))/2)) 40px}
.block{box-sizing:border-box;width:var(--left);padding:56px max(24px,calc((var(--left) - var(--col))/2)) 8px}
.block>h2{margin:0;font-size:clamp(26px,2.2vw,32px);line-height:1.2;font-weight:600;letter-spacing:-.01em;color:var(--fg)}
.block>p{margin:10px 0 24px;font-size:16px;line-height:1.55;color:var(--muted-fg)}
/* Kartu produk: gaya jendela chat; harga sebagai baris label-nilai. */
.app-card{background:var(--card);border:1px solid var(--border);border-radius:28px;padding:20px;margin-bottom:14px}
.app-card>img{height:36px;width:auto}
.app-card>p{margin:12px 0 0;font-size:16px;line-height:1.5}
.app-card ul{margin:12px 0 0;padding:0;list-style:none;display:flex;flex-wrap:wrap;gap:6px}
.app-card li{padding:4px 10px;border:1px solid var(--border);border-radius:3rem;background:var(--surface);font-size:12px;color:var(--muted-fg)}
.app-card dl{margin:16px 0 0;border-radius:18px;background:var(--surface);padding:4px 14px}
.app-card dl div{display:flex;justify-content:space-between;gap:16px;padding:10px 0;font-size:14px}
.app-card dl div+div{border-top:1px solid var(--border)}
.app-card dt{color:var(--muted-fg)}
.app-card dd{margin:0;font-weight:600;text-align:right}
.app-card{transition:border-color .2s,box-shadow .2s}
.quota{margin:14px 0 0;padding:14px 16px;border:1px solid var(--border);border-radius:18px;background:var(--surface)}
.quota-top{display:flex;justify-content:space-between;gap:12px;font-size:14px;color:var(--muted-fg)}
.quota-top b{color:var(--fg);white-space:nowrap}
.quota-bar{height:8px;margin:10px 0;border-radius:8px;background:var(--border);overflow:hidden}
.quota-bar i{display:block;height:100%;border-radius:8px;background:var(--primary)}
.quota p{margin:0;font-size:13px;line-height:1.5;color:var(--muted-fg)}
.card-actions{display:flex;align-items:center;flex-wrap:wrap;gap:10px 16px;margin-top:16px}
.card-actions button{padding:10px 18px;border:0;border-radius:3rem;background:var(--fg);color:var(--bg);font:inherit;font-size:14px;font-weight:600;cursor:pointer}
.card-actions button:hover{opacity:.9}
.card-actions a{font-size:14px;font-weight:500;color:var(--fg);text-decoration:none;border-bottom:1px solid var(--border)}
/* Target sentuh minimal 44px tanpa mengubah tampilan garis bawahnya. */
.card-actions a,.story-wa{position:relative}
.card-actions a::after,.story-wa::after{content:"";position:absolute;inset:-12px -6px}
.card-actions a:hover{border-color:var(--primary-ink)}
.sheet-link{display:inline-block;padding:12px 20px;border-radius:3rem;background:var(--fg);color:var(--bg);font-size:15px;font-weight:600;text-decoration:none}
.app-card:has(.peek){overflow:hidden;padding-bottom:0}
/* Layar menempel di tepi bawah kartu, terpotong oleh kartu itu sendiri. */
.peek{display:grid;grid-template-columns:1fr 1fr;gap:10px;height:190px;margin:20px 0 0;overflow:hidden}
/* Bingkai HP: semua screenshot aplikasi tampil di dalam ponsel, lengkap dengan pulau kamera. */
.phone{position:relative;display:block;padding:5px;border-radius:30px;background:#141414;box-shadow:inset 0 0 0 1px rgb(255 255 255/.08),0 12px 28px -14px rgb(0 0 0/.45)}
.phone::before{content:"";position:absolute;z-index:1;top:10px;left:50%;width:28%;height:8px;border-radius:8px;background:#000;transform:translateX(-50%)}
.phone img{display:block;border-radius:25px}
.peek .phone{padding-bottom:0;border-radius:28px 28px 0 0}
.peek .phone img{width:100%;height:auto;border-radius:23px 23px 0 0}
.note{margin:4px 0 0;font-size:14px;line-height:1.5;color:var(--muted-fg)}
.combo{display:grid;grid-template-columns:auto 1fr;align-items:center;gap:8px 20px;margin:14px 0 0;padding:16px 20px;border:1.5px dashed var(--border);border-radius:24px}
.combo-logos{display:flex;align-items:center;gap:8px}
.combo-logos img{height:26px;width:auto}
.combo-logos b{font-size:20px;font-weight:600;color:var(--muted-fg)}
.combo-price{display:grid;justify-items:end;line-height:1.2}
.combo-price s{font-size:13px;color:var(--muted-fg);text-decoration-color:#ec4899;text-decoration-thickness:2px}
.combo-price strong{font-size:22px;font-weight:600}
.combo-price small,.combo figcaption{font-size:12px;color:var(--muted-fg)}
.combo figcaption{grid-column:1/-1}
@container (max-width:440px){.combo{grid-template-columns:1fr}.combo-price{justify-items:start}}
.block{container-type:inline-size}
.split{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin:14px 0 0}
.split>div{padding:14px 16px;border:1px solid var(--border);border-radius:20px;background:var(--card)}
.split>div+div{border-color:var(--primary);box-shadow:0 0 0 3px color-mix(in oklch,var(--primary) 22%,transparent)}
.split-head{display:flex;align-items:center;gap:8px;font-size:14px;font-weight:600}
.split-head img,.split-ai{width:24px;height:24px;border-radius:50%;object-fit:cover}
.split-ai{display:grid;place-items:center;background:var(--fg);color:var(--bg);font-size:10px;font-style:normal;font-weight:700}
.split ul{display:flex;flex-wrap:wrap;gap:6px;margin:10px 0 0;padding:0;list-style:none}
.split li{padding:4px 10px;border:1px solid var(--border);border-radius:99px;font-size:13px;color:var(--muted-fg)}
.split>div+div li{border-style:dashed;border-color:var(--primary-ink);color:var(--fg);font-weight:600}
@container (max-width:440px){.split{grid-template-columns:1fr}}
.story textarea{box-sizing:border-box;display:block;width:100%;min-height:120px;padding:16px 18px;border:1px solid var(--border);border-radius:22px;background:var(--card);color:var(--fg);font:inherit;font-size:16px;line-height:1.5;resize:vertical}
.story textarea:focus-visible{outline:3px solid var(--primary-ink);outline-offset:2px}
.story-actions{display:flex;flex-wrap:wrap;align-items:center;gap:10px 18px;margin-top:12px}
.story-btn{display:inline-flex;align-items:center;gap:10px;padding:12px 18px 12px 20px;border:0;border-radius:3rem;background:var(--fg);color:var(--bg);font:inherit;font-weight:600;font-size:15px;cursor:pointer}
.story-btn:hover{opacity:.9}
.story-btn[aria-busy=true]{opacity:.6;cursor:progress}
.story-wa{font-size:14px;font-weight:500;color:var(--fg);text-decoration:none;border-bottom:1px solid var(--border)}
.story-wa:hover{border-color:var(--primary-ink)}
.story :is(button,a,input):focus-visible{outline:3px solid var(--primary-ink);outline-offset:3px}
/* Jawaban AI, gaya balon chat seperti jendela chat di atas. */
/* Di sheet: cerita pengunjung sebagai balon kanan, jawaban asisten sebagai balon kiri. */
.asked{margin:24px 0 0 auto;max-width:85%;width:fit-content;padding:12px 16px;border-radius:22px 22px 6px 22px;background:var(--fg);color:var(--bg);font-size:15px;line-height:1.5;white-space:pre-wrap;overflow-wrap:anywhere}
.steps{display:grid;gap:2px;margin:16px 0 0;padding:0;list-style:none}
.steps li{position:relative;padding:6px 0 6px 30px;font-size:14px;line-height:1.4;color:var(--muted-fg)}
.steps li::before{content:"";position:absolute;left:0;top:7px;box-sizing:border-box;width:18px;height:18px;border:2px solid var(--border);border-radius:50%}
.steps li:not(:last-child)::after{content:"";position:absolute;left:8px;top:27px;bottom:-5px;width:2px;background:var(--border)}
.steps b{font-weight:500}
.steps small{display:block;font-size:12px}
.steps small:empty{display:none}
.steps [data-s=active]{color:var(--fg)}
.steps [data-s=active]::before{border-color:var(--primary) transparent var(--primary) var(--primary);animation:spin .8s linear infinite}
.steps [data-s=done]{color:var(--fg)}
.steps [data-s=done]::before,.steps [data-s=fail]::before{border:0;background:var(--primary) url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Cpath d='m6 12.5 4 4 8-9' fill='none' stroke='%23000' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E") center/12px no-repeat}
.steps [data-s=fail]::before{background:oklch(.7 .17 25) url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Cpath d='M7 7l10 10M17 7 7 17' fill='none' stroke='%23000' stroke-width='3' stroke-linecap='round'/%3E%3C/svg%3E") center/11px no-repeat}
.steps [data-s=done]:not(:last-child)::after{background:var(--primary)}
@keyframes spin{to{transform:rotate(1turn)}}
@media (prefers-reduced-motion:reduce){.steps [data-s=active]::before{animation-duration:2.4s}}
.reply{margin-top:14px;padding:16px 18px 18px;border:1px solid var(--border);border-radius:6px 22px 22px 22px;background:var(--surface);animation:rise .4s both}
.reply-list li{border:1px solid var(--border)}
body:has(#d-cerita[open]) #cerita-isi{border-color:var(--primary);box-shadow:0 0 0 3px color-mix(in oklch,var(--primary) 35%,transparent)}
.reply-head{display:flex;align-items:center;gap:8px;margin:0;font-size:13px;font-weight:600}
.reply-head small{margin-left:auto;font-weight:400;color:var(--muted-fg)}
.reply-badge{display:grid;place-items:center;width:24px;height:24px;border-radius:50%;background:var(--primary);color:#000;font-size:10px;font-weight:700}
.reply-text{margin:10px 0 0;font-size:15px;line-height:1.55}
.reply-list{display:grid;gap:10px;margin:12px 0 0;padding:0;list-style:none}
.reply-list li{padding:14px 16px;border-radius:18px;background:var(--card)}
.reply-list img{height:28px;width:auto}
.reply-list p{margin:6px 0 0;font-size:14px;line-height:1.5;color:var(--muted-fg)}
.reply-list div{display:flex;flex-wrap:wrap;align-items:center;gap:8px 16px;margin-top:12px}
.reply-list button{padding:8px 14px;border:0;border-radius:3rem;background:var(--fg);color:var(--bg);font:inherit;font-size:13px;font-weight:600;cursor:pointer}
.reply-list a{font-size:13px;font-weight:500;color:var(--fg);text-decoration:none;border-bottom:1px solid var(--border)}
.idea-open{margin-top:12px;padding:0;border:0;background:none;color:var(--muted-fg);font:inherit;font-size:13px;text-decoration:underline;text-underline-offset:3px;cursor:pointer}
.idea{display:grid;gap:8px;margin-top:14px;justify-items:start}
.idea[hidden]{display:none}
.trap{position:absolute;left:-9999px;width:1px;height:1px;opacity:0}
.idea-hint{margin:0;font-size:13px;color:var(--muted-fg)}
.idea-fields{display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:8px;width:100%}
.idea label{display:grid;gap:6px;font-size:13px;font-weight:600}
.idea input{box-sizing:border-box;width:100%;padding:12px 16px;border:1px solid var(--border);border-radius:3rem;background:var(--surface);color:var(--fg);font:inherit;font-size:16px}
.idea-msg{margin:0;font-size:14px;line-height:1.5;color:var(--muted-fg)}
.idea-msg:empty{display:none}
.promises{margin:0;padding:0;list-style:none;display:grid;gap:10px}
.promises{container-type:inline-size}
.promises li{display:grid;grid-template-columns:32px minmax(0,1fr) 140px;align-items:center;gap:14px;padding:16px;border:1px solid var(--border);border-radius:22px;background:var(--card)}
/* Visual mini tiap janji: gambaran isinya, bukan data sungguhan. */
.pv{box-sizing:border-box;height:96px;margin:0;padding:12px;border:1px solid var(--border);border-radius:16px;background:var(--surface);display:grid;place-items:center;align-content:center;gap:6px;overflow:hidden}
.pv-type,.pv-data{justify-content:center}
.pv-type{grid-auto-flow:column;gap:10px}
.pv-aa{font-size:40px;line-height:1;font-weight:600;letter-spacing:-.03em}
.pv-btn{padding:8px 14px;border-radius:99px;background:var(--fg);color:var(--bg);font-size:14px;font-weight:600}
.pv-trial strong{font-size:24px;line-height:1;font-weight:600}
.pv-bar{width:100%;height:8px;border-radius:99px;background:var(--border);overflow:hidden}
.pv-bar i{display:block;width:30%;height:100%;border-radius:inherit;background:var(--primary)}
.pv small,.pv-data s{font-size:11px;color:var(--muted-fg)}
.pv-data{grid-auto-flow:column;gap:10px;color:#10b981}
.pv-data span{display:grid;gap:4px}
.pv-data s{padding:2px 8px;border:1px dashed var(--border);border-radius:99px;text-decoration-color:#ec4899;text-decoration-thickness:2px}
.pv-chat{justify-items:stretch;gap:5px}
.pv-in,.pv-out i{display:block;height:14px;border-radius:10px 10px 10px 3px;background:var(--border)}
.pv-in{width:70%}
.pv-out{display:flex;align-items:center;justify-content:flex-end;gap:5px}
.pv-out i{width:62%;border-radius:10px 10px 3px 10px;background:var(--primary)}
.pv-out img{order:2;width:18px;height:18px;border-radius:50%;object-fit:cover}
.pv-chat small{text-align:right}
@container (max-width:480px){.promises li{grid-template-columns:32px minmax(0,1fr);align-items:start}.pv{grid-column:2;height:80px}}
.promises b{flex:none;display:grid;place-items:center;width:32px;height:32px;border-radius:50%;background:var(--primary);color:#0b0b0b;font-size:14px}
.promises h3{margin:4px 0 0;font-size:16px;font-weight:600}
.promises p{margin:4px 0 0;font-size:14px;line-height:1.5;color:var(--muted-fg)}
.faq details{border-bottom:1px solid var(--border)}
.faq summary{display:flex;justify-content:space-between;gap:16px;padding:16px 0;font-size:16px;font-weight:500;cursor:pointer;list-style:none}
.faq summary::-webkit-details-marker{display:none}
.faq summary::after{content:"+";flex:none;font-size:20px;line-height:1;color:var(--muted-fg);transition:transform .2s}
.faq details[open] summary::after{transform:rotate(45deg)}
.faq details p{margin:0 0 16px;font-size:15px;line-height:1.55;color:var(--muted-fg)}
.card-actions :is(a,button):focus-visible,.sheet-link:focus-visible,.sheet-chat:focus-visible,.faq summary:focus-visible{outline:3px solid var(--fg);outline-offset:4px;border-radius:6px}
.intro p{margin:0 0 .9em;font-size:clamp(20px,1.8vw,26px);line-height:1.45;color:color-mix(in oklch,var(--fg) 82%,var(--bg))}
main mark{background:linear-gradient(100deg,transparent 2%,#fde047 4% 96%,transparent 98%);color:#18181b;border-radius:.4em .25em;padding:0 .15em}
.journey{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:22px;margin:-.2em 0 1.4em;padding:0;list-style:none}
.journey li{position:relative;display:grid;align-content:start;gap:2px;padding:10px 14px;border:1px solid var(--border);border-radius:18px;background:var(--card);font-size:13px;line-height:1.35;color:var(--muted-fg)}
.journey li+li::before{content:"";position:absolute;right:100%;top:50%;width:22px;border-top:2px dashed var(--border)}
.journey b{font-size:15px;font-weight:600;color:var(--fg)}
.journey li:last-child{border-color:var(--primary);box-shadow:0 0 0 3px color-mix(in oklch,var(--primary) 25%,transparent)}
/* Satu orang, tiga peran: foto di tengah, peran mengelilingi lewat garis putus-putus. */
.one{display:grid;grid-template-columns:auto 1fr;align-items:center;gap:6px 20px;margin:.4em 0 1.4em;padding:18px 20px;border:1px solid var(--border);border-radius:24px;background:var(--card)}
.one img{grid-row:span 2;width:64px;height:64px;border-radius:50%;object-fit:cover;box-shadow:0 0 0 3px var(--card),0 0 0 5px var(--primary)}
.one ul{display:flex;flex-wrap:wrap;gap:8px;margin:0;padding:0;list-style:none}
.one li{padding:6px 12px;border:1.5px dashed var(--primary-ink);border-radius:99px;font-size:14px;font-weight:600;color:var(--fg)}
.one figcaption{font-size:13px;color:var(--muted-fg)}
.ring{position:relative;white-space:nowrap;margin:0 .22em}
.ring::after{content:"";position:absolute;inset:-.1em -.28em;border:max(2px,.08em) solid var(--ring);border-radius:50%/55%;transform:rotate(-2deg);pointer-events:none}
.ring-pink{--ring:#ec4899}
.ring-cyan{--ring:var(--primary)}
.scribble{position:relative;color:var(--fg);text-decoration:none}
.scribble::after{content:"";position:absolute;left:-2px;right:-4px;bottom:-.18em;height:.16em;border-radius:99px;background:#10b981;transform:rotate(-1deg);transition:transform .2s}
.scribble:hover::after{transform:rotate(-1deg) scaleX(1.04)}
/* Garis bawah di teks biasa bisa terpotong ke baris berikut, jadi digambar per baris lewat latar. */
span.scribble{background:linear-gradient(#10b981,#10b981) 0 100%/100% .14em no-repeat;padding-bottom:.12em;-webkit-box-decoration-break:clone;box-decoration-break:clone}
span.scribble::after{content:none}
.scribble:focus-visible,.foot-card :is(a,button):focus-visible,.sheet button:focus-visible{outline:3px solid var(--fg);outline-offset:4px;border-radius:8px}
/* HP: panel pindah ke bawah, penuh lebar. */
@media (max-width:800px){
.jump{top:20px;right:20px}
/* Di HP sheet menutup sebagian halaman, jadi halaman di belakangnya digelapkan; ketuk area gelap untuk menutup. */
.sheet::backdrop{background:rgb(0 0 0 / .45)}
.hero{display:flex;flex-direction:column}
.hero-copy{order:1;width:auto;min-height:0;justify-content:flex-start;padding:max(92px,9svh) 20px 28px}
.more{display:none}
.sheet{inset:auto 0 0;width:auto;max-height:88svh;border-left:0;border-top:1px solid var(--border);border-radius:24px 24px 0 0}
.sheet-in{min-height:0}
.sheet-stats strong{font-size:17px;white-space:nowrap}
.sheet-shots img{height:240px}
@keyframes sheet-in{from{transform:translateY(24px);opacity:0}}
.products{gap:20px;margin-bottom:22px}
.products img{height:36px}
.intro{order:3;width:auto;padding:36px 20px 8px}
.block{order:3;width:auto;padding:48px 20px 8px}
.site-foot{order:4;width:auto;padding:28px 20px}
.wall{order:2;position:relative;inset:auto;margin:0 10px;width:auto;height:34svh}
.plane{top:-30%;left:-8%;width:116%;height:220%;grid-template-columns:repeat(3,1fr);gap:12px;transform:rotateX(38deg) rotateZ(-10deg)}
.col:nth-child(4){display:none}
.track{gap:12px;padding-bottom:12px}
.track img{border-radius:16px}
}
@media (prefers-reduced-motion:reduce){.track{animation-duration:280s}.more svg{animation-duration:3.2s}html{scroll-behavior:auto}}
`

// Pertanyaan umum, dari desain beranda sebelumnya (docs/arsip/beranda-2026-12-16).
const FAQ: [string, string][] = [
  ['Bisa dicoba dulu sebelum bayar?', 'Bisa. BunyiBos gratis selamanya untuk 1 usaha, dan paket berbayarnya bisa dicoba 30 hari. YangBiasa bisa dicoba 30 hari tanpa bayar di muka.'],
  ['Bayarnya bagaimana?', 'BunyiBos bisa bulanan atau tahunan; yang tahunan bisa lewat transfer bank dan dihitung harga 10 bulan. YangBiasa dibayar setahun sekali lewat QRIS atau transfer, tanpa perpanjangan otomatis.'],
  ['Kalau saya telat bayar, data saya hilang?', 'Tidak. Di BunyiBos data tidak dihapus karena telat bayar. Di YangBiasa kasir tetap bisa memberi stamp; rekap dan laporan terkunci sampai diperpanjang.'],
  ['Saya kurang paham teknologi. Bisa pakai?', 'Aplikasinya sengaja dibuat dengan huruf besar dan sedikit tombol. Kalau bingung, chat saya langsung; yang membalas saya sendiri, bukan mesin.'],
  ['Ommi masih kerja kantoran?', 'Ya. Sehari-hari saya VP of Engineering di Migran Indonesia Asisten (MIA). BunyiBos dan YangBiasa saya buat dan rawat di luar jam kerja itu.'],
  ['Kalau Ommi berhenti atau sakit?', 'Kalau sebuah produk dihentikan, atau saya tidak bisa lagi merawatnya, Anda saya beri tahu minimal 90 hari sebelumnya. Sebelum layanan berhenti, data Anda bisa diunduh.'],
]

// Data terstruktur beranda: orangnya, dua aplikasinya beserta harga, dan FAQ. Semua sama dengan isi halaman.
const LANDING_LD = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'Person', '@id': `${SITE}/#ommi`, name: 'Ommi Putera', url: SITE, image: `${SITE}/img/ommi-putera.jpg`,
      jobTitle: 'VP of Engineering', worksFor: { '@type': 'Organization', name: 'Migran Indonesia Asisten' },
      birthPlace: { '@type': 'Place', name: 'Kota Bengkulu' }, knowsLanguage: 'id',
      description: 'Membuat dan merawat sendiri BunyiBos dan YangBiasa, aplikasi kecil untuk usaha di Indonesia.',
    },
    {
      '@type': 'SoftwareApplication', name: 'BunyiBos', url: 'https://bunyibos.id', applicationCategory: 'BusinessApplication', operatingSystem: 'Web',
      description: 'Omzet semua usaha di satu layar; setiap uang masuk berbunyi. Untuk toke sawit, rumah makan, apotek, laundry, dan kos.',
      author: { '@id': `${SITE}/#ommi` },
      offers: [
        { '@type': 'Offer', name: '1 usaha', price: 0, priceCurrency: 'IDR' },
        { '@type': 'Offer', name: '2–5 usaha', price: 149000, priceCurrency: 'IDR', description: 'per bulan' },
      ],
    },
    {
      '@type': 'SoftwareApplication', name: 'YangBiasa', url: 'https://yangbiasa.id', applicationCategory: 'BusinessApplication', operatingSystem: 'Web',
      description: 'Kartu stamp dan ingatan pelanggan untuk kedai kopi. Pelanggan tidak perlu install apa pun.',
      author: { '@id': `${SITE}/#ommi` },
      offers: { '@type': 'Offer', name: 'Per outlet', price: 99000, priceCurrency: 'IDR', description: 'per tahun, coba 30 hari tanpa bayar di muka' },
    },
    { '@type': 'FAQPage', mainEntity: FAQ.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) },
  ],
}

// Isi sheet. Semua fakta dari halaman Tentang lama, desain beranda lama (docs/arsip/beranda-2026-12-16), dan teks di layar aplikasinya.
// kind mengatur bentuk daftar: timeline, pillars, checks, atau numbered.
type Sheet = {
  id: string; label: string; title: string; lead: string; ask: string
  kind: 'timeline' | 'pillars' | 'checks' | 'numbered'; items: [string, string][]
  stats?: [string, string][]; quote?: string; note?: string
  logo?: string; href?: string; shots?: [string, string][]; price?: [string, string][]; priceNote?: string
}
const SHEETS: Sheet[] = [
  { id: 'tentang', label: 'Tentang saya', title: 'Dari mana saya ((mulai)).', kind: 'timeline', ask: 'Halo Ommi, saya baru baca cerita Anda.',
    lead: 'Anak Kota Bengkulu yang baru menulis kode pertamanya di umur 23, dan sekarang merawat dua aplikasi sendiri.',
    stats: [['1998', 'lahir di Kota Bengkulu'], ['2021', 'kode pertama saya'], ['2', 'aplikasi saya rawat sendiri']],
    quote: 'Aplikasi saya berbayar karena selama Anda membayar, saya punya ==alasan untuk terus merawatnya.==',
    items: [
      ['1998 · Kota Bengkulu', 'Lahir di kota kelahiran Ibu Fatmawati, Ibu Negara pertama Indonesia.'],
      ['2021 · "Hello, World"', 'Saat pandemi saya ikut program Web and Mobile Development di Purwadhika, dan __menulis kode pertama saya__ di sana.'],
      ['Dipay', 'Bekerja mulai sebagai Frontend Engineer, lalu menjadi Fullstack Engineer.'],
      ['Sekarang', 'VP of Engineering di Migran Indonesia Asisten (MIA). Di luar jam kerja, saya membuat dan merawat BunyiBos dan YangBiasa, dibantu AI.'],
    ] },
  { id: 'misi', label: 'Misi', title: 'Pemilik usaha bisa ==tenang.==', kind: 'pillars', ask: 'Halo Ommi, saya baru baca misi Anda.',
    lead: 'Bukan menjadi perusahaan besar. Cukup alat kecil yang menyelesaikan [[satu masalah nyata]] dengan baik, lalu dirawat selama Anda masih memakainya.',
    stats: [['1', 'orang yang membuat, memperbaiki, dan membalas'], ['0', 'tim sales dan iklan besar'], ['Rp0', 'BunyiBos untuk 1 usaha']],
    items: [
      ['Sederhana', 'Huruf besar, sedikit tombol, bahasa sehari-hari. Bisa dipakai tanpa belajar lama.'],
      ['Terjangkau', 'Saya bekerja sendiri dan dibantu AI, jadi tidak ada biaya kantor, tim sales, atau iklan besar yang harus Anda tanggung.'],
      ['Dirawat oleh pembuatnya', 'Yang membuat, yang memperbaiki, dan yang membalas pesan Anda adalah orang yang sama: __saya__.'],
    ] },
  { id: 'privasi', label: 'Privasi', title: 'Data Anda tetap ((milik Anda)).', kind: 'checks', ask: 'Halo Ommi, saya mau tanya soal privasi data.',
    lead: 'Janji yang sama di semua karya saya, dalam bahasa sehari-hari. Rincian sesuai UU PDP ada di halaman privasi tiap produk.',
    stats: [['0', 'pelacak dan iklan di situs ini'], ['14 hari', 'batas cadangan ikut terhapus'], ['27/2022', 'UU Pelindungan Data Pribadi']],
    items: [
      ['Situs ini tidak melacak Anda', 'Tanpa iklan dan tanpa pelacak pihak lain.'],
      ['Data tidak dijual', 'BunyiBos dan YangBiasa ==tidak menjual data Anda== dan tidak memakainya untuk iklan.'],
      ['Data milik Anda', 'Catatan uang milik usaha Anda. Data pelanggan kedai milik kedai itu; kedai lain tidak bisa melihatnya.'],
      ['Bisa dihapus sendiri', 'BunyiBos: Akun → Hapus akun, cadangan ikut terhapus paling lama 14 hari kemudian. YangBiasa: pelanggan menghapus datanya dari kartu, saat itu juga.'],
      ['Telat bayar tidak menghapus data', 'Di BunyiBos data tetap ada. Di YangBiasa kasir tetap bisa memberi stamp walau paket habis.'],
    ] },
  { id: 'etika', label: 'Etika', title: '((Aturan main)) kita.', kind: 'numbered', ask: 'Halo Ommi, saya baru baca kode etik Anda.',
    lead: 'Yang bisa Anda tagih dari saya, dan sedikit yang saya minta dari Anda.',
    stats: [['2–3 jam', 'balasan di luar jam kantor'], ['1 hari', 'untuk keluhan'], ['90 hari', 'pemberitahuan sebelum pamit']],
    items: [
      ['Dibalas orang, bukan mesin', 'Pelanggan berbayar bisa chat WhatsApp saya langsung; pesannya saya baca dan balas sendiri.'],
      ['Tidak menjanjikan yang belum ada', 'Fitur yang belum jadi saya tulis "sedang dibuat", bukan dijual duluan.'],
      ['Jujur soal angka', 'Tidak ada testimoni karangan, angka pembeli palsu, atau notifikasi "baru saja membeli" yang dibuat-buat.'],
      ['Mengaku kalau salah', 'Kalau ada yang rusak karena saya, saya beri tahu, saya perbaiki, dan saya jelaskan apa yang terjadi.'],
      ['Pamit dengan pantas', 'Kalau sebuah produk dihentikan, Anda saya beri tahu minimal ==90 hari== sebelumnya, dan data Anda bisa diunduh.'],
    ] },
]

const APP_SHEETS: Sheet[] = [
  { id: 'bunyibos', label: 'BunyiBos', title: 'BunyiBos', logo: 'bunyibos-logo', href: 'https://bunyibos.id', kind: 'numbered', ask: 'Halo Ommi, saya mau tanya soal BunyiBos.',
    lead: 'Omzet semua usaha Anda di satu layar, dan setiap uang masuk ((berbunyi)).',
    shots: [['bunyibos-beranda.webp', 'Beranda pemilik: omzet hari ini dibanding biasanya'], ['bunyibos-notif.webp', 'Notifikasi uang masuk dari tiap usaha'], ['bunyibos-catat.webp', 'Layar setor kasir per cara bayar'], ['bunyibos-unit.webp', 'Omzet per unit usaha']],
    stats: [['Rp0', 'untuk 1 usaha, selamanya'], ['30 hari', 'coba paket berbayar'], ['20', 'usaha dalam satu akun']],
    items: [
      ['Setiap uang masuk berbunyi', 'HP Anda berbunyi dan menampilkan jumlah serta asal usahanya, tanpa membuka aplikasi bank.'],
      ['Omzet hari ini, dibanding biasanya', 'Beranda menunjukkan omzet sampai jam ini, dibanding kisaran biasa di jam yang sama.'],
      ['Setor kasir yang sulit salah', 'Kasir menghitung per cara bayar: tunai, QRIS, dan transfer. Angkanya ditulis juga dalam kata, supaya __salah satu nol langsung ketahuan__.'],
      ['Cocok untuk', 'Toke sawit, rumah makan, apotek, laundry, dan kos.'],
      ['Data Anda', 'Catatan uang milik usaha Anda dan tidak dijual. Telat bayar tidak menghapus data.'],
    ],
    price: [['1 usaha', '==Gratis selamanya=='], ['2–5 usaha', 'Rp149 rb / bulan'], ['Bayar tahunan', 'Rp1,49 jt / tahun'], ['Lebih dari 5 usaha', '+Rp25 rb per usaha'], ['Chat WhatsApp saya', 'Khusus pelanggan berbayar']],
    priceNote: 'Paling mahal Rp399 rb / bulan sampai 20 usaha. Tahunan bisa lewat transfer bank dan dihitung harga 10 bulan.' },
  { id: 'yangbiasa', label: 'YangBiasa', title: 'YangBiasa', logo: 'yangbiasa-logo', href: 'https://yangbiasa.id', kind: 'numbered', ask: 'Halo Ommi, saya mau tanya soal YangBiasa.',
    lead: 'Kartu stamp dan ingatan pelanggan untuk kedai kopi. Pelanggan ((tidak perlu install)) apa pun.',
    shots: [['yangbiasa-kartu.webp', 'Kartu stamp di HP pelanggan'], ['yangbiasa-kasir.webp', 'Kasir cukup mengetik 4 digit nomor HP'], ['yangbiasa-pemilik.webp', 'Rekap pemilik: pelanggan yang kembali']],
    stats: [['4 digit', 'cukup disebut di kasir'], ['0', 'aplikasi untuk diinstal pelanggan'], ['Rp99 rb', 'per outlet per tahun']],
    items: [
      ['Cukup sebut 4 digit', 'Pelanggan menyebut [[4 digit terakhir]] nomor HP-nya, lalu kasir memberi stamp.'],
      ['Kartunya di WhatsApp', 'Link kartunya disimpan ke WhatsApp atau ke layar utama HP, tanpa install aplikasi.'],
      ['Ingat pelanggan lama', 'Setiap tutup kasir, Anda tahu 3 pelanggan lama yang perlu disapa: yang sudah 14 hari atau lebih tidak datang.'],
      ['Kalau paket habis', 'Kasir tetap bisa memberi stamp. Rekap dan laporan terkunci sampai diperpanjang.'],
      ['Data pelanggan', 'Milik kedai itu; kedai lain tidak bisa melihatnya. Pelanggan bisa menghapus datanya sendiri dari kartu. Promo hanya untuk yang setuju, paling banyak 1 per bulan.'],
    ],
    price: [['Per outlet', 'Rp99.000 / tahun'], ['Masa coba', '==30 hari, tanpa bayar di muka=='], ['Cara bayar', 'QRIS atau transfer'], ['Pakai BunyiBos juga', 'Rp79.000 / outlet'], ['Chat WhatsApp saya', 'Khusus pelanggan berbayar']],
    priceNote: 'Harga Rp79.000 berlaku untuk tahun pertama. Tidak diperpanjang otomatis.' },
]
// Kartu produk dan pil Peta situs disorot selama sheet-nya terbuka; murni CSS lewat :has().
// Coretan tangan di teks sheet: ==sorot==, ((lingkar pink)), [[lingkar cyan]], __garis bawah__.
const INK = /==(.+?)==|\(\((.+?)\)\)|\[\[(.+?)\]\]|__(.+?)__/g
function ink(text: string) {
  let out: (string | ReturnType<typeof Mark>)[] = []
  let last = 0
  for (let m of text.matchAll(INK)) {
    out.push(text.slice(last, m.index))
    out.push(Mark(m))
    last = m.index + m[0].length
  }
  out.push(text.slice(last))
  return out
}
function Mark(m: RegExpMatchArray) {
  if (m[1]) return <mark>{m[1]}</mark>
  if (m[2]) return <span class="ring ring-pink">{m[2]}</span>
  if (m[3]) return <span class="ring ring-cyan">{m[3]}</span>
  return <span class="scribble">{m[4]}</span>
}

// Visual mini per sheet, tampil di bawah angka ringkasan. Isinya dari teks sheet itu sendiri, bukan data baru.
const SHEET_VISUAL: Record<string, () => ReturnType<typeof Mark>> = {
  tentang: () => (
    <figure class="one" aria-label="Satu orang untuk tiga peran">
      <img src="/img/ommi-putera-192.webp" width="192" height="192" alt="" />
      <ul><li>Membuat</li><li>Memperbaiki</li><li>Membalas pesan</li></ul>
      <figcaption>Dari Kota Bengkulu, dikerjakan sendiri.</figcaption>
    </figure>
  ),
  misi: () => (
    <figure class="sv-vs" aria-label="Biaya yang tidak ikut Anda bayar">
      <div><small>Biasanya ikut Anda bayar</small><span><s>Kantor</s><s>Tim sales</s><s>Iklan besar</s></span></div>
      <b aria-hidden="true">→</b>
      <div><small>Di sini</small><span><em>1 pembuat</em><em>dibantu AI</em></span></div>
    </figure>
  ),
  privasi: () => (
    <figure class="sv-del" aria-label="Hapus akun BunyiBos">
      <span class="sv-del-bar"><i></i></span>
      <span class="sv-del-ends"><span><b>Hari ini</b>Akun → Hapus akun</span><span><b>Paling lama 14 hari</b>cadangan ikut terhapus</span></span>
      <figcaption>Contoh di BunyiBos. Di YangBiasa, pelanggan menghapus datanya dari kartu, saat itu juga.</figcaption>
    </figure>
  ),
  etika: () => (
    <figure class="split" aria-label="Yang bisa Anda tagih dan yang saya minta">
      <div><span class="split-head"><img src="/img/ommi-putera-192.webp" width="192" height="192" alt="" />Bisa Anda tagih</span><ul><li>Dibalas orang</li><li>Jujur soal angka</li><li>Mengaku kalau salah</li><li>Pamit 90 hari</li></ul></div>
      <div><span class="split-head">Saya minta dari Anda</span><ul><li>Saling sopan</li><li>Pakai dengan jujur</li><li>Kabari celah keamanan</li></ul></div>
    </figure>
  ),
  bunyibos: () => (
    <figure class="sv-ladder" aria-label="Harga BunyiBos per jumlah usaha">
      <span style="--h:18%"><i></i><b>Rp0</b><small>1 usaha</small></span>
      <span style="--h:55%"><i></i><b>Rp149 rb</b><small>2–5 usaha / bulan</small></span>
      <span style="--h:100%"><i></i><b>Rp399 rb</b><small>sampai 20 usaha / bulan</small></span>
    </figure>
  ),
  yangbiasa: () => (
    <figure class="sv-digits" aria-label="Cara memberi stamp di YangBiasa">
      <span class="sv-keys"><i>•</i><i>•</i><i>•</i><i>•</i></span>
      <span class="sv-arrow" aria-hidden="true">→</span>
      <span class="sv-stamps">{[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => <i class={n <= 8 ? 'on' : ''}></i>)}</span>
      <figcaption>Pelanggan sebut 4 digit terakhir nomor HP, kasir memberi stamp.</figcaption>
    </figure>
  ),
}

const OPEN_CSS = [...SHEETS, ...APP_SHEETS].map(d => `body:has(#d-${d.id}[open]) :is(.app-card:has([data-open="d-${d.id}"]),.foot-card [data-open="d-${d.id}"])`).join(',') +
  '{border-color:var(--primary);box-shadow:0 0 0 3px color-mix(in oklch,var(--primary) 35%,transparent)}'

// Ukuran asli gambar, supaya browser menyisakan tempat sebelum gambar dimuat (tanpa geseran tata letak).
const SIZE: Record<string, [number, number]> = {'dinding/bunyibos-beranda.webp': [320, 693], 'dinding/bunyibos-catat.webp': [320, 693], 'dinding/bunyibos-unit.webp': [320, 693], 'dinding/bunyibos-notif.webp': [320, 399], 'dinding/yangbiasa-kartu.webp': [320, 693], 'dinding/yangbiasa-kasir.webp': [320, 693], 'dinding/yangbiasa-pemilik.webp': [320, 693], 'bunyibos-beranda.webp': [780, 1688], 'bunyibos-catat.webp': [780, 1688], 'bunyibos-unit.webp': [780, 1688], 'bunyibos-notif.webp': [790, 984], 'yangbiasa-kartu.webp': [390, 844], 'yangbiasa-kasir.webp': [390, 844], 'yangbiasa-pemilik.webp': [390, 844], 'ommi-putera-192.webp': [192, 192], 'logo/bunyibos-logo.webp': [350, 96], 'logo/bunyibos-logo-gelap.webp': [350, 96], 'logo/yangbiasa-logo.webp': [376, 96], 'logo/yangbiasa-logo-gelap.webp': [376, 96], 'logo/saweria.png': [32, 32]}
const dims = (f: string) => ({ width: SIZE[f]?.[0], height: SIZE[f]?.[1] })
// Kuota pelanggan berbayar: bilah dari 0 sampai batas, dengan alasannya.
function Seats(seat: Seat, unit: string) {
  let s = seats(seat)
  return (
    <div class="quota">
      <div class="quota-top"><span>Kuota pelanggan berbayar</span><b>{s.taken} / {s.max} {unit}</b></div>
      <div class="quota-bar" role="progressbar" aria-label={`Kuota terisi ${s.taken} dari ${s.max} ${unit}`} aria-valuemin={0} aria-valuemax={s.max} aria-valuenow={s.taken}><i style={`width:${Math.max(s.pct, 2)}%`} /></div>
      <p>{s.left > 0 ? `Sisa ${s.left} ${unit}. ` : 'Sudah penuh, tanya antrean lewat chat. '}Saya batasi supaya setiap pelanggan berbayar tetap saya balas sendiri lewat WhatsApp, bukan oleh tim atau bot.</p>
    </div>
  )
}

function Wall() {
  return () => (
    <div class="wall" aria-hidden="true">
      <div class="plane">
        {[0, 1, 2, 3].map((c) => {
          // Tiap kolom mulai dari gambar berbeda; daftar diulang dua kali supaya translate -50% menyambung tanpa jeda.
          let shots = [...SHOTS.slice(c * 2), ...SHOTS.slice(0, c * 2)]
          return <div key={c} class="col"><div class="track">{[...shots, ...shots].map((f, i) => <img key={i} src={`/img/dinding/${f}`} {...dims(`dinding/${f}`)} alt="" decoding="async" />)}</div></div>
        })}
      </div>
    </div>
  )
}

export function LandingPage(handle: Handle<{ quota?: Quota | null }>) {
  return () => {
  let q = handle.props.quota
  return (
    <Document title="Ommi Putera · pembuat BunyiBos dan YangBiasa" description="Aplikasi kecil untuk usaha Anda, dibuat dan dirawat sendiri oleh Ommi Putera. BunyiBos untuk omzet banyak usaha, YangBiasa untuk kartu stamp kedai kopi." font="general-sans" jsonLd={LANDING_LD}>
      <style innerHTML={unsafeHTML(HERO_CSS + OPEN_CSS)} />
      <main class="hero">
        <a class="skip" href="#perkenalan">Lewati ke isi</a>
        <Wall />
        <details class="jump" id="jump">
          <summary aria-label="Menu bagian halaman"><svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path class="i-open" d="M4 7h16M4 12h16M4 17h16" /><path class="i-close" d="M6 6l12 12M18 6L6 18" /></svg></summary>
          <nav aria-label="Bagian halaman">
            <a href="#chat">Kirim pesan</a>
            <a href="#perkenalan">Perkenalan</a>
            <a href="#karya">Dua aplikasi</a>
            <a href="#janji">Janji saya</a>
            <a href="#tanya">Tanya jawab</a>
            <a href="#cerita">Ceritakan masalah</a>
            <a href="#kontak">Kontak</a>
          </nav>
        </details>
        <fieldset class="mode">
          <legend>Tampilan</legend>
          <label><input type="radio" name="mode" id="mode-light" value="light" checked />Terang</label>
          <label><input type="radio" name="mode" id="mode-dark" value="dark" />Gelap</label>
          <label><input type="radio" name="mode" id="mode-system" value="system" /><span data-out="device">Ikuti perangkat</span></label>
        </fieldset>
        <HeroBehavior />
        <section class="hero-copy">
          <h1 class="sr-only">Aplikasi usaha yang pembuatnya bisa Anda chat</h1>
          <nav class="products" aria-label="Aplikasi saya">
            <a href="https://bunyibos.id/?dari=ommiputera" aria-label="BunyiBos"><img class="on-light" src="/img/logo/bunyibos-logo.webp" width="350" height="96" alt="" /><img class="on-dark" src="/img/logo/bunyibos-logo-gelap.webp" width="350" height="96" alt="" /></a>
            <a href="https://yangbiasa.id/?dari=ommiputera" aria-label="YangBiasa"><img class="on-light" src="/img/logo/yangbiasa-logo.webp" width="376" height="96" alt="" /><img class="on-dark" src="/img/logo/yangbiasa-logo-gelap.webp" width="376" height="96" alt="" /></a>
          </nav>
          <div class="chatbox" id="chat">
            <div class="chatbox-head">
              <img src="/img/ommi-putera-192.webp" width="192" height="192" alt="" />
              <div><b>Ommi Putera</b><span>Ikut membuat Indonesia sedikit lebih baik lewat aplikasi yang dikerjakan dengan sungguh-sungguh.</span></div>
            </div>
            <p class="msg">Halo! Saya yang membuat dan merawat aplikasinya. Ada kendala atau ide? Tulis di sini, saya balas lewat WhatsApp.</p>
            <p class="msg-meta">Dibalas saya sendiri, bukan bot · di luar jam kantor biasanya 2–3 jam</p>
            <div class="chat-log" id="chat-log" aria-live="polite"></div>
            {/* Kiriman masuk ke kotak pesan di core; Ommi membalas lewat WhatsApp ke nomor yang diisi. */}
            <form class="chat-form" id="chat-form" noValidate>
              <label class="sr-only" for="chat-isi">Pesan untuk Ommi</label>
              <div class="compose">
                <textarea id="chat-isi" aria-describedby="chat-status" rows={1} maxLength={1000} placeholder="Tulis pesan ke Ommi…"></textarea>
                <button type="submit" class="send" aria-label="Kirim pesan"><svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M3 11.6 21 3l-8.6 18-2.1-7.3z" fill="currentColor" /></svg></button>
              </div>
              <div class="chat-more" id="chat-more" hidden>
                <input class="trap" name="website" id="chat-web" type="text" tabIndex={-1} autoComplete="off" aria-hidden="true" />
                <div class="idea-fields">
                  <label>Nama <span>(boleh kosong)</span><input id="chat-nama" type="text" autoComplete="name" maxLength={60} placeholder="Bu Rina" /></label>
                  <label>Nomor WhatsApp<input id="chat-nomor" aria-describedby="chat-status" type="tel" inputMode="tel" autoComplete="tel" required placeholder="0812 3456 7890" /></label>
                </div>
                <p class="chat-note">Pesan masuk ke kotak pesan saya, lalu saya balas lewat WhatsApp ke nomor ini.</p>
              </div>
              <p class="chat-status" id="chat-status" role="status"></p>
            </form>
          </div>
          <button type="button" class="hero-more" data-open="d-tentang" aria-haspopup="dialog">Tentang saya →</button>
          <a class="more" href="#perkenalan">Gulir ke bawah<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M12 4v15m0 0-6-6m6 6 6-6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" /></svg></a>
        </section>
        <section class="intro" id="perkenalan" aria-label="Perkenalan">
          <p>Sejak <mark>2021</mark> saya membuat aplikasi: mulai dari kelas Purwadhika, lalu di Dipay sebagai Frontend hingga Fullstack Engineer.</p>
          <ol class="journey" aria-label="Perjalanan saya">
            <li><b>2021</b><span>Purwadhika</span></li>
            <li><b>Dipay</b><span>Frontend → Fullstack</span></li>
            <li><b>Sekarang</b><span>VP Engineering di MIA</span></li>
          </ol>
          <p>Sekarang saya VP of Engineering di Migran Indonesia Asisten. Di luar itu, saya membuat dan merawat <span class="ring ring-pink">dua aplikasi</span> sendiri, BunyiBos dan YangBiasa, dibantu AI untuk menulis dan menguji kode.</p>
          <p>Yang membuat, yang memperbaiki, dan yang <span class="ring ring-cyan">membalas pesan</span> Anda adalah orang yang sama: saya. Di belakang aplikasi saya tidak ada merek besar, jadi yang Anda percaya adalah nama saya.</p>
          <figure class="one" aria-label="Satu orang untuk tiga peran">
            <img src="/img/ommi-putera-192.webp" width="192" height="192" alt="Ommi Putera" />
            <ul><li>Membuat</li><li>Memperbaiki</li><li>Membalas pesan</li></ul>
            <figcaption>Satu orang, satu nomor WhatsApp.</figcaption>
          </figure>
          <p><a class="scribble" href="#chat" data-chat="">Mari ngobrol.</a></p>
        </section>
        <section class="block" id="karya" aria-labelledby="karya-t">
          <h2 id="karya-t">Dua aplikasi, <mark>satu pembuat.</mark></h2>
          <p>Layar di bawah ini <span class="ring ring-cyan">layar aslinya</span>, bukan gambar contoh. Keduanya bisa dicoba dulu, dan saya batasi jumlah pelanggan berbayar supaya tetap bisa membalas sendiri setiap pesan.</p>
          <article class="app-card">
            <img class="on-light" src="/img/logo/bunyibos-logo.webp" width="350" height="96" alt="BunyiBos" /><img class="on-dark" src="/img/logo/bunyibos-logo-gelap.webp" width="350" height="96" alt="BunyiBos" />
            <p>Omzet semua usaha Anda di satu layar. Setiap uang masuk berbunyi.</p>
            <ul aria-label="Cocok untuk"><li>Toke sawit</li><li>Rumah makan</li><li>Apotek</li><li>Laundry</li><li>Kos</li></ul>
            <dl>
              <div><dt>1 usaha</dt><dd><mark>Gratis selamanya</mark></dd></div>
              <div><dt>2–5 usaha</dt><dd>Rp149 rb / bulan</dd></div>
              <div><dt>Bayar tahunan</dt><dd>Rp1,49 jt / tahun</dd></div>
              <div><dt>Lebih dari 5 usaha</dt><dd>+Rp25 rb per usaha</dd></div>
              <div><dt>Chat WhatsApp saya</dt><dd>Khusus pelanggan berbayar</dd></div>
            </dl>
            {q && Seats(q.bunyibos, 'akun')}
            <div class="card-actions"><button type="button" data-open="d-bunyibos" aria-haspopup="dialog">Baca selengkapnya</button><a href="https://bunyibos.id/?dari=ommiputera">Buka bunyibos.id →</a></div>
            <div class="peek"><span class="phone"><img src="/img/bunyibos-beranda.webp" width="780" height="1688" alt="Layar beranda pemilik BunyiBos" loading="lazy" /></span><span class="phone"><img src="/img/bunyibos-catat.webp" width="780" height="1688" alt="Layar setor kasir BunyiBos" loading="lazy" /></span></div>
          </article>
          <article class="app-card">
            <img class="on-light" src="/img/logo/yangbiasa-logo.webp" width="376" height="96" alt="YangBiasa" /><img class="on-dark" src="/img/logo/yangbiasa-logo-gelap.webp" width="376" height="96" alt="YangBiasa" />
            <p>Kartu stamp dan ingatan pelanggan untuk kedai kopi. Pelanggan tidak perlu install apa pun.</p>
            <ul aria-label="Cocok untuk"><li>Kedai kopi</li></ul>
            <dl>
              <div><dt>Per outlet</dt><dd>Rp99.000 / tahun</dd></div>
              <div><dt>Masa coba</dt><dd>30 hari, tanpa bayar di muka</dd></div>
              <div><dt>Cara bayar</dt><dd>QRIS atau transfer</dd></div>
              <div><dt>Perpanjangan</dt><dd>Tidak otomatis</dd></div>
              <div><dt>Chat WhatsApp saya</dt><dd>Khusus pelanggan berbayar</dd></div>
            </dl>
            {q && Seats(q.yangbiasa, 'outlet')}
            <div class="card-actions"><button type="button" data-open="d-yangbiasa" aria-haspopup="dialog">Baca selengkapnya</button><a href="https://yangbiasa.id/?dari=ommiputera">Buka yangbiasa.id →</a></div>
            <div class="peek"><span class="phone"><img src="/img/yangbiasa-kartu.webp" width="390" height="844" alt="Kartu stamp YangBiasa di HP pelanggan" loading="lazy" /></span><span class="phone"><img src="/img/yangbiasa-kasir.webp" width="390" height="844" alt="Layar kasir YangBiasa" loading="lazy" /></span></div>
          </article>
          <figure class="combo">
            <span class="combo-logos"><img class="on-light" src="/img/logo/bunyibos-logo.webp" width="350" height="96" alt="BunyiBos" /><img class="on-dark" src="/img/logo/bunyibos-logo-gelap.webp" width="350" height="96" alt="BunyiBos" /><b aria-hidden="true">+</b><img class="on-light" src="/img/logo/yangbiasa-logo.webp" width="376" height="96" alt="YangBiasa" /><img class="on-dark" src="/img/logo/yangbiasa-logo-gelap.webp" width="376" height="96" alt="YangBiasa" /></span>
            <span class="combo-price"><s>Rp99.000</s><strong>Rp79.000</strong><small>per outlet, tahun pertama YangBiasa</small></span>
            <figcaption>Pakai keduanya? Harga ini berlaku dengan kode dari BunyiBos.</figcaption>
          </figure>
        </section>
        <section class="block" id="janji" aria-labelledby="janji-t">
          <h2 id="janji-t">Yang sama di <span class="ring ring-pink">setiap</span> karya.</h2>
          <p>Harganya murah karena saya <span class="scribble">bekerja sendiri</span>, dibantu AI. Tidak ada kantor, tim sales, atau iklan besar yang ikut Anda bayar.</p>
          <ol class="promises">
            <li><b>1</b><div><h3>Huruf besar, sedikit tombol</h3><p>Bisa dipakai tanpa kacamata baca dan tanpa belajar lama.</p></div>
              <figure class="pv pv-type" aria-hidden="true"><span class="pv-aa">Aa</span><span class="pv-btn">Setor</span></figure></li>
            <li><b>2</b><div><h3>Bisa dicoba dulu</h3><p>Gratis 30 hari, tanpa bayar di muka. Kalau tidak cocok, cukup berhenti.</p></div>
              <figure class="pv pv-trial" aria-hidden="true"><strong>Rp0</strong><span class="pv-bar"><i></i></span><small>30 hari coba</small></figure></li>
            <li><b>3</b><div><h3>Data Anda tidak dijual</h3><p>Tanpa iklan di aplikasi, tanpa pelacak pihak lain, dan bisa Anda hapus sendiri.</p></div>
              <figure class="pv pv-data" aria-hidden="true"><svg viewBox="0 0 24 24" width="30" height="30"><path d="M12 3 4.5 6v5.5c0 4.6 3.2 8.3 7.5 9.5 4.3-1.2 7.5-4.9 7.5-9.5V6z" fill="currentColor" opacity=".18" /><path d="M12 3 4.5 6v5.5c0 4.6 3.2 8.3 7.5 9.5 4.3-1.2 7.5-4.9 7.5-9.5V6zM8.5 12l2.5 2.5 4.5-5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" /></svg><span><s>iklan</s><s>pelacak</s></span></figure></li>
            <li><b>4</b><div><h3>Dibalas orang, bukan mesin</h3><p>Pelanggan berbayar bisa chat WhatsApp saya langsung. Di luar jam kantor biasanya saya balas dalam 2–3 jam; keluhan secepatnya dalam 1 hari.</p></div>
              <figure class="pv pv-chat" aria-hidden="true"><span class="pv-in"></span><span class="pv-out"><img src="/img/ommi-putera-192.webp" width="192" height="192" alt="" /><i></i></span><small>Ommi · 2–3 jam</small></figure></li>
          </ol>
          <figure class="split" aria-label="Pembagian kerja saya dan AI">
            <div><span class="split-head"><i class="split-ai" aria-hidden="true">AI</i>Dibantu AI</span><ul><li>Menulis kode</li><li>Menguji kode</li></ul></div>
            <div><span class="split-head"><img src="/img/ommi-putera-192.webp" width="192" height="192" alt="" />Tetap saya sendiri</span><ul><li>Keputusan desain</li><li>Keamanan data Anda</li><li>Membalas pesan Anda</li></ul></div>
          </figure>
        </section>
        <section class="block faq" id="tanya" aria-labelledby="faq-t">
          <h2 id="faq-t">Yang sering ditanyakan.</h2>
          <p>Belum terjawab? <a class="scribble" href="#chat" data-chat="">Tanya saya langsung.</a></p>
          {FAQ.map(([q, a]) => <details><summary>{q}</summary><p>{a}</p></details>)}
        </section>
        <section class="block" id="cerita" aria-labelledby="cerita-t">
          <h2 id="cerita-t">Ada <span class="ring ring-pink">masalah lain</span> di usaha Anda?</h2>
          <p>Ceritakan dengan bahasa sehari-hari. Asisten AI saya menjawab dulu: kalau ada aplikasi saya yang cocok, langsung ditunjukkan. Kalau belum ada, kirim sebagai ide dan <span class="scribble">saya baca sendiri</span>.</p>
          <ol class="journey" aria-label="Alurnya">
            <li><b>Anda bercerita</b><span>bahasa sehari-hari</span></li>
            <li><b>AI mencocokkan</b><span>dengan BunyiBos dan YangBiasa</span></li>
            <li><b>Jawaban</b><span>aplikasi yang cocok, atau ide ke saya</span></li>
          </ol>
          <div class="story">
            <label class="sr-only" for="cerita-isi">Masalah usaha Anda</label>
            <textarea id="cerita-isi" rows={4} maxLength={1000} placeholder="Contoh: saya punya tiga laundry dan susah tahu omzet harian masing-masing."></textarea>
            <div class="story-actions">
              <button type="button" id="cerita-tanya" class="story-btn">Tanyakan<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M3 11.6 21 3l-8.6 18-2.1-7.3z" fill="currentColor" /></svg></button>
              <a id="cerita-wa" class="story-wa" href="#chat" data-chat="">atau kirim langsung ke saya</a>
            </div>
          </div>
          <p class="note">Cerita Anda dibaca AI untuk dicocokkan, dan baru disimpan kalau Anda memilih mengirimnya sebagai ide.</p>
          <dialog class="sheet" id="d-cerita" aria-labelledby="d-cerita-t">
            <div class="sheet-in">
              <header>
                <div>
                  <h2 id="d-cerita-t">Jawaban untuk <span class="ring ring-cyan">cerita Anda</span></h2>
                </div>
                <form method="dialog"><button aria-label="Tutup">×</button></form>
              </header>
              <p class="asked" id="cerita-kutip"></p>
              <ol class="steps" id="cerita-proses" aria-label="Proses asisten" aria-live="polite">
                <li><b>Membaca cerita Anda</b><small></small></li>
                <li><b>Mencocokkan dengan BunyiBos dan YangBiasa</b><small></small></li>
                <li><b>Menyusun jawaban</b><small></small></li>
                <li hidden><b>Mengirim ide ke Ommi</b><small></small></li>
              </ol>
                  <div class="reply" id="cerita-balas" hidden aria-live="polite">
                    <p class="reply-head"><span class="reply-badge" aria-hidden="true">AI</span>Asisten Ommi<small id="cerita-sumber"></small></p>
                    <p class="reply-text" id="cerita-teks"></p>
                    <ul class="reply-list" id="cerita-cocok"></ul>
                    <button type="button" class="idea-open" id="cerita-ide-buka" hidden>Bukan ini yang saya cari, kirim sebagai ide</button>
                    <form class="idea" id="cerita-ide" hidden>
                      <p class="idea-hint">Isi kalau mau saya kabari. Boleh dikosongkan.</p>
                      {/* Perangkap bot: tersembunyi dari orang dan pembaca layar, hanya bot yang mengisinya. */}
                      <input class="trap" name="website" id="cerita-web" type="text" tabIndex={-1} autoComplete="off" aria-hidden="true" />
                      <div class="idea-fields">
                        <label>Nama<input id="cerita-nama" type="text" autoComplete="name" maxLength={60} placeholder="Bu Rina" /></label>
                        <label>Nomor WhatsApp<input id="cerita-nomor" type="tel" inputMode="tel" autoComplete="tel" placeholder="0812 3456 7890" /></label>
                      </div>
                      <button type="submit" class="story-btn">Kirim sebagai ide</button>
                      <p class="idea-msg" id="cerita-pesan" role="status"></p>
                    </form>
                  </div>
            </div>
          </dialog>
        </section>
        <footer class="site-foot" id="kontak">
          <div class="foot-card">
            <div class="chatbox-head foot-head"><img src="/img/ommi-putera-192.webp" width="192" height="192" alt="" /><div><b>Ommi Putera</b><span>Ikut membuat Indonesia sedikit lebih baik lewat aplikasi yang dikerjakan dengan sungguh-sungguh.</span></div></div>
            <div class="foot-links">
            <h2 id="f-kontak">Kontak</h2>
            <ul aria-labelledby="f-kontak">
              <li><a href="#chat" data-chat=""><svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3h11A2.5 2.5 0 0 1 20 5.5v8a2.5 2.5 0 0 1-2.5 2.5H10l-4.5 4v-4A1.5 1.5 0 0 1 4 14.5z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" /></svg>Kirim pesan</a></li>
              <li><a href="https://saweria.co/ommiputera"><img src="/img/logo/saweria.png" width="32" height="32" alt="" />Dukung di Saweria</a></li>
            </ul>
            <h2 id="f-peta">Peta situs</h2>
            <ul aria-labelledby="f-peta">
              {SHEETS.map(d => <li><button type="button" data-open={`d-${d.id}`} aria-haspopup="dialog">{d.label}</button></li>)}
            </ul>
            <h2 id="f-aplikasi">Aplikasi</h2>
            <ul aria-labelledby="f-aplikasi">
              <li><a class="foot-logo" href="https://bunyibos.id/?dari=ommiputera" aria-label="BunyiBos"><img class="on-light" src="/img/logo/bunyibos-logo.webp" width="350" height="96" alt="" /><img class="on-dark" src="/img/logo/bunyibos-logo-gelap.webp" width="350" height="96" alt="" /></a></li>
              <li><a class="foot-logo" href="https://yangbiasa.id/?dari=ommiputera" aria-label="YangBiasa"><img class="on-light" src="/img/logo/yangbiasa-logo.webp" width="376" height="96" alt="" /><img class="on-dark" src="/img/logo/yangbiasa-logo-gelap.webp" width="376" height="96" alt="" /></a></li>
            </ul>
            </div>
          </div>
          {[...SHEETS, ...APP_SHEETS].map(d => (
            <dialog class="sheet" id={`d-${d.id}`} aria-labelledby={`d-${d.id}-t`}>
              <div class="sheet-in">
                <header>
                  <div>
                    <h2 id={`d-${d.id}-t`}>{d.logo
                      ? <><img class="on-light" src={`/img/logo/${d.logo}.webp`} {...dims(`logo/${d.logo}.webp`)} alt={d.title} /><img class="on-dark" src={`/img/logo/${d.logo}-gelap.webp`} {...dims(`logo/${d.logo}-gelap.webp`)} alt={d.title} /></>
                      : ink(d.title)}</h2>
                    <p class="sheet-lead">{ink(d.lead)}</p>
                  </div>
                  <form method="dialog"><button aria-label="Tutup">×</button></form>
                </header>
                {d.shots && <div class="sheet-shots">{d.shots.map(([f, alt]) => <figure><span class="phone"><img src={`/img/${f}`} {...dims(f)} alt={alt} loading="lazy" /></span><figcaption>{alt}</figcaption></figure>)}</div>}
                {d.stats && <ul class="sheet-stats">{d.stats.map(([n, l]) => <li><strong>{n}</strong><span>{l}</span></li>)}</ul>}
                {SHEET_VISUAL[d.id]?.()}
                {d.quote && <blockquote class="sheet-quote">{ink(d.quote)}</blockquote>}
                <ol class={`sheet-list ${d.kind}`}>{d.items.map(([h, t]) => <li><h3>{h}</h3><p>{ink(t)}</p></li>)}</ol>
                {d.note && <p class="sheet-note">{ink(d.note)}</p>}
                {d.price && <section class="sheet-price" aria-label={`Harga ${d.title}`}>
                  <dl>{d.price.map(([a, b]) => <div><dt>{a}</dt><dd>{ink(b)}</dd></div>)}</dl>
                  {q && (d.id === 'bunyibos' || d.id === 'yangbiasa') && Seats(q[d.id], d.id === 'bunyibos' ? 'akun' : 'outlet')}
                  {d.priceNote && <p>{d.priceNote}</p>}
                </section>}
                <div class="sheet-cta">
                  {d.href && <a class="sheet-link" href={`${d.href}/?dari=ommiputera`}>Buka {d.href.replace('https://', '')} →</a>}
                  <a class="sheet-chat" href="#chat" data-chat={d.ask}>{d.href ? `Tanya soal ${d.label}` : 'Tanya saya langsung'}</a>
                </div>
              </div>
            </dialog>
          ))}
          <small>All rights reserved © Ommi Putera 2026</small>
        </footer>
      </main>
    </Document>
  )
  }
}

