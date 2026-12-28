import type { ScenarioInput } from '../sim/schema'
import { h1 } from './h1-mektub'
import { hazirliq } from './hazirliq'

/** Yeni hadisə əlavə etmək: məlumat faylını yaz və bu siyahıya qoş. */
export const SCENARIOS: ScenarioInput[] = [hazirliq, h1].sort((a, b) => a.order - b.order)
export const scenarioById = (id: string) => SCENARIOS.find((s) => s.id === id)
