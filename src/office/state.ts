import { SOC_DESK } from './layout'

/** Oyunçunun yeri: React-dən kənarda, hər kadr dəyişir */
export const player = { x: 6.6, z: SOC_DESK.z - 0.3, yaw: Math.PI / 2, pitch: -0.05 }
/** Ölçü: draw call, üçbucaq və kadr sayı. Ayarlarda göstərilə bilər, testlər də oxuyur. */
export const stats = { calls: 0, triangles: 0, fps: 0 }
