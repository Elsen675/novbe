/** Seed-li təsadüf (mulberry32). Eyni seed həmişə eyni ardıcıllığı verir. */
export class Rng {
  private s: number
  constructor(seed: number) {
    this.s = seed >>> 0
  }
  next(): number {
    this.s = (this.s + 0x6d2b79f5) >>> 0
    let t = this.s
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
  /** [min, max] tam ədəd */
  int(min: number, max: number): number {
    return min + Math.floor(this.next() * (max - min + 1))
  }
  pick<T>(list: readonly T[]): T {
    if (!list.length) throw new Error('Rng.pick: boş siyahı')
    return list[Math.floor(this.next() * list.length)]!
  }
  chance(p: number): boolean {
    return this.next() < p
  }
  shuffle<T>(list: readonly T[]): T[] {
    const a = [...list]
    for (let i = a.length - 1; i > 0; i--) {
      const j = this.int(0, i)
      ;[a[i], a[j]] = [a[j]!, a[i]!]
    }
    return a
  }
  hex(n: number): string {
    let s = ''
    while (s.length < n) s += Math.floor(this.next() * 16).toString(16)
    return s
  }
}

export function hashSeed(...parts: (string | number)[]): number {
  let h = 2166136261
  for (const c of parts.join('|')) h = Math.imul(h ^ c.charCodeAt(0), 16777619)
  return h >>> 0
}
