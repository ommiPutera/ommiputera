import { unsafeHTML, type Handle } from 'remix/component'

import { Document, SITE } from '../document.tsx'
import { HeroBehavior } from './public/mode.tsx'
import { COPY, type Copy, type Lang } from './copy.ts'
import { staticUrl } from '../../static-url.ts'

// Board "Tentang saya · desktop/HP": both copies ship, CSS shows one by width.

// Beranda ala halaman login: kolom kiri (65%) di-scroll berisi jendela chat lalu perkenalan; panel gelap kanan (35%) diam berisi bidang miring screenshot.
// Mode terang default; aksen cyan dan radius bulat dari tema 21st.dev "webly-liquid-neon", font General Sans di-host sendiri.
const SHOTS = ['bunyibos-beranda.webp', 'yangbiasa-kartu.webp', 'bunyibos-unit.webp', 'yangbiasa-pemilik.webp', 'bunyibos-catat.webp', 'yangbiasa-kasir.webp', 'bunyibos-notif.webp']
const HERO_CSS = `
img{width:auto;height:auto}
:root{--bg:#fff;--fg:oklch(.18 0 0);--muted-fg:oklch(.48 0 0);--border:oklch(.87 0 0);--card:oklch(.96 0 0);--surface:#fff;--me:oklch(.9 .1 150);--me-fg:oklch(.22 .05 150);--primary:oklch(.855 .146 206.481);--primary-ink:oklch(.52 .12 215);--panel:oklch(.116 0 0);--scheme:light;--on-light:block;--on-dark:none}
/* Mode gelap: dipilih langsung, atau "Sistem" saat perangkatnya gelap. Token dari tema webly-liquid-neon. */
body:has(#mode-dark:checked){--bg:oklch(.116 0 0);--fg:oklch(.985 0 0);--muted-fg:oklch(.724 0 0);--border:oklch(.31 0 0);--card:oklch(.19 0 0);--surface:oklch(.245 0 0);--me:oklch(.45 .1 150);--me-fg:#fff;--primary-ink:oklch(.855 .146 206.481);--panel:oklch(.17 0 0);--scheme:dark;--on-light:none;--on-dark:block}
/* Browser lama tanpa oklch (sebelum sekitar 2023): nilai hex yang sama, supaya warna tidak hilang. */
@supports not (color:oklch(0 0 0)){:root{--fg:#121212;--muted-fg:#5d5d5d;--border:#d6d6d6;--card:#f2f2f2;--me:#c9efcf;--me-fg:#123d1b;--primary:#06eaff;--primary-ink:#007994;--panel:#050505}body:has(#mode-dark:checked){--bg:#050505;--fg:#fafafa;--muted-fg:#a6a6a6;--border:#3a3a3a;--card:#202020;--surface:#2c2c2c;--me:#2f6b3d;--me-fg:#fff;--primary-ink:#06eaff;--panel:#0f0f0f}}
@media (prefers-color-scheme:dark){body:has(#mode-system:checked){--bg:oklch(.116 0 0);--fg:oklch(.985 0 0);--muted-fg:oklch(.724 0 0);--border:oklch(.31 0 0);--card:oklch(.19 0 0);--surface:oklch(.245 0 0);--me:oklch(.45 .1 150);--me-fg:#fff;--primary-ink:oklch(.855 .146 206.481);--panel:oklch(.17 0 0);--scheme:dark;--on-light:none;--on-dark:block}}
body{margin:0;background:var(--bg);color:var(--fg);font-family:'General Sans','DM Sans',system-ui,sans-serif;color-scheme:var(--scheme);transition:background-color .2s,color .2s}
.corner{position:absolute;top:20px;left:20px;z-index:2;display:flex;flex-wrap:wrap;gap:8px;max-width:calc(var(--left) - 104px)}
.lang{display:flex;gap:2px;padding:4px;border:1px solid var(--border);border-radius:3rem;background:var(--card)}
.lang a{padding:7px 12px;border-radius:3rem;font-size:13px;font-weight:600;color:var(--muted-fg);text-decoration:none}
.lang a[aria-current]{background:var(--fg);color:var(--bg)}
.lang a:focus-visible{outline:2px solid var(--primary-ink);outline-offset:2px}
.mode{display:flex;gap:2px;margin:0;padding:4px;border:1px solid var(--border);border-radius:3rem;background:var(--card)}
.mode legend{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}
.mode label{position:relative;padding:7px 14px;border-radius:3rem;font-size:13px;font-weight:500;color:var(--muted-fg);cursor:pointer;white-space:nowrap}
.mode input{position:absolute;inset:0;margin:0;opacity:0;cursor:pointer}
.mode label:has(input:checked){background:var(--fg);color:var(--bg)}
.mode label:has(input:focus-visible){outline:2px solid var(--primary-ink);outline-offset:2px}
.mode-i{display:none}
.hero{position:relative}
/* Panel kanan 35%: menjorok 10px dari tepi seperti kartu foto di halaman login, diam saat kolom kiri di-scroll. */
.wall{position:fixed;top:10px;right:10px;bottom:10px;width:calc(var(--wall) - 20px);border-radius:24px;background:var(--panel);overflow:hidden;perspective:1100px}
.wall::after{content:"";position:absolute;inset:0;pointer-events:none;background:linear-gradient(var(--panel),transparent 18%,transparent 82%,var(--panel))}
/* Bidang miring: kolom ganjil naik, kolom genap turun. */
.plane{position:absolute;top:-35%;left:-12%;width:150%;height:170%;display:grid;grid-template-columns:repeat(4,1fr);gap:16px;transform:rotateX(24deg) rotateY(18deg) rotateZ(14deg)}
.col{overflow:hidden}
.track{display:flex;flex-direction:column;gap:16px;padding-bottom:16px;animation:wall-up 70s linear infinite;animation-delay:var(--t,0s)}
.col:nth-child(even) .track{animation-direction:reverse}
.track img{display:block;width:100%;height:auto;border-radius:20px;border:1px solid rgb(255 255 255/.08);box-sizing:border-box;background:oklch(.2 0 0)}
@keyframes wall-up{to{transform:translateY(-50%)}}
.wall.still .track{animation-play-state:paused}
/* Kolom kiri: isi selebar 440px di tengah area 65%. */
.hero-copy{position:relative;box-sizing:border-box;width:var(--left);min-height:100vh;min-height:100svh;display:flex;flex-direction:column;justify-content:center;padding:64px max(24px,calc((var(--left) - var(--col))/2))}
.sr-only{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}
/* Jendela chat mini: kolom "tulis pesan" adalah tautan WhatsApp, jadi ajakan utamanya berbentuk percakapan. */
.products{display:flex;justify-content:center;flex-wrap:wrap;gap:12px clamp(20px,3vw,36px);margin:0 0 28px}
.products button{display:grid;justify-items:center;gap:6px;padding:0;border:0;border-radius:14px;background:none;color:inherit;font:inherit;cursor:pointer}
.products button:hover{opacity:.85}
.products button:focus-visible{outline:3px solid var(--fg);outline-offset:6px}
.products small{max-width:17ch;font-size:13px;line-height:1.3;text-align:center;color:var(--muted-fg)}
.products img{height:clamp(32px,4.4vw,44px);width:auto}
/* Tulisan logo gelap hilang di mode gelap, jadi ada versi krem yang ditukar lewat variabel tema. */
.on-light{display:var(--on-light)}
.on-dark{display:var(--on-dark)}
.chatbox{display:flex;flex-direction:column;min-height:min(560px,62vh);background:var(--card);border:1px solid var(--border);border-radius:28px;padding:8px}
.chat-form{margin-top:auto}
.chatbox-head{display:flex;align-items:center;gap:12px;padding:10px 12px 6px}
.chatbox-head img{flex:none;width:44px;height:44px;border-radius:50%;object-fit:cover}
.chatbox-head b{display:block;font-size:16px;font-weight:600}
.chatbox-head span{font-size:13px;color:var(--muted-fg)}
/* Kepala kotak chat seperti aplikasi chat: foto dengan titik status, garis pemisah di bawah. */
.chat-top{margin:-8px -8px 10px;padding:14px 20px;border-bottom:1px solid var(--border);border-radius:28px 28px 0 0;background:var(--surface)}
.face{position:relative;flex:none;display:block}
.presence{position:absolute;right:0;bottom:0;width:12px;height:12px;border-radius:50%;background:var(--muted-fg);box-shadow:0 0 0 2.5px var(--surface)}
.presence-text{margin-left:6px;padding:2px 8px;border-radius:99px;background:var(--border);color:var(--muted-fg);font-size:11px;font-weight:600;vertical-align:2px}
.chat-top.on .presence{background:#22c55e}
.chat-top.on .presence-text{background:color-mix(in oklch,#22c55e 22%,transparent);color:var(--fg)}
/* Hanya kabar baik yang ditampilkan: saat Pak Ommi offline (sering, karena kerja kantoran) label dan titik abu-abu disembunyikan, supaya tidak terbaca "tidak ada orang". */
.chat-top:not(.on) :is(.presence,.presence-text){display:none}
/* Chat Ommi = warna tema (cyan, teks gelap); chat pengunjung = hijau. */
.msg{margin:8px 12px 14px;width:fit-content;max-width:88%;background:var(--primary);color:#0b0b0b;border:1px solid var(--primary);border-radius:22px 22px 22px 6px;padding:12px 16px;font-size:16px;line-height:1.45}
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
.note-link{padding:0;border:0;background:none;font:inherit;color:var(--fg);text-decoration:underline;text-underline-offset:2px;cursor:pointer}
.note-link:focus-visible{outline:2px solid var(--fg);outline-offset:2px;border-radius:4px}
.chat-link{display:block;margin:2px auto 8px;padding:6px 12px;border:1px dashed var(--border);border-radius:3rem;background:none;color:var(--muted-fg);font:inherit;font-size:12px;cursor:pointer}
.chat-link[hidden]{display:none}
.chat-link:hover{color:var(--fg);border-color:var(--fg)}
.chat-link:focus-visible{outline:2px solid var(--primary-ink);outline-offset:2px}
.chat-status{margin:8px 12px 2px;font-size:13px;color:oklch(.55 .17 25)}
.chat-status:empty{display:none}
.chat-status.ok{color:var(--muted-fg);overflow-wrap:anywhere}
/* Pesan yang sudah terkirim, balon kanan seperti di aplikasi chat. */
.chat-log:empty{display:none}
/* Pola titik milik sendiri di latar chat (CSS saja, tanpa gambar); bukan meniru wallpaper aplikasi lain. */
.chat-scroll{flex:1;max-height:52vh;overflow-y:auto;overscroll-behavior:contain;background:radial-gradient(color-mix(in oklch,var(--fg) 9%,transparent) 1px,transparent 1.6px) 0 0/18px 18px}
.chat-log{display:grid;align-content:start;gap:4px;margin:0 12px 12px}
.msg.ommi{margin:4px 0 2px;white-space:pre-wrap;overflow-wrap:anywhere;animation:rise .3s both}
.ommi-meta{font-size:12px;color:var(--muted-fg);margin-bottom:6px}
.msg.me{justify-self:end;margin:0;max-width:88%;background:var(--me);color:var(--me-fg);border-color:var(--me);border-radius:22px 22px 6px 22px;white-space:pre-wrap;overflow-wrap:anywhere;animation:rise .3s both}
.me-meta{justify-self:end;font-size:12px;color:var(--muted-fg)}
.compose:focus-visible{outline:3px solid var(--fg);outline-offset:3px}
.send{margin-left:auto;flex:none;width:44px;height:44px;border-radius:50%;display:grid;place-items:center;background:var(--primary);color:#000}
.jump{position:fixed;z-index:15;top:20px;right:calc(var(--wall) + 20px)}
.jump summary{display:grid;place-items:center;width:44px;height:44px;box-sizing:border-box;border:1px solid var(--border);border-radius:50%;background:var(--card);color:var(--fg);list-style:none;cursor:pointer}
.jump summary::-webkit-details-marker{display:none}
.jump summary:hover{border-color:var(--primary-ink)}
.jump svg path{fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round}
.jump .i-close,.jump[open] .i-open{display:none}
.jump[open] .i-close{display:inline}
.jump nav{display:grid}
.jump-panel{position:absolute;top:52px;right:0;min-width:240px;padding:6px;border:1px solid var(--border);border-radius:20px;background:var(--surface);box-shadow:0 18px 40px -18px rgb(0 0 0/.35);animation:jump-in .16s ease-out}
.jump nav a{padding:11px 14px;border-radius:14px;color:var(--fg);font-weight:500;text-decoration:none}
.jump nav a:hover,.jump nav a:focus-visible{background:var(--card)}
.jump-set{display:grid;gap:8px;margin-top:6px;padding:10px 8px 6px;border-top:1px solid var(--border)}
.jump-set .lang,.jump-set .mode{justify-self:start}
body:has(#mode-light:checked) .jump-set label[for=mode-light],body:has(#mode-dark:checked) .jump-set label[for=mode-dark],body:has(#mode-system:checked) .jump-set label[for=mode-system]{background:var(--fg);color:var(--bg)}
@keyframes jump-in{from{opacity:0;transform:translateY(-4px)}}
@media (prefers-reduced-motion:reduce){.jump nav{animation-duration:.32s}}
#chat,main section[id],#kontak{scroll-margin-top:84px}
.skip{position:absolute;left:12px;top:-60px;z-index:20;padding:10px 16px;border-radius:99px;background:var(--fg);color:var(--bg);font-weight:600;text-decoration:none}
.skip:focus{top:12px}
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
.was{margin-right:6px;color:var(--muted-fg);font-weight:400;text-decoration-thickness:1.5px}
@media (max-width:480px){dd .was{display:block;margin:0 0 2px;font-size:12px}}
.price-note{margin:10px 0 0;font-size:13px;line-height:1.5;color:var(--muted-fg)}
.card-actions{display:flex;align-items:center;flex-wrap:wrap;gap:10px 16px;margin-top:16px}
.card-actions button{padding:10px 18px;border:0;border-radius:3rem;background:var(--fg);color:var(--bg);font:inherit;font-size:14px;font-weight:600;cursor:pointer}
.card-actions button:hover{opacity:.9}
.card-actions a{font-size:14px;font-weight:500;color:var(--fg);text-decoration:none;border-bottom:1px solid var(--border)}
/* Target sentuh minimal 44px tanpa mengubah tampilan garis bawahnya. */
.card-actions a,.story-wa{position:relative}
.card-actions a::after,.story-wa::after{content:"";position:absolute;inset:-12px -6px}
.card-actions a:hover{border-color:var(--primary-ink)}
/* Sheet produk bergaya halaman toko aplikasi: ikon, nama, penawaran, Bagikan; deret fakta; bar Install menempel di bawah. */
.app-head{position:relative;display:grid!important;grid-template-columns:auto 1fr;gap:18px!important}
.app-head form{position:absolute;top:0;right:0}
.app-head h2{padding-right:44px}
.app-icon{width:96px;height:96px;border-radius:22px}
.app-head h2{font-size:28px}
.app-head .sheet-lead{margin-top:6px;font-size:15px}
.app-offer{margin:8px 0 0;font-size:13px;color:var(--muted-fg)}
.sheet header .app-share{width:auto;height:auto;display:inline-flex;align-items:center;gap:6px;margin-top:12px;padding:8px 14px;border:0;border-radius:3rem;background:var(--surface);color:var(--fg);font:inherit;font-size:14px;font-weight:600;cursor:pointer}
.sheet header .app-share:focus-visible,.app-bar a:focus-visible,.app-info a:focus-visible{outline:3px solid var(--fg);outline-offset:3px}
.app-facts{display:flex;margin:24px -28px 0;padding:14px 28px;list-style:none;overflow-x:auto;scrollbar-width:none;border-block:1px solid var(--border)}
.app-facts li{flex:none;min-width:112px;padding:0 16px;text-align:center;border-left:1px solid var(--border)}
.app-facts li:first-child{padding-left:0;border-left:0}
.app-facts small{display:block;font-size:11px;font-weight:600;letter-spacing:.06em;text-transform:uppercase;color:var(--muted-fg)}
.app-facts strong{display:block;margin-top:6px;font-size:22px;line-height:1.1;font-weight:600;letter-spacing:-.02em;white-space:nowrap}
.app-facts span{display:block;margin-top:4px;font-size:12px;color:var(--muted-fg);white-space:nowrap}
.app-h{margin:32px 0 -12px!important;font-size:20px!important;letter-spacing:-.01em}
.app-info{margin:24px 0 0}
.app-info div{padding:12px 0;border-bottom:1px solid var(--border)}
.app-info dt{font-size:13px;color:var(--muted-fg)}
.app-info dd{margin:2px 0 0;font-size:15px}
.app-info a{color:var(--fg);text-underline-offset:3px}
.app-bar{position:sticky;bottom:12px;z-index:1;display:flex;align-items:center;gap:12px;margin:28px -12px -18px;padding:10px 10px 10px 12px;border:1px solid var(--border);border-radius:22px;background:color-mix(in oklch,var(--sheet-bg) 88%,transparent);backdrop-filter:blur(12px);-webkit-backdrop-filter:blur(12px);box-shadow:0 8px 24px rgb(0 0 0 / .08)}
.app-bar img{flex:none;width:44px;height:44px;border-radius:11px}
.app-bar p{flex:1;min-width:0;margin:0;line-height:1.25}
.app-bar b{display:block;font-size:15px}
.app-bar small{display:block;margin:2px 0 0;text-align:left;overflow:hidden;font-size:12px;color:var(--muted-fg);white-space:nowrap;text-overflow:ellipsis}
.app-bar a{flex:none;padding:11px 22px;border-radius:3rem;background:var(--fg);color:var(--bg);font-size:15px;font-weight:700;text-decoration:none}
.sheet-in:has(.app-bar) .sheet-chat:only-child{padding:0;border:0;border-bottom:1px solid var(--border);border-radius:0;background:none;color:var(--fg);font-size:14px;font-weight:500}
@media (max-width:520px){.app-head{gap:14px!important}.app-icon{width:64px;height:64px;border-radius:15px}.app-head h2{font-size:24px}}
.sheet-link{display:inline-block;padding:12px 20px;border-radius:3rem;background:var(--fg);color:var(--bg);font-size:15px;font-weight:600;text-decoration:none}
/* Bingkai HP: semua screenshot aplikasi tampil di dalam ponsel, lengkap dengan pulau kamera. */
.phone{position:relative;display:block;padding:5px;border-radius:30px;background:#141414;box-shadow:inset 0 0 0 1px rgb(255 255 255/.08),0 12px 28px -14px rgb(0 0 0/.45)}
.phone::before{content:"";position:absolute;z-index:1;top:10px;left:50%;width:28%;height:8px;border-radius:8px;background:#000;transform:translateX(-50%)}
.phone img{display:block;border-radius:25px}
.note{margin:4px 0 0;font-size:14px;line-height:1.5;color:var(--muted-fg)}
.pay{margin:16px 0 0}
.pay small{display:block;margin-bottom:8px;font-size:13px;color:var(--muted-fg)}
/* Grid logo polos (tanpa kotak per logo) di satu panel putih, supaya logo resmi tetap terbaca di mode gelap. */
.pay ul{display:grid;grid-template-columns:repeat(auto-fill,minmax(84px,1fr));gap:14px 10px;margin:0;padding:16px 14px;border-radius:16px;background:#fff;list-style:none}
.pay ul li{display:grid;place-items:center;height:26px;margin:0;padding:0;border:0;border-radius:0;background:none}
.pay img{max-height:22px;max-width:100%;width:auto;height:auto}
/* Kartu tawaran: warna oranye YangBiasa (potongannya untuk YangBiasa), latar tipis dan garis putus-putus berwarna. */
.combo{margin:14px 0 0;padding:18px 20px;border:1.5px dashed color-mix(in oklch,#e35d19 60%,transparent);border-radius:24px;background:color-mix(in oklch,#e35d19 7%,var(--card))}
.combo dl div{border-bottom-color:color-mix(in oklch,#e35d19 22%,var(--border))}
.combo-logos{display:flex;align-items:center;gap:8px}
.combo-logos img{height:26px;width:auto}
.combo-logos b{font-size:20px;font-weight:600;color:var(--muted-fg)}
.combo figcaption{margin-top:12px;font-size:18px;font-weight:600;letter-spacing:-.01em}
.combo dl{margin:8px 0 0}
.combo dl div{display:flex;justify-content:space-between;align-items:baseline;gap:12px;padding:12px 0;border-bottom:1px solid var(--border)}
.combo dt{font-size:14px;color:var(--muted-fg)}
.combo dd{display:grid;justify-items:end;margin:0;text-align:right;line-height:1.25}
.combo dd strong{font-size:18px;font-weight:600}
.combo dd s{font-size:13px;font-weight:400;color:var(--muted-fg);text-decoration-color:#ec4899;text-decoration-thickness:2px}
.combo dd small{font-size:12px;color:var(--muted-fg)}
.combo-claim{display:flex;align-items:center;gap:12px 18px;margin-top:14px}
.combo-claim p{flex:1;margin:0;font-size:14px;line-height:1.5;color:var(--muted-fg)}
.combo-btn{flex:none;padding:11px 20px;border-radius:3rem;background:var(--fg);color:var(--bg);font-size:15px;font-weight:600;text-decoration:none}
.combo-btn:focus-visible{outline:3px solid var(--fg);outline-offset:3px}
@container (max-width:440px){.combo-claim{flex-direction:column;align-items:stretch}.combo-btn{text-align:center}}
@container (max-width:440px){.combo dl div{display:grid}.combo dd{justify-items:start;text-align:left}}
.block{container-type:inline-size}
.split{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin:.4em 0 1.4em}
.split figcaption{grid-column:1/-1;font-size:13px;font-weight:600;letter-spacing:.04em;text-transform:uppercase;color:var(--muted-fg)}
.split>div{padding:14px 16px;border:1px solid var(--border);border-radius:20px;background:var(--card)}
.split>div+div{border-color:var(--primary);box-shadow:0 0 0 3px color-mix(in oklch,var(--primary) 22%,transparent)}
.split-head{display:flex;align-items:center;gap:8px;font-size:14px;font-weight:600}
.split-head img,.split-ai{width:24px;height:24px;border-radius:50%;object-fit:cover}
.split-ai{display:grid;place-items:center;background:var(--fg);color:var(--bg);font-size:10px;font-style:normal;font-weight:700}
.split ul{display:grid;gap:6px;margin:12px 0 0;padding:0;list-style:none}
.split li{position:relative;padding-left:18px;font-size:14px;line-height:1.4;color:var(--muted-fg)}
.split li::before{content:"";position:absolute;left:2px;top:.55em;width:6px;height:6px;border-radius:50%;background:var(--border)}
.split>div+div li{color:var(--fg)}
.split>div+div li::before{background:var(--primary)}
@container (max-width:440px){.split{grid-template-columns:1fr}}
@media (max-width:480px){.split{grid-template-columns:1fr}}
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
.journey a{display:grid;gap:2px;color:inherit;text-decoration:none}
.journey a span{text-decoration:underline;text-decoration-color:var(--border);text-underline-offset:3px}
.journey a:hover span{text-decoration-color:currentColor}
.journey a:focus-visible{outline:3px solid var(--fg);outline-offset:6px;border-radius:12px}
/* HP: alur Ceritakan masalah turun ke bawah (kata panjang tidak muat tiga kolom); deret perjalanan ikut turun di layar terkecil. */
@media (max-width:480px){.flow{grid-template-columns:1fr;gap:12px}.flow li+li::before{right:auto;left:28px;top:auto;bottom:100%;width:0;height:12px;border-top:0;border-left:2px dashed var(--border)}}
@media (max-width:360px){.journey:not(.flow){grid-template-columns:1fr;gap:12px}.journey:not(.flow) li+li::before{right:auto;left:28px;top:auto;bottom:100%;width:0;height:12px;border-top:0;border-left:2px dashed var(--border)}}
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
/* Layar sempit: bahasa dan tampilan cukup di menu burger; radio tetap ada (tersembunyi) karena tema membacanya. */
/* Layar sempit: bahasa cukup di menu burger; tema tetap di pojok sebagai ikon (teksnya tetap dibaca pembaca layar). */
@media (max-width:900px){.corner .lang{display:none}.corner .mode label{display:grid;place-items:center;width:40px;height:34px;padding:0}.mode-i{display:block}.mode-t{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}.hero-copy{padding-top:96px}}
@media (max-width:800px){
.jump{top:20px;right:20px}
/* Di HP sheet menutup sebagian halaman, jadi halaman di belakangnya digelapkan; ketuk area gelap untuk menutup. */
.sheet::backdrop{background:rgb(0 0 0 / .45)}
.hero{display:flex;flex-direction:column}
.hero-copy{order:1;width:auto;min-height:0;justify-content:flex-start;padding:max(124px,9svh) 20px 28px}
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


// Data terstruktur beranda: orangnya, dua aplikasinya beserta harga, dan FAQ. Semua sama dengan isi halaman.
function landingLd(c: Copy, lang: Lang) {
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Person', '@id': `${SITE}/#ommi`, name: 'Ommi Putera', url: SITE, image: `${SITE}/img/ommi-putera.jpg`, sameAs: PROFILES.map(([, href]) => href),
        jobTitle: 'VP of Engineering', worksFor: { '@type': 'Organization', name: 'Migran Indonesia Asisten', url: 'https://migran.ai/' }, alumniOf: { '@type': 'EducationalOrganization', name: 'Purwadhika', url: 'https://purwadhika.com/' },
        birthPlace: { '@type': 'Place', name: c.ld.birthPlace }, knowsLanguage: ['id', 'en'],
        description: c.ld.person,
      },
      {
        '@type': 'SoftwareApplication', name: 'BunyiBos', url: 'https://bunyibos.id', applicationCategory: 'BusinessApplication', operatingSystem: 'Web', inLanguage: 'id',
        description: c.ld.bb,
        author: { '@id': `${SITE}/#ommi` },
        offers: [
          { '@type': 'Offer', name: c.ld.bbFree, price: 0, priceCurrency: 'IDR' },
          { '@type': 'Offer', name: c.ld.bbPaid, price: 149000, priceCurrency: 'IDR', priceValidUntil: '2027-02-28', description: c.ld.perMonth },
        ],
      },
      {
        '@type': 'SoftwareApplication', name: 'YangBiasa', url: 'https://yangbiasa.id', applicationCategory: 'BusinessApplication', operatingSystem: 'Web', inLanguage: 'id',
        description: c.ld.yb,
        author: { '@id': `${SITE}/#ommi` },
        offers: { '@type': 'Offer', name: c.yb.rows[0][0], price: 299000, priceCurrency: 'IDR', description: c.ld.ybOffer },
      },
      { '@type': 'FAQPage', inLanguage: lang, mainEntity: c.faq.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) },
    ],
  }
}

