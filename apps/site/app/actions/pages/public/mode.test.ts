import * as assert from 'remix/assert'
import { describe, it } from 'remix/test'

import { deviceName } from './mode.tsx'

describe('deviceName', () => {
  it('mengenali HP, tablet, dan laptop', () => {
    assert.equal(deviceName('Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) Mobile', 5, undefined, false), 'HP')
    assert.equal(deviceName('Mozilla/5.0 (Linux; Android 14; Pixel 8) Mobile Safari', 5, true, false), 'HP')
    assert.equal(deviceName('Mozilla/5.0 (Linux; Android 14; SM-X710) Safari', 10, false, false), 'tablet')
    assert.equal(deviceName('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) Safari', 5, undefined, false), 'tablet') // iPad meminta situs desktop
    assert.equal(deviceName('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) Chrome', 0, false, true), 'laptop')
  })
  it('tidak menebak kalau tidak jelas', () => {
    assert.equal(deviceName('SmartTV', 0, undefined, false), null)
  })
})
