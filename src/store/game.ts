import { create } from 'zustand'
import { SCENARIOS, scenarioById } from '../scenarios'
import { Sim, TICK, type Action, type LoggedAction, type Outcome, type PinKind } from '../sim/engine'
import type { Carry } from '../sim/instantiate'
import { loadSave, loadSettings, SAVE_VERSION, writeSave, writeSettings, type Save, type Settings } from './save'

export type Screen = 'menu' | 'office' | 'tools' | 'report'
export type ToolId = 'tickets' | 'siem' | 'edr' | 'mail' | 'accounts' | 'firewall' | 'map' | 'rep' | 'backup' | 'phone' | 'notebook'
export type Overlay =
  | { kind: 'playbook' }
  | { kind: 'glossary'; term?: string }
  | { kind: 'pause' }
  | { kind: 'brief' }
  | { kind: 'talk'; who: string; person: boolean }
  | { kind: 'device'; device: string }
  | { kind: 'help' }

/** Real 1 saniyə = oyunda 6 saniyə */
export const SPEED = 6
const IDLE_MS = 7000

interface GameState {
  rev: number
  sim: Sim | null
  screen: Screen
  tool: ToolId
  /** Alətlər arası keçid: məsələn SIEM-ə hazır sorğu */
  args: Partial<Record<ToolId, string>>
  overlay: Overlay | null
  toast: { id: number; text: string; bad: boolean } | null
  save: Save | null
  settings: Settings
  paused: boolean
  outcome: Outcome | null
  prompt: string | null
  teleport: { room: string; n: number } | null
  saveFailed: boolean

  newGame(seed?: number): void
  start(id: string, seed?: number): void
  resume(): void
  toMenu(): void
  act(a: Action, quiet?: boolean): boolean
  pin(kind: PinKind, key: string, t: number, text: string, ev?: string): void
  step(realMs: number): void
  wait(minutes: number): void
  handover(): void
  open(o: Overlay | null): void
  goTool(t: ToolId, arg?: string): void
  setScreen(s: Screen): void
  setPrompt(p: string | null): void
  say(text: string, bad?: boolean): void
  set(s: Partial<Settings>): void
  reflect(text: string): void
  goTo(room: string): void
  /** Səhifə bağlananda gedişatı yazır */
  flush(): void
}

let acc = 0
let lastSaved = 0
let lastInput = 0
let toastId = 0
export function noteInput() {
  lastInput = performance.now()
}

export function carryFor(save: Save, id: string): Carry {
  const order = scenarioById(id)?.order ?? 0
  const out: Carry = {}
  for (const s of SCENARIOS) if (s.order < order) Object.assign(out, save.results[s.id]?.carry ?? {})
  return out
}
/** Əvvəlki növbədən qalan yorğunluq: göstəricilər tam 100-dən başlamaya bilər */
function startMeters(save: Save, id: string) {
  const order = scenarioById(id)?.order ?? 0
  const prev = SCENARIOS.filter((s) => s.order < order && !s.tutorial && save.results[s.id]).at(-1)
  const m = prev && save.results[prev.id]!.meters
  const f = (x: number) => Math.round(80 + x * 0.2)
  return m ? { business: f(m.business), data: f(m.data), trust: f(m.trust) } : { business: 100, data: 100, trust: 100 }
}
const randomSeed = () => {
  const fixed = Number(new URLSearchParams(location.search).get('seed'))
  return fixed || Math.floor(Math.random() * 1e9) + 1
}

