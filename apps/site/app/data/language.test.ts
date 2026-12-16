import * as assert from 'remix/assert'
import { describe, it } from 'remix/test'

import { homeLanguage, savedTheme } from './language.ts'

const CHROME = 'Mozilla/5.0 (Macintosh) Chrome/130'

describe('homeLanguage', () => {
  it('sends visitors outside Indonesia to English', () => {
    assert.equal(homeLanguage('US', null, CHROME), 'en')
    assert.equal(homeLanguage('ID', null, CHROME), null)
    assert.equal(homeLanguage(null, null, CHROME), null)
  })
  it('lets a saved choice win over the country', () => {
    assert.equal(homeLanguage('US', 'bahasa=id', CHROME), null)
    assert.equal(homeLanguage('ID', 'x=1; bahasa=en', CHROME), 'en')
  })
  it('never redirects crawlers', () => {
    for (let ua of ['Mozilla/5.0 (compatible; Googlebot/2.1)', 'ClaudeBot/1.0', 'WhatsApp/2.23', 'facebookexternalhit/1.1']) assert.equal(homeLanguage('US', null, ua), null, ua)
  })
})

describe('savedTheme', () => {
  it('reads the theme cookie and falls back to light', () => {
    assert.equal(savedTheme('bahasa=id; tema=dark'), 'dark')
    assert.equal(savedTheme('tema=system'), 'system')
    assert.equal(savedTheme('tema=neon'), 'light')
    assert.equal(savedTheme(null), 'light')
  })
})