// Kartu produk dan pil Peta situs disorot selama sheet-nya terbuka; murni CSS lewat :has().
// Coretan tangan di teks: ==sorot==, ((lingkar pink)), [[lingkar cyan]], __garis bawah__.
const INK = /==(.+?)==|\(\((.+?)\)\)|\[\[(.+?)\]\]|__(.+?)__|~~(.+?)~~/g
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
  if (m[5]) return <s class="was">{m[5]}</s>
  return <span class="scribble">{m[4]}</span>
}

// Visual mini per sheet, tampil di bawah angka ringkasan. Isinya dari teks sheet itu sendiri, bukan data baru.
function sheetVisual(id: string, c: Copy) {
  let v = c.v
  if (id === 'tentang') return (
    <figure class="one" aria-label={c.oneLabel}>
      <img src="/img/ommi-putera-192.webp" width="192" height="192" alt="" />
      <ul>{c.roles.map((r) => <li>{r}</li>)}</ul>
      <figcaption>{v.oneCaption}</figcaption>
    </figure>
  )
  if (id === 'misi') return (
    <figure class="sv-vs" aria-label={v.vsLabel}>
      <div><small>{v.vsUsual}</small><span>{v.vsCosts.map((x) => <s>{x}</s>)}</span></div>
      <b aria-hidden="true">→</b>
      <div><small>{v.vsHere}</small><span>{v.vsUs.map((x) => <em>{x}</em>)}</span></div>
    </figure>
  )
  if (id === 'privasi') return (
    <figure class="sv-del" aria-label={v.delLabel}>
      <span class="sv-del-bar"><i></i></span>
      <span class="sv-del-ends"><span><b>{v.delToday}</b>{v.delPath}</span><span><b>{v.delLast}</b>{v.delBackup}</span></span>
      <figcaption>{v.delCaption}</figcaption>
    </figure>
  )
  if (id === 'etika') return (
    <figure class="split" aria-label={v.ethLabel}>
      <div><span class="split-head"><img src="/img/ommi-putera-192.webp" width="192" height="192" alt="" />{v.ethMine}</span><ul>{v.ethMineItems.map((x) => <li>{x}</li>)}</ul></div>
      <div><span class="split-head">{v.ethYours}</span><ul>{v.ethYoursItems.map((x) => <li>{x}</li>)}</ul></div>
    </figure>
  )
  if (id === 'bunyibos') return (
    <figure class="sv-ladder" aria-label={v.ladderLabel}>
      {v.ladder.map(([n, l], i) => <span style={`--h:${['18%', '55%', '100%'][i]}`}><i></i><b>{n}</b><small>{l}</small></span>)}
    </figure>
  )
  if (id === 'yangbiasa') return (
    <figure class="sv-digits" aria-label={v.digitsLabel}>
      <span class="sv-keys"><i>•</i><i>•</i><i>•</i><i>•</i></span>
      <span class="sv-arrow" aria-hidden="true">→</span>
      <span class="sv-stamps">{[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => <i class={n <= 8 ? 'on' : ''}></i>)}</span>
      <figcaption>{v.digitsCaption}</figcaption>
    </figure>
  )
  return null
}

