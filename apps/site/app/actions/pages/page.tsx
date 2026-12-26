import type { Handle } from 'remix/component'

import { staticUrl } from '../../static-url.ts'
import { Document, SITE } from '../document.tsx'
import { COPY, daughterMonths, type Copy, type Lang } from './copy.ts'
import { Ideas, Pen as PenSketch, Principle, ValueSketch } from './sketch.tsx'
import { MarkIcon, PenIcon, QuoteMark, type Pen } from './icons.tsx'
import { Alive } from './public/alive.tsx'
import { Languages } from './public/languages.tsx'
import { Phone } from './public/phone.tsx'
import { Share } from './public/share.tsx'
import { Vote } from './public/vote.tsx'

// Akun milik Ommi sendiri (diberikan langsung oleh Ommi, 17 Des 2026; Threads: bio-nya menaut ke situs ini, diperiksa 27 Des 2026).
const PROFILES = [['Threads', 'https://www.threads.com/@ommiputeraa'], ['LinkedIn', 'https://www.linkedin.com/in/ommiputera/'], ['GitHub', 'https://github.com/ommiPutera'], ['Instagram', 'https://www.instagram.com/ommiputeraa'], ['Facebook', 'https://web.facebook.com/omiputrakarunia/']] as const
const YANGBIASA = 'https://yangbiasa.ommiputera.com/?dari=ommiputera'
const PROMISE_ICONS: Pen[] = ['bars', 'lock', 'calendar']
const RULE_ICONS: Pen[] = ['again', 'money', 'heart']
const SHEET_ICONS: Record<string, Pen> = { misi: 'flag', privasi: 'shield', ketentuan: 'paper', 'kode-etik': 'smile' }
// Votes stay hidden until there are enough to mean something (Ommi, 27 Dec 2026).
const ENOUGH_VOTES = 20

// The parts of each drawing that move. They share one transparent image on top of the still one; surat.css cuts out and moves each part.
const PARTS: Record<string, string[]> = { laporan: ['rays', 'bubble', 'bubble two', 'page', 'page two'], yangbiasa: ['stamp', 'stamp two', 'stamp three'], dipay: ['post'], mia: ['plane'], laptop: ['code'] }

const marked = (text: string) => text.split('*').map((part, i) => i % 2 ? <mark>{part}</mark> : part)

// A phrase crossed out in pen. "Not:" is only heard, by screen readers, which do not announce a strikethrough.
function Struck(handle: Handle<{ not: string; children?: string }>) {
  return () => <p class="struck"><s><span class="heard">{handle.props.not} </span>{handle.props.children}</s></p>
}

function Drawing(handle: Handle<{ name: string; width: number; height: number; alt?: string; class?: string }>) {
  return () => {
    let { name, width, height, alt = '', class: extra = '' } = handle.props
    return (
      <i class={`draw ${extra}`}>
        <img src={staticUrl(`/img/surat/${name}.webp`)} width={width} height={height} alt={alt} loading="lazy" />
        {PARTS[name]?.map((part) => <img class={`part ${part}`} src={staticUrl(`/img/surat/${name}-gerak.webp`)} width={width} height={height} alt="" loading="lazy" />)}
        {name === 'yangbiasa' && <svg class="steam" viewBox="0 0 120 60" aria-hidden="true"><path d="M22 58c-14-18 12-26 0-46" /><path d="M60 54c-16-18 14-28 0-50" /><path d="M98 58c-14-18 12-26 0-46" /></svg>}
      </i>
    )
  }
}

// BunyiBos counts ?from=ommiputera. A visitor who came here from somewhere else (Threads) keeps that name as the campaign.
const bunyibos = (source: string) => 'https://bunyibos.id/?' + new URLSearchParams(source ? { utm_source: 'ommiputera', utm_campaign: source } : { from: 'ommiputera' })

