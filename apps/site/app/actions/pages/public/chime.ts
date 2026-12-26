// BunyiBos' own bell (copied from bunyibos.id apps/site .../chime.ts), so what a visitor hears here is what the phone will do.

let audio: AudioContext | null = null

// Call from inside a tap: browsers only allow sound that starts there. step raises the pitch for quick taps in a row.
export function chime(step = 0) {
  if (!audio) {
    // iPhone: without this the silent switch also mutes a sound the visitor asked for.
    let session = (navigator as Navigator & { audioSession?: { type: string } }).audioSession
    if (session) session.type = 'playback'
    audio = new AudioContext()
  }
  if (audio.state !== 'running') void audio.resume()
  let ctx = audio
  let up = Math.pow(2, Math.min(step, 8) / 12)
  let tone = (freq: number, type: OscillatorType, at: number, peak: number, decay: number) => {
    let osc = ctx.createOscillator()
    let gain = ctx.createGain()
    let t = ctx.currentTime + at
    osc.frequency.value = freq * up
    osc.type = type
    gain.gain.setValueAtTime(0.0001, t)
    gain.gain.exponentialRampToValueAtTime(peak, t + 0.01)
    gain.gain.exponentialRampToValueAtTime(0.0001, t + decay)
    osc.connect(gain).connect(ctx.destination)
    osc.start(t)
    osc.stop(t + decay + 0.05)
  }
  tone(880, 'triangle', 0, 0.4, 0.35)
  tone(1320, 'triangle', 0.12, 0.4, 0.35)
}