const OPEN_CSS = [...COPY.id.sheets, ...COPY.id.appSheets].map(d => `body:has(#d-${d.id}[open]) :is(.app-card:has([data-open="d-${d.id}"]),.foot-card [data-open="d-${d.id}"])`).join(',') +
  '{border-color:var(--primary);box-shadow:0 0 0 3px color-mix(in oklch,var(--primary) 35%,transparent)}'

// Ukuran asli gambar, supaya browser menyisakan tempat sebelum gambar dimuat (tanpa geseran tata letak).
const SIZE: Record<string, [number, number]> = {'dinding/bunyibos-beranda.webp': [320, 693], 'dinding/bunyibos-catat.webp': [320, 693], 'dinding/bunyibos-unit.webp': [320, 693], 'dinding/bunyibos-notif.webp': [320, 399], 'dinding/yangbiasa-kartu.webp': [320, 693], 'dinding/yangbiasa-kasir.webp': [320, 693], 'dinding/yangbiasa-pemilik.webp': [320, 693], 'bunyibos-beranda.webp': [780, 1688], 'bunyibos-catat.webp': [780, 1688], 'bunyibos-unit.webp': [780, 1688], 'bunyibos-notif.webp': [790, 984], 'yangbiasa-kartu.webp': [390, 844], 'yangbiasa-kasir.webp': [390, 844], 'yangbiasa-pemilik.webp': [390, 844], 'ommi-putera-192.webp': [192, 192], 'logo/bunyibos-logo.webp': [350, 96], 'logo/bunyibos-logo-gelap.webp': [350, 96], 'logo/yangbiasa-logo.webp': [376, 96], 'logo/yangbiasa-logo-gelap.webp': [376, 96], }
// Akun milik Ommi sendiri (diberikan langsung oleh Ommi, 17 Des 2026).
const PROFILES = [['LinkedIn', 'https://www.linkedin.com/in/ommiputera/'], ['GitHub', 'https://github.com/ommiPutera'], ['Instagram', 'https://www.instagram.com/ommiputera'], ['Facebook', 'https://web.facebook.com/omiputrakarunia/']] as const
// One set of payment methods for every app (decision 17 Dec 2026): the Midtrans methods from BunyiBos' billing code.
// Official logos from Midtrans' merchant logo repo (copied from the BunyiBos repo), shown unaltered on one white panel.
const PAY: [file: string, name: string, w: number][] = [['qris.webp', 'QRIS', 421], ['gopay.webp', 'GoPay', 332], ['shopeepay.svg', 'ShopeePay', 364], ['visa.webp', 'Visa', 230], ['mastercard.webp', 'Mastercard', 95], ['bca.webp', 'BCA', 230], ['mandiri.webp', 'Mandiri', 243], ['bni.webp', 'BNI', 237], ['bri.webp', 'BRI', 190]]
function Pay(handle: Handle<{ label?: string }>) {
  return () => (
    <div class="pay">
      {handle.props.label && <small>{handle.props.label}</small>}
      <ul>{PAY.map(([f, name, w]) => <li><img src={`/img/pay/${f}`} width={w} height="72" alt={name} loading="lazy" /></li>)}</ul>
    </div>
  )
}
const dims = (f: string) => ({ width: SIZE[f]?.[0], height: SIZE[f]?.[1] })
// Kuota pelanggan berbayar: bilah dari 0 sampai batas, dengan alasannya.