// Structured data for search engines and AI assistants: the same facts as the page.
function facts(c: Copy, lang: Lang) {
  return {
    '@context': 'https://schema.org',
    '@graph': [
      { '@type': 'ProfilePage', '@id': `${SITE}/#halaman`, url: lang === 'en' ? `${SITE}/en` : `${SITE}/`, name: c.title, inLanguage: lang, mainEntity: { '@id': `${SITE}/#ommi` } },
      {
        '@type': 'Person', '@id': `${SITE}/#ommi`, name: 'Ommi Putera', url: SITE, image: `${SITE}/img/ommi-putera.jpg`, sameAs: PROFILES.map(([, href]) => href),
        jobTitle: 'VP of Engineering', worksFor: { '@type': 'Organization', name: 'Migran Indonesia Asisten', url: 'https://migran.ai/' },
        alumniOf: [{ '@type': 'CollegeOrUniversity', name: 'Universitas Bengkulu' }, { '@type': 'EducationalOrganization', name: 'Purwadhika', url: 'https://purwadhika.com/' }],
        knowsLanguage: ['id', 'en'], description: c.person,
      },
      { '@type': 'SoftwareApplication', name: 'BunyiBos', url: 'https://bunyibos.id', applicationCategory: 'BusinessApplication', operatingSystem: 'Web', inLanguage: 'id', description: c.bunyibos, author: { '@id': `${SITE}/#ommi` } },
    ],
  }
}

