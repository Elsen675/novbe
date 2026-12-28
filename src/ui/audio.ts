/** Bütün səslər kodla yaradılır, səs faylı yoxdur. */
let ctx: AudioContext | null = null
let master: GainNode | null = null
let hum: GainNode | null = null

function ready(): { c: AudioContext; m: GainNode } | null {
  try {
    if (!ctx) {
      ctx = new AudioContext()
      master = ctx.createGain()
      master.connect(ctx.destination)
    }
    if (ctx.state === 'suspended') void ctx.resume()
    return { c: ctx, m: master! }
  } catch {
    return null
  }
}
export function setVolume(v: number) {
  if (master && ctx) master.gain.setTargetAtTime(v, ctx.currentTime, 0.05)
}
function noise(c: AudioContext, sec: number): AudioBuffer {
  const b = c.createBuffer(1, Math.ceil(c.sampleRate * sec), c.sampleRate)
  const d = b.getChannelData(0)
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1
  return b
}
function tone(freq: number, start: number, dur: number, gain: number, type: OscillatorType = 'sine') {
  const r = ready()
  if (!r) return
  const o = r.c.createOscillator(), g = r.c.createGain(), t = r.c.currentTime + start
  o.type = type
  o.frequency.value = freq
  g.gain.setValueAtTime(0, t)
  g.gain.linearRampToValueAtTime(gain, t + 0.01)
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
  o.connect(g).connect(r.m)
  o.start(t)
  o.stop(t + dur + 0.02)
}
export function play(s: 'key' | 'beep' | 'ring' | 'ticket' | 'bad') {
  if (s === 'beep') { tone(1180, 0, 0.09, 0.12); tone(1560, 0.1, 0.12, 0.1) }
  else if (s === 'ring') for (const k of [0, 0.45]) { tone(440, k, 0.34, 0.1); tone(480, k, 0.34, 0.1) }
  else if (s === 'ticket') { tone(660, 0, 0.14, 0.08, 'triangle'); tone(880, 0.12, 0.2, 0.07, 'triangle') }
  else if (s === 'bad') { tone(196, 0, 0.35, 0.12, 'triangle'); tone(147, 0.18, 0.5, 0.12, 'triangle') }
  else {
    const r = ready()
    if (!r) return
    const n = r.c.createBufferSource(), f = r.c.createBiquadFilter(), g = r.c.createGain()
    n.buffer = noise(r.c, 0.03)
    f.type = 'bandpass'
    f.frequency.value = 1900 + Math.random() * 900
    g.gain.setValueAtTime(0.16, r.c.currentTime)
    g.gain.exponentialRampToValueAtTime(0.001, r.c.currentTime + 0.03)
    n.connect(f).connect(g).connect(r.m)
    n.start()
  }
}
/** Server uğultusu: server otağında güclü, qalan yerdə zəif */
export function setHum(level: number) {
  if (!ctx && level === 0) return
  const r = ready()
  if (!r) return
  if (!hum) {
    hum = r.c.createGain()
    hum.gain.value = 0
    hum.connect(r.m)
    const n = r.c.createBufferSource(), f = r.c.createBiquadFilter()
    n.buffer = noise(r.c, 3)
    n.loop = true
    f.type = 'lowpass'
    f.frequency.value = 260
    n.connect(f).connect(hum)
    n.start()
    for (const h of [98, 147]) {
      const o = r.c.createOscillator(), g = r.c.createGain()
      o.frequency.value = h
      g.gain.value = 0.05
      o.connect(g).connect(hum)
      o.start()
    }
  }
  hum.gain.setTargetAtTime(level, r.c.currentTime, 0.4)
}