function Wall() {
  return () => (
    // Negative delay from the clock, so a reload picks up the scroll where it was instead of restarting (280 s fits both 70 s and the reduced-motion 280 s).
    <div class="wall" aria-hidden="true" style={`--t:-${(Date.now() / 1000 % 280).toFixed(1)}s`}>
      <div class="plane">
        {[0, 1, 2, 3].map((c) => {
          // Tiap kolom mulai dari gambar berbeda; daftar diulang dua kali supaya translate -50% menyambung tanpa jeda.
          let shots = [...SHOTS.slice(c * 2), ...SHOTS.slice(0, c * 2)]
          return <div key={c} class="col"><div class="track">{[...shots, ...shots].map((f, i) => <img key={i} src={staticUrl(`/img/dinding/${f}`)} {...dims(`dinding/${f}`)} alt="" />)}</div></div>
        })}
      </div>
    </div>
  )
}

const BB_LOGO = <><img class="on-light" src={staticUrl('/img/logo/bunyibos-logo.webp')} width="418" height="96" alt="BunyiBos" /><img class="on-dark" src={staticUrl('/img/logo/bunyibos-logo-gelap.webp')} width="418" height="96" alt="BunyiBos" /></>
const YB_LOGO = <><img class="on-light" src={staticUrl('/img/logo/yangbiasa-logo.webp')} width="376" height="96" alt="YangBiasa" /><img class="on-dark" src={staticUrl('/img/logo/yangbiasa-logo-gelap.webp')} width="376" height="96" alt="YangBiasa" /></>