export const useGame = create<GameState>()((set, get) => {
  const bump = () => set((s) => ({ rev: s.rev + 1 }))
  const persist = () => {
    const { save, sim } = get()
    if (!save) return
    const current = sim && !sim.over ? { id: sim.spec.id, seed: sim.opts.seed, carry: sim.opts.carry ?? {}, meters: sim.opts.meters!, actions: sim.actions, t: sim.t } : null
    const next: Save = { ...save, current }
    set({ save: next, saveFailed: !writeSave(next) })
    lastSaved = performance.now()
  }
  const ended = () => {
    const { sim, save } = get()
    if (!sim || !save) return
    const o = sim.outcome()
    const id = sim.spec.id
    const old = save.results[id]
    const skills: Record<string, [number, number]> = {}
    const add = (k: string, ok: boolean) => { const x = (skills[k] ??= [0, 0]); x[1]++; if (ok) x[0]++ }
    for (const e of sim.spec.evidence) if (sim.happened.has(e.ev) || !sim.spec.events.some((x) => x.id === e.ev)) add(e.skill, sim.pins.some((p) => p.ev === e.ev))
    for (const g of o.goals) if (!g.skipped) add(g.skill, g.ok)
    save.results[id] = {
      win: o.win || !!old?.win, carry: o.carry, meters: o.meters, seed: sim.opts.seed, attempts: (old?.attempts ?? 0) + 1, hints: sim.hints.length,
      reflection: old?.reflection ?? '', goals: Object.fromEntries(o.goals.map((g) => [g.id, g.ok])), skills,
    }
    if (document.pointerLockElement) document.exitPointerLock()
    set({ outcome: o, screen: 'report', overlay: null })
    persist()
  }
  return {
    rev: 0, sim: null, screen: 'menu', tool: 'tickets', args: {}, overlay: null, toast: null, save: loadSave(), settings: loadSettings(),
    paused: false, outcome: null, prompt: null, teleport: null, saveFailed: false,

    newGame(seed) {
      set({ save: { v: SAVE_VERSION, campaignSeed: seed ?? randomSeed(), results: {}, current: null }, sim: null })
      get().start(SCENARIOS[0]!.id, seed)
    },
    start(id, seed) {
      const { save } = get()
      const spec = scenarioById(id)
      if (!save || !spec) return
      acc = 0
      const sim = new Sim(spec, { seed: seed ?? randomSeed(), campaignSeed: save.campaignSeed, carry: carryFor(save, id), meters: startMeters(save, id) })
      set({ sim, outcome: null, screen: 'office', tool: 'tickets', args: {}, overlay: { kind: 'brief' }, toast: null, teleport: null })
      persist()
      bump()
    },
    resume() {
      const { save } = get()
      const c = save?.current
      const spec = c && scenarioById(c.id)
      if (!save || !c || !spec) return
      try {
        const sim = Sim.replay(spec, { seed: c.seed, campaignSeed: save.campaignSeed, carry: c.carry, meters: c.meters }, c.actions as unknown as LoggedAction[], c.t)
        set({ sim, outcome: null, screen: 'office', overlay: { kind: 'pause' }, args: {}, tool: 'tickets', teleport: null })
        bump()
        if (sim.over) ended()
      } catch {
        // Köhnə versiyanın yaddaşı uyğun gəlmirsə, həmin növbə əvvəldən başlayır
        get().start(c.id)
      }
    },
    toMenu() {
      persist()
      set({ screen: 'menu', overlay: null, sim: null, outcome: null })
    },
    act(a, quiet) {
      const { sim } = get()
      if (!sim) return false
      const r = sim.act(a)
      if (r.msg && !quiet) get().say(r.msg, !r.ok)
      if (r.ok) { bump(); persist() }
      return r.ok
    },
    pin(kind, key, t, text, ev) {
      get().act({ type: 'pin', kind, key, t, text, ...(ev ? { ev } : {}) })
    },
    step(realMs) {
      const { sim, screen, overlay, settings, paused } = get()
      if (!sim || sim.over || (screen !== 'office' && screen !== 'tools')) return
      const hard = document.hidden || overlay?.kind === 'pause' || overlay?.kind === 'brief'
      const reading = settings.mode === 'calm' && (overlay !== null || (screen === 'tools' && performance.now() - lastInput > IDLE_MS))
      const stop = hard || reading
      if (stop !== paused) set({ paused: stop })
      if (stop) return
      acc += (Math.min(realMs, 500) / 1000) * SPEED
      let moved = false
      while (acc >= TICK && !sim.over) { sim.tick(); acc -= TICK; moved = true }
      if (!moved) return
      bump()
      if (sim.over) ended()
      else if (performance.now() - lastSaved > 4000) persist()
    },
    wait(minutes) {
      const { sim } = get()
      if (!sim || sim.over) return
      const before = sim.tickets.length + sim.calls.length
      const end = sim.t + minutes * 60
      while (!sim.over && sim.t < end && sim.tickets.length + sim.calls.length === before) sim.tick()
      bump()
      if (sim.over) ended()
      else persist()
    },
    handover() {
      const { sim } = get()
      if (!sim || sim.over) return
      sim.handover()
      bump()
      ended()
    },
    open(overlay) {
      noteInput()
      if (overlay && document.pointerLockElement) document.exitPointerLock()
      set({ overlay })
    },
    goTool(tool, arg) {
      noteInput()
      set((s) => ({ tool, screen: s.screen === 'report' ? s.screen : 'tools', args: arg === undefined ? s.args : { ...s.args, [tool]: arg } }))
    },
    setScreen(screen) {
      noteInput()
      if (screen !== 'office' && document.pointerLockElement) document.exitPointerLock()
      set({ screen })
    },
    setPrompt(prompt) {
      if (get().prompt !== prompt) set({ prompt })
    },
    say(text, bad = false) {
      set({ toast: { id: ++toastId, text, bad } })
    },
    set(s) {
      const settings = { ...get().settings, ...s }
      writeSettings(settings)
      set({ settings })
    },
    reflect(text) {
      const { save, sim } = get()
      const r = save && sim && save.results[sim.spec.id]
      if (!r) return
      r.reflection = text
      persist()
    },
    flush() {
      if (get().sim) persist()
    },
    goTo(room) {
      set((s) => ({ teleport: { room, n: (s.teleport?.n ?? 0) + 1 }, screen: 'office', overlay: null }))
    },
  }
})

/** Sim dəyişkən obyektdir; rev dəyişəndə komponent yenilənir. */
export function useSim(): Sim {
  useGame((s) => s.rev)
  const sim = useGame((s) => s.sim)
  if (!sim) throw new Error('Növbə başlamayıb')
  return sim
}
