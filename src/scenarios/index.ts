import type { ScenarioInput } from '../sim/schema'
import { hazirliq } from './hazirliq'

/** Yeni hadisə əlavə etmək: məlumat faylını yaz və bu siyahıya qoş. */
export const SCENARIOS: ScenarioInput[] = [hazirliq].sort((a, b) => a.order - b.order)
export const scenarioById = (id: string) => SCENARIOS.find((s) => s.id === id)