// The launch prices end at midnight WIB after 28 February 2027.

// BunyiBos counts visitors by ?from=, YangBiasa by ?dari=.
const source = (id: string) => `${id === 'bunyibos' ? 'from' : 'dari'}=ommiputera`

export function LandingPage(handle: Handle<{ lang?: Lang; theme?: 'light' | 'dark' | 'system'; online?: boolean }>) {
  return () => {
  let lang = handle.props.lang ?? 'id'
  let c = COPY[lang]
  let path = lang === 'en' ? '/en' : '/'
  let { theme = 'light', online } = handle.props
  let follow = c.device
  return (
    <Document title={c.title} description={c.description} font="general-sans" jsonLd={landingLd(c, lang)} lang={lang} path={path}>
      <style innerHTML={unsafeHTML(HERO_CSS + OPEN_CSS)} />
      <main class="hero">
        <a class="skip" href="#perkenalan">{c.skip}</a>
        <Wall />
        <details class="jump" id="jump">
          <summary aria-label={c.menu}><svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path class="i-open" d="M4 7h16M4 12h16M4 17h16" /><path class="i-close" d="M6 6l12 12M18 6L6 18" /></svg></summary>
          <div class="jump-panel">
            <nav aria-label={c.sections}>
              {c.jump.map(([href, label]) => <a href={href}>{label}</a>)}
            </nav>
            {/* The same language links and theme switch as the top corner, reachable after scrolling. Labels point at the corner's radios. */}
            <div class="jump-set">
              <div class="lang" role="group" aria-label={c.language}>
                <a href="/" hrefLang="id" lang="id" data-bahasa="id" aria-current={lang === 'id' ? 'page' : undefined} aria-label="Bahasa Indonesia">ID</a>
                <a href="/en" hrefLang="en" lang="en" data-bahasa="en" aria-current={lang === 'en' ? 'page' : undefined} aria-label="English">EN</a>
              </div>
              <div class="mode" role="group" aria-label={c.mode}>
                <label for="mode-light">{c.light}</label>
                <label for="mode-dark">{c.dark}</label>
                <label for="mode-system">{follow}</label>
              </div>
            </div>
          </div>
        </details>
        <div class="corner">
          {/* Real links, so each language has its own address; the click also remembers the choice (cookie "bahasa"). */}
          <nav class="lang" aria-label={c.language}>
            <a href="/" hrefLang="id" lang="id" data-bahasa="id" aria-current={lang === 'id' ? 'page' : undefined} aria-label="Bahasa Indonesia">ID</a>
            <a href="/en" hrefLang="en" lang="en" data-bahasa="en" aria-current={lang === 'en' ? 'page' : undefined} aria-label="English">EN</a>
          </nav>
          <fieldset class="mode">
            <legend>{c.mode}</legend>
            <label title={c.light}><input type="radio" name="mode" id="mode-light" value="light" checked={theme === 'light'} /><svg class="mode-i" viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><circle cx="12" cy="12" r="4" fill="none" stroke="currentColor" stroke-width="2" /><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" stroke="currentColor" stroke-width="2" stroke-linecap="round" /></svg><span class="mode-t">{c.light}</span></label>
            <label title={c.dark}><input type="radio" name="mode" id="mode-dark" value="dark" checked={theme === 'dark'} /><svg class="mode-i" viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" /></svg><span class="mode-t">{c.dark}</span></label>
            <label title={follow}><input type="radio" name="mode" id="mode-system" value="system" checked={theme === 'system'} /><svg class="mode-i" viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><circle cx="12" cy="12" r="8" fill="none" stroke="currentColor" stroke-width="2" /><path d="M12 4a8 8 0 0 1 0 16z" fill="currentColor" /></svg><span class="mode-t">{follow}</span></label>
          </fieldset>
        </div>
        <HeroBehavior />
        <section class="hero-copy">
          <h1 class="sr-only">{c.h1}</h1>
          <nav class="products" aria-label={c.myApps}>
            {/* Logo membuka halaman aplikasinya di situs ini (satu payung informasi), dengan satu baris penjelas supaya layar pertama sudah bercerita. */}
            <button type="button" data-open="d-bunyibos" aria-haspopup="dialog" aria-label={`BunyiBos: ${c.bbTag}`}><img class="on-light" src={staticUrl('/img/logo/bunyibos-logo.webp')} width="418" height="96" alt="" /><img class="on-dark" src={staticUrl('/img/logo/bunyibos-logo-gelap.webp')} width="418" height="96" alt="" /><small aria-hidden="true">{c.bbTag}</small></button>
            <button type="button" data-open="d-yangbiasa" aria-haspopup="dialog" aria-label={`YangBiasa: ${c.ybTag}`}><img class="on-light" src={staticUrl('/img/logo/yangbiasa-logo.webp')} width="376" height="96" alt="" /><img class="on-dark" src={staticUrl('/img/logo/yangbiasa-logo-gelap.webp')} width="376" height="96" alt="" /><small aria-hidden="true">{c.ybTag}</small></button>
          </nav>
          <div class="chatbox" id="chat">
            <header class={online ? 'chatbox-head chat-top on' : 'chatbox-head chat-top'}>
              <span class="face"><img src="/img/ommi-putera-192.webp" width="192" height="192" alt="" /><i class="presence" aria-hidden="true" /></span>
              <div><b>Ommi Putera <small class="presence-text" id="presence" data-on={c.online} data-off={c.offline}>{online ? c.online : c.offline}</small></b><span>{c.tagline}</span></div>
            </header>
            {/* Greeting and conversation scroll together, so the greeting does not stay pinned above a long chat. */}
            <div class="chat-scroll">
            <p class="msg">{c.hello}</p>
            <div class="chat-log" id="chat-log" aria-live="polite" aria-label={c.chatLog}></div>
            {/* The private link carries the thread token in the #fragment, so it never reaches a server log; shown once a chat exists. */}
            <button type="button" class="chat-link" id="chat-link" hidden data-copied={c.linkCopied} data-manual={c.linkManual}>{c.linkCopy}</button>
            </div>
            {/* Kiriman masuk ke kotak pesan di core; Ommi membalas lewat WhatsApp ke nomor yang diisi. */}
            <form class="chat-form" id="chat-form" noValidate>
              <label class="sr-only" for="chat-isi">{c.chatLabel}</label>
              <div class="compose">
                <textarea id="chat-isi" aria-describedby="chat-status" rows={1} maxLength={1000} placeholder={c.chatPh}></textarea>
                <button type="submit" class="send" aria-label={c.send}><svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M3 11.6 21 3l-8.6 18-2.1-7.3z" fill="currentColor" /></svg></button>
              </div>
              <div class="chat-more" id="chat-more" hidden>
                <input class="trap" name="website" id="chat-web" type="text" tabIndex={-1} autoComplete="off" aria-hidden="true" />
                <div class="idea-fields">
                  <label>{c.name}<input id="chat-nama" aria-describedby="chat-status" type="text" autoComplete="name" maxLength={60} required placeholder="Bu Rina" /></label>
                  <label>{c.wa} <span>{c.optional}</span><input id="chat-nomor" type="tel" inputMode="tel" autoComplete="tel" placeholder="0812 3456 7890" /></label>
                  <label>{c.email} <span>{c.optional}</span><input id="chat-email" type="email" inputMode="email" autoComplete="email" maxLength={120} placeholder="nama@email.com" /></label>
                </div>
                <p class="chat-note">{c.chatNote}</p>
                <p class="chat-note">{c.numberUse} <button type="button" class="note-link" data-open="d-privasi" aria-haspopup="dialog">{c.privacyMore}</button></p>
              </div>
              <p class="chat-status" id="chat-status" role="status"></p>
            </form>
          </div>
          <a class="more" href="#perkenalan">{c.scroll}<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M12 4v15m0 0-6-6m6 6 6-6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" /></svg></a>
        </section>
        <section class="intro" id="perkenalan" aria-label={c.introLabel}>
          <p>{ink(c.intro1)}</p>
          <ol class="journey" aria-label={c.journeyLabel}>
            {c.journey.map(([b, s, href]) => <li><a href={href} target="_blank" rel="noopener"><b>{b}</b><span>{s}</span></a></li>)}
          </ol>
          <p>{ink(c.intro2)}</p>
          <p>{ink(c.intro3)}</p>
          {/* Who does what: AI helps with code, everything a customer feels stays with Ommi. Plain lists, not pills, so nothing looks clickable. */}
          <figure class="split">
            <figcaption>{c.splitLabel}</figcaption>
            <div><span class="split-head"><i class="split-ai" aria-hidden="true">AI</i>{c.aiHead}</span><ul>{c.aiItems.map((x) => <li>{x}</li>)}</ul></div>
            <div><span class="split-head"><img src="/img/ommi-putera-192.webp" width="192" height="192" alt="" />{c.meHead}</span><ul>{c.meItems.map((x) => <li>{x}</li>)}</ul></div>
          </figure>
          <p><a class="scribble" href="#chat" data-chat="">{c.letsTalk}</a></p>
        </section>
        <section class="block" id="karya" aria-labelledby="karya-t">
          <h2 id="karya-t">{ink(c.karyaH)}</h2>
          <p>{ink(c.karyaP)}</p>
          <article class="app-card">
            {BB_LOGO}
            <p>{c.bb.desc}</p>
            <ul aria-label={c.fits}>{c.bb.fits.map((f) => <li>{f}</li>)}</ul>
            <dl>{c.bb.rows.map(([a, b]) => <div><dt>{a}</dt><dd>{ink(b)}</dd></div>)}</dl>
            <p class="price-note">{c.freeNote}</p>
            <p class="price-note">{c.promoNote}</p>
            <div class="card-actions"><button type="button" data-open="d-bunyibos" aria-haspopup="dialog">{c.readMore}</button><a href="https://bunyibos.id/?from=ommiputera">{c.open} bunyibos.id →</a></div>
          </article>
          <article class="app-card">
            {YB_LOGO}
            <p>{c.yb.desc}</p>
            <ul aria-label={c.fits}>{c.yb.fits.map((f) => <li>{f}</li>)}</ul>
            <dl>{c.yb.rows.map(([a, b]) => <div><dt>{a}</dt><dd>{ink(b)}</dd></div>)}</dl>
            <div class="card-actions"><button type="button" data-open="d-yangbiasa" aria-haspopup="dialog">{c.readMore}</button><a href="https://yangbiasa.id/?dari=ommiputera">{c.open} yangbiasa.id →</a></div>
          </article>
          <figure class="combo">
            <span class="combo-logos">{BB_LOGO}<b aria-hidden="true">+</b>{YB_LOGO}</span>
            <figcaption>{c.comboH}</figcaption>
            <dl>{c.combo.map(([who, price, what]) => <div><dt>{who}</dt><dd><strong>{ink(price)}</strong><small>{what}</small></dd></div>)}</dl>
            <div class="combo-claim"><p>{c.comboHow}</p><a class="combo-btn" href="#chat" data-chat={c.comboAsk}>{c.comboBtn}</a></div>
          </figure>
        </section>
        {/* Satu section untuk kedua aplikasi: metodenya sama, jadi tidak diulang di tiap kartu. */}
        <section class="block" id="bayar" aria-labelledby="bayar-t">
          <h2 id="bayar-t">{ink(c.payH)}</h2>
          <p>{c.payP}</p>
          <Pay />
        </section>
        <section class="block" id="janji" aria-labelledby="janji-t">
          <h2 id="janji-t">{ink(c.janjiH)}</h2>
          <p>{ink(c.janjiP)}</p>
          <ol class="promises">
            <li><b>1</b><div><h3>{c.promises[0][0]}</h3><p>{c.promises[0][1]}</p></div>
              <figure class="pv pv-type" aria-hidden="true"><span class="pv-aa">Aa</span><span class="pv-btn">{c.pvButton}</span></figure></li>
            <li><b>2</b><div><h3>{c.promises[1][0]}</h3><p>{c.promises[1][1]}</p></div>
              <figure class="pv pv-trial" aria-hidden="true"><strong>Rp0</strong><span class="pv-bar"><i></i></span><small>{c.pvTrial}</small></figure></li>
            <li><b>3</b><div><h3>{c.promises[2][0]}</h3><p>{c.promises[2][1]} <button type="button" class="note-link" data-open="d-keamanan" aria-haspopup="dialog">{c.securityMore}</button></p></div>
              <figure class="pv pv-data" aria-hidden="true"><svg viewBox="0 0 24 24" width="30" height="30"><path d="M12 3 4.5 6v5.5c0 4.6 3.2 8.3 7.5 9.5 4.3-1.2 7.5-4.9 7.5-9.5V6z" fill="currentColor" opacity=".18" /><path d="M12 3 4.5 6v5.5c0 4.6 3.2 8.3 7.5 9.5 4.3-1.2 7.5-4.9 7.5-9.5V6zM8.5 12l2.5 2.5 4.5-5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" /></svg><span><s>{c.pvAds}</s><s>{c.pvTrackers}</s></span></figure></li>
            <li><b>4</b><div><h3>{c.promises[3][0]}</h3><p>{c.promises[3][1]}</p></div>
              <figure class="pv pv-chat" aria-hidden="true"><span class="pv-in"></span><span class="pv-out"><img src="/img/ommi-putera-192.webp" width="192" height="192" alt="" /><i></i></span><small>{c.pvReply}</small></figure></li>
          </ol>
        </section>
        <section class="block faq" id="tanya" aria-labelledby="faq-t">
          <h2 id="faq-t">{c.faqH}</h2>
          <p>{c.faqNot} <a class="scribble" href="#chat" data-chat="">{c.faqAsk}</a></p>
          {c.faq.map(([fq, a, sheet]) => <details><summary>{fq}</summary><p>{a}{sheet && <> <button type="button" class="note-link" data-open={`d-${sheet}`} aria-haspopup="dialog">{c.securityMore}</button></>}</p></details>)}
        </section>
        <section class="block" id="cerita" aria-labelledby="cerita-t">
          <h2 id="cerita-t">{ink(c.ceritaH)}</h2>
          <p>{ink(c.ceritaP)}</p>
          <ol class="journey flow" aria-label={c.flowLabel}>
            {c.flow.map(([b, s]) => <li><b>{b}</b><span>{s}</span></li>)}
          </ol>
          <div class="story">
            <label class="sr-only" for="cerita-isi">{c.storyLabel}</label>
            <textarea id="cerita-isi" rows={4} maxLength={1000} placeholder={c.storyPh}></textarea>
            <div class="story-actions">
              <button type="button" id="cerita-tanya" class="story-btn">{c.ask}<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M3 11.6 21 3l-8.6 18-2.1-7.3z" fill="currentColor" /></svg></button>
              <a id="cerita-wa" class="story-wa" href="#chat" data-chat="">{c.direct}</a>
            </div>
          </div>
          <p class="note">{c.storyNote}</p>
          <dialog class="sheet" id="d-cerita" aria-labelledby="d-cerita-t">
            <div class="sheet-in">
              <header>
                <div>
                  <h2 id="d-cerita-t">{ink(c.answerH)}</h2>
                </div>
                <form method="dialog"><button aria-label={c.close}>×</button></form>
              </header>
              <p class="asked" id="cerita-kutip"></p>
              <ol class="steps" id="cerita-proses" aria-label={c.stepsLabel} aria-live="polite">
                {c.steps.map((s, i) => <li hidden={i === 3}><b>{s}</b><small></small></li>)}
              </ol>
                  <div class="reply" id="cerita-balas" hidden aria-live="polite">
                    <p class="reply-head"><span class="reply-badge" aria-hidden="true">AI</span>{c.assistant}<small id="cerita-sumber"></small></p>
                    <p class="reply-text" id="cerita-teks"></p>
                    <ul class="reply-list" id="cerita-cocok"></ul>
                    <button type="button" class="idea-open" id="cerita-ide-buka" hidden>{c.notThis}</button>
                    <form class="idea" id="cerita-ide" hidden>
                      <p class="idea-hint">{c.ideaHint}</p>
                      {/* Perangkap bot: tersembunyi dari orang dan pembaca layar, hanya bot yang mengisinya. */}
                      <input class="trap" name="website" id="cerita-web" type="text" tabIndex={-1} autoComplete="off" aria-hidden="true" />
                      <div class="idea-fields">
                        <label>{c.name}<input id="cerita-nama" type="text" autoComplete="name" maxLength={60} placeholder="Bu Rina" /></label>
                        <label>{c.wa}<input id="cerita-nomor" type="tel" inputMode="tel" autoComplete="tel" placeholder="0812 3456 7890" /></label>
                      </div>
                      <p class="chat-note">{c.numberUse} <button type="button" class="note-link" data-open="d-privasi" aria-haspopup="dialog">{c.privacyMore}</button></p>
                      <button type="submit" class="story-btn">{c.sendIdea}</button>
                      <p class="idea-msg" id="cerita-pesan" role="status"></p>
                    </form>
                  </div>
            </div>
          </dialog>
        </section>
        <footer class="site-foot" id="kontak">
          <div class="foot-card">
            <div class="chatbox-head foot-head"><img src="/img/ommi-putera-192.webp" width="192" height="192" alt="" /><div><b>Ommi Putera</b><span>{c.tagline}</span></div></div>
            <div class="foot-links">
            <h2 id="f-kontak">{c.contact}</h2>
            <ul aria-labelledby="f-kontak">
              <li><a href="#chat" data-chat="">{c.send}</a></li>
              {/* Profil asli Ommi: pengunjung bisa memastikan pembuatnya orang sungguhan. rel="me" menautkan identitas yang sama. */}
              {PROFILES.map(([name, href]) => <li><a href={href} rel="me noopener" target="_blank">{name}</a></li>)}
            </ul>
            <h2 id="f-peta">{c.siteMap}</h2>
            <ul aria-labelledby="f-peta">
              {c.sheets.map(d => <li><button type="button" data-open={`d-${d.id}`} aria-haspopup="dialog">{d.label}</button></li>)}
            </ul>
            <h2 id="f-aplikasi">{c.apps}</h2>
            <ul aria-labelledby="f-aplikasi">
              <li><a class="foot-logo" href="https://bunyibos.id/?from=ommiputera" aria-label="BunyiBos"><img class="on-light" src={staticUrl('/img/logo/bunyibos-logo.webp')} width="418" height="96" alt="" /><img class="on-dark" src={staticUrl('/img/logo/bunyibos-logo-gelap.webp')} width="418" height="96" alt="" /></a></li>
              <li><a class="foot-logo" href="https://yangbiasa.id/?dari=ommiputera" aria-label="YangBiasa"><img class="on-light" src={staticUrl('/img/logo/yangbiasa-logo.webp')} width="376" height="96" alt="" /><img class="on-dark" src={staticUrl('/img/logo/yangbiasa-logo-gelap.webp')} width="376" height="96" alt="" /></a></li>
            </ul>
            </div>
          </div>
          {[...c.sheets, ...c.appSheets].map(d => (
            <dialog class="sheet" id={`d-${d.id}`} aria-labelledby={`d-${d.id}-t`}>
              <div class="sheet-in">
                {d.href ? <header class="app-head">
                  <img class="app-icon" src={staticUrl(`/img/logo/${d.id}-ikon.webp`)} width="138" height="138" alt="" />
                  <div>
                    <h2 id={`d-${d.id}-t`}>{d.title}</h2>
                    <p class="sheet-lead">{ink(d.lead)}</p>
                    <p class="app-offer">{d.offer}</p>
                    <button type="button" class="app-share" data-share={`${d.href}/?${source(d.id)}`} data-title={d.title} data-done={c.shared}><svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M12 3v12M7.5 7.5 12 3l4.5 4.5M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" /></svg><span>{c.share}</span></button>
                  </div>
                  <form method="dialog"><button aria-label={c.close}>×</button></form>
                </header> : <header>
                  <div>
                    <h2 id={`d-${d.id}-t`}>{ink(d.title)}</h2>
                    <p class="sheet-lead">{ink(d.lead)}</p>
                  </div>
                  <form method="dialog"><button aria-label={c.close}>×</button></form>
                </header>}
                {d.facts && <ul class="app-facts">{d.facts.map(([l, v, sub]) => <li><small>{l}</small><strong>{v}</strong><span>{sub}</span></li>)}</ul>}
                {d.shots && <div class="sheet-shots">{d.shots.map(([f, alt]) => <figure><span class="phone"><img src={staticUrl(`/img/${f}`)} {...dims(f)} alt={alt} loading="lazy" /></span><figcaption>{alt}</figcaption></figure>)}</div>}
                {d.stats && <ul class="sheet-stats">{d.stats.map(([n, l]) => <li><strong>{n}</strong><span>{l}</span></li>)}</ul>}
                {sheetVisual(d.id, c)}
                {d.quote && <blockquote class="sheet-quote">{ink(d.quote)}</blockquote>}
                {d.href && <h3 class="app-h">{c.features}</h3>}
                <ol class={`sheet-list ${d.kind}`}>{d.items.map(([h, t]) => <li><h3>{h}</h3><p>{ink(t)}</p></li>)}</ol>
                {d.note && <p class="sheet-note">{ink(d.note)}</p>}
                {d.price && <h3 class="app-h">{c.priceH}</h3>}
                {d.price && <section class="sheet-price" aria-label={`${c.priceOf} ${d.title}`}>
                  <dl>{d.price.map(([a, b]) => <div><dt>{a}</dt><dd>{ink(b)}</dd></div>)}</dl>
                  {d.href && <Pay label={c.payLabel} />}
                  {d.priceNote && <p>{d.priceNote}</p>}
                </section>}
                {d.info && d.href && <><h3 class="app-h">{c.infoH}</h3>
                <dl class="app-info">
                  {d.info.map(([a, b]) => <div><dt>{a}</dt><dd>{b}</dd></div>)}
                  <div><dt>{c.site}</dt><dd><a href={`${d.href}/?${source(d.id)}`}>{d.href.replace('https://', '')}</a></dd></div>
                  <div><dt>{c.privacy}</dt><dd><a href={`${d.href}/privacy`}>{d.href.replace('https://', '')}/privacy</a></dd></div>
                </dl></>}
                <div class="sheet-cta">
                  <a class="sheet-chat" href="#chat" data-chat={d.ask}>{d.href ? `${c.askAbout} ${d.label}` : c.askDirect}</a>
                </div>
                {/* Bar Install menempel di bawah sheet, seperti tombol pasang di toko aplikasi; menuju panduan pasang produknya. */}
                {d.href && <div class="app-bar">
                  <img src={staticUrl(`/img/logo/${d.id}-ikon.webp`)} width="138" height="138" alt="" />
                  <p><b>{d.title}</b><small>{d.offer}</small></p>
                  <a href={`${d.href}/install?${source(d.id)}`}>{c.install}</a>
                </div>}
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