export function LandingPage(handle: Handle<{ lang: Lang; source: string; votes: number; canVote: boolean }>) {
  return () => {
    let { lang, source, votes, canVote } = handle.props
    let c = COPY[lang]
    let app = bunyibos(source)
    let query = source ? `?${new URLSearchParams({ asal: source })}` : ''
    return (
      <Document title={c.title} description={c.description} imageAlt={c.ogAlt} jsonLd={facts(c, lang)} lang={lang} path={lang === 'en' ? '/en' : '/'}>
        <a class="skip" href="#isi">{c.skip}</a>
        <header class="top">
          <img src={staticUrl('/img/surat/ttd.svg')} width="609" height="208" alt="Ommi Putera" />
          <Languages lang={lang} label={c.language} query={query} />
        </header>
        <main id="isi" class="letter">
          <section class="hello">
            <span class="face"><img src={staticUrl('/img/surat/ommi.webp')} width="594" height="594" alt={c.photo} fetchPriority="high" /><PenIcon name="rays" /></span>
            <h1>{c.hello[0]} <span>{c.hello[1]}<em>{c.hello[2]}<svg viewBox="0 0 300 20" preserveAspectRatio="none" aria-hidden="true"><path pathLength="1" d="M4 12C60 5 130 6 190 9S270 12 296 6" /></svg></em></span></h1>
            <p class="lead">{c.lead}</p>
            <p class="cta"><a class="btn" href={app}>{c.open}<PenIcon name="arrow" /></a><a class="link" href="https://demo.bunyibos.id"><PenIcon name="play" />{c.demo}</a></p>
          </section>

          <p class="idea"><QuoteMark /><span>{marked(c.idea)}</span><i><QuoteMark /></i></p>
          <section class="loud" aria-labelledby="bunyi">
            <h2 id="bunyi">{c.ringTitle}</h2>
            <p class="lead">{c.ringText}</p>
            <Phone lang={lang} logo={staticUrl('/img/logo/bunyibos-ikon.webp')} />
          </section>

          <section class="report">
            <p>{marked(c.why)}</p>
            <Drawing name="laporan" class="art" width={1000} height={677} alt={c.whyArt} />
            <p>{c.so}</p>
            <p><a class="link" href={app}>{c.open}<PenIcon name="arrow" /></a></p>
          </section>

          <section class="owed" aria-labelledby="janji">
            <h2 id="janji">{c.promisesTitle}</h2>
            <p class="lead">{c.nota[0]}</p>
            <PenSketch />
            <div class="nota">
              <p><b>{c.nota[1]}</b>{c.nota[2]}</p>
              <ul class="promises">{c.promises.map(([what, how], i) => <li><PenIcon name={PROMISE_ICONS[i]} /><strong>{what}</strong><p>{how}</p><PenIcon name="check" /></li>)}</ul>
              <p>{c.nota[3]}<b>{c.nota[4]}</b></p>
            </div>
          </section>

          <section class="learn" aria-labelledby="belajar">
            <h2 id="belajar">{c.pathTitle}</h2>
            <p>{c.pathLead}</p>
            <Principle labels={c.principle} />
            <ol class="path">
              {c.path.map(([art, place, when, role, story]) => (
                <li><details>
                  <summary>
                    <Drawing name={art} width={192} height={192} />
                    <h3>{place}</h3><small>{marked(when)}</small><span>{role}</span>
                    <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 9q4 5 7 7 3-2 7-7" /></svg>
                  </summary>
                  <p>{story}</p>
                </details></li>
              ))}
            </ol>
            <p>{c.pathEnd}</p>
          </section>

          <section class="leaf" aria-labelledby="nilai">
            <h2 id="nilai">{c.valuesTitle}</h2>
            <p>{c.valuesLead}</p>
            <ol class="values">
              {c.values.map(([no, yes, why], n) => <li><ValueSketch n={n} /><Struck not={c.not}>{no}</Struck><h3>{yes}</h3><p>{marked(why)}</p></li>)}
            </ol>
            <p class="fine">{c.teacher[0]}<a href="https://kentcdodds.com">Kent C. Dodds</a>{c.teacher[1]}</p>
          </section>

          <section aria-labelledby="ragu">
            <h2 id="ragu">{c.doubtsTitle}</h2>
            <p class="lead">{c.doubtsLead}</p>
            <ul class="doubts">{c.doubts.map(([ask, answer], i) => <li><h3>{ask}<svg viewBox="0 0 34 22" aria-hidden="true"><path d="M3 0C5 8 5 14 1 20 12 18 20 10 24 0" /></svg></h3><p>{answer}{i === 3 && <> <a href="https://demo.bunyibos.id">{c.demo}</a></>}</p></li>)}</ul>
          </section>

          <section aria-labelledby="foto">
            <h2 id="foto">{c.photosTitle}</h2>
            <p class="lead">{c.family(daughterMonths())}</p>
            <ul class="photos">{c.photos.map(([name, alt]) => <li><img src={staticUrl(`/img/surat/${name}.webp`)} width={640} height={800} alt={alt} loading="lazy" /></li>)}</ul>
          </section>

          <section class="end">
            {c.close.map((p) => <p>{marked(p)}</p>)}
            <img class="signature" src={staticUrl('/img/surat/ttd.svg')} width="609" height="208" alt="Ommi Putera" />
            <p class="cta"><a class="btn" href={app}>{c.open}<PenIcon name="arrow" /></a></p>
            <ul class="social" aria-label={c.profiles}>{PROFILES.map(([name, href]) => <li><a href={href} rel="me noopener"><MarkIcon name={name} />{name}</a></li>)}</ul>
            <Share label={c.share} copied={c.shared} url={lang === 'en' ? `${SITE}/en` : `${SITE}/`} />
          </section>

          <section class="ps" aria-labelledby="nb">
            <p class="mark" aria-hidden="true">{c.ps}</p>
            <div>
              <p>{c.psLead}</p>
              <ol class="rules">{c.psRules.map((r, i) => <li><PenIcon name={RULE_ICONS[i]} />{r}</li>)}</ol>
              <Ideas />
              <h2 id="nb">{c.psIdea}</h2>
              <p>{c.psText}</p>
              <Drawing name="yangbiasa" class="art" width={800} height={447} alt={c.psArt} />
              <p><a class="link" href={YANGBIASA}>{c.psOpen}<PenIcon name="arrow" /></a></p>
              {canVote && <Vote lang={lang} />}
              {votes >= ENOUGH_VOTES && <p class="fine">{c.votes(votes)}</p>}
            </div>
          </section>
        </main>
        <footer class="foot">
          <p>{c.help} <a href="https://bunyibos.id/help">bunyibos.id</a>.</p>
          <section aria-labelledby="umum"><h2 id="umum">{c.general}</h2><ul>{c.sheets.map((s) => <li><button type="button" popovertarget={s.id} aria-haspopup="dialog"><PenIcon name={SHEET_ICONS[s.id]} />{s.title}</button></li>)}</ul></section>
          <section aria-labelledby="produk"><h2 id="produk">{c.products}</h2><ul>
            <li><a href={app}>BunyiBos</a></li>
            <li><a href="https://demo.bunyibos.id">Demo</a></li>
            <li><a href={YANGBIASA}>YangBiasa</a></li>
          </ul></section>
        </footer>
        <Alive />
        {/* Sheets are native popovers: Escape, a tap outside and × close them without a script. */}
        {c.sheets.map((s) => (
          <div id={s.id} class="sheet" popover="auto" role="dialog" aria-labelledby={`${s.id}-judul`}>
            <header><h2 id={`${s.id}-judul`}><PenIcon name={SHEET_ICONS[s.id]} />{s.title}</h2><button type="button" popovertarget={s.id} popovertargetaction="hide" aria-label={c.closeSheet}>×</button></header>
            <p>{s.lead}</p>
            <dl>{s.items.map(([what, text]) => <div><dt>{what}</dt><dd>{text}</dd></div>)}</dl>
          </div>
        ))}
      </Document>
    )
  }
}
