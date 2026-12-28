import { z } from 'zod'

const SAVE_KEY = 'novbe.save'
const SETTINGS_KEY = 'novbe.settings'
export const SAVE_VERSION = 1

const zMeters = z.object({ business: z.number(), data: z.number(), trust: z.number() })
const zCarry = z.record(z.string(), z.object({ day: z.number(), user: z.string().optional(), device: z.string().optional() }))
const zResult = z.object({
  win: z.boolean(), carry: zCarry, meters: zMeters, seed: z.number(), attempts: z.number(), hints: z.number(), reflection: z.string().default(''),
  goals: z.record(z.string(), z.boolean()), skills: z.record(z.string(), z.tuple([z.number(), z.number()])),
})
export type Result = z.infer<typeof zResult>
const zSave = z.object({
  v: z.literal(SAVE_VERSION),
  campaignSeed: z.number(),
  results: z.record(z.string(), zResult),
  current: z.object({ id: z.string(), seed: z.number(), carry: zCarry, meters: zMeters, actions: z.array(z.looseObject({ type: z.string(), at: z.number() })), t: z.number() }).nullable(),
})
export type Save = z.infer<typeof zSave>

const zSettings = z.object({
  quality: z.enum(['low', 'medium', 'high']).default('medium'),
  mode: z.enum(['calm', 'real']).default('calm'),
  sensitivity: z.number().min(0.2).max(3).default(1),
  bob: z.boolean().default(true),
  volume: z.number().min(0).max(1).default(0.5),
  fps: z.boolean().default(false),
})
export type Settings = z.infer<typeof zSettings>

function read(key: string): unknown {
  try {
    const s = localStorage.getItem(key)
    return s ? JSON.parse(s) : null
  } catch {
    return null
  }
}
function write(key: string, v: unknown): boolean {
  try {
    localStorage.setItem(key, JSON.stringify(v))
    return true
  } catch {
    return false
  }
}
export function loadSave(): Save | null {
  const r = zSave.safeParse(read(SAVE_KEY))
  return r.success ? r.data : null
}
export const writeSave = (s: Save) => write(SAVE_KEY, s)
export function loadSettings(): Settings {
  const r = zSettings.safeParse(read(SETTINGS_KEY) ?? {})
  return r.success ? r.data : zSettings.parse({})
}
export const writeSettings = (s: Settings) => write(SETTINGS_KEY, s)
