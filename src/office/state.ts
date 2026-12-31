import { SOC_DESK } from './layout'

/** Oyunçunun yeri: React-dən kənarda, hər kadr dəyişir */
export const player = { x: 6.6, z: SOC_DESK.z - 0.3, yaw: Math.PI / 2, pitch: -0.05 }
/** Ölçü: draw call, üçbucaq və kadr sayı. Ayarlarda göstərilə bilər, testlər də oxuyur. */
export const stats = { calls: 0, triangles: 0, fps: 0 }

/** Ekran şəkli köməkçisi: yalnız ünvanda ?shots=1 olanda işləyir (npm run shots) */
export interface ShotCam { x: number; y: number; z: number; yaw: number; pitch: number }
export const shots: { on: boolean; cam: ShotCam | null; frames: number } = { on: new URLSearchParams(location.search).has('shots'), cam: null, frames: 0 }
if (shots.on) {
  document.documentElement.classList.add('shots')
  Object.assign(window, { __shots: shots, __stats: stats })
}
