import type { ScenarioInput } from '../sim/schema'
import { final } from './final'
import { h1 } from './h1-mektub'
import { h2 } from './h2-girisler'
import { h3 } from './h3-fleska'
import { h4 } from './h4-sayt'
import { h5 } from './h5-sizma'
import { h6 } from './h6-ransomware'
import { hazirliq } from './hazirliq'

/** Yeni hadisə əlavə etmək: məlumat faylını yaz və bu siyahıya qoş. */
export const SCENARIOS: ScenarioInput[] = [hazirliq, h1, h2, h3, h4, h5, h6, final].sort((a, b) => a.order - b.order)
export const scenarioById = (id: string) => SCENARIOS.find((s) => s.id === id)
