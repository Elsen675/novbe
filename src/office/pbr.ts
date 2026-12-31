import * as THREE from 'three'
import type { Assets } from './assets'
import { D, H, ROOMS, W } from './layout'

/** Tekstura qatları: tools/art/strip.py ilə eyni sıra */
const LAYERS = ['paint', 'carpet', 'ceiling', 'stone', 'raised', 'oak', 'walnut', 'parquet', 'fabric', 'plastic', 'metal', 'leather']
interface Kind { layer: string; size: number; rough?: number; metal?: number; bump?: number; macro?: number; glow?: number; flat?: boolean; soft?: number }
/** soft: teksturanın ləkəsini zəiflədir (0–1). size: bir tekstura təkrarının real ölçüsü (metr). flat: rəngi teksturadan yox, modeldən gəlir */
const KINDS: Record<string, Kind> = {
  paint: { layer: 'paint', size: 1, bump: 0.6, macro: 0.025, soft: 0.6 },
  carpet: { layer: 'carpet', size: 1, bump: 1, macro: 0.05, soft: 0.7 },
  ceiling: { layer: 'ceiling', size: 1.2, bump: 0.8, macro: 0.03 },
  stone: { layer: 'stone', size: 1.6, bump: 0.7, macro: 0.14 },
  raised: { layer: 'raised', size: 1.2, bump: 1, macro: 0.14 },
  oak: { layer: 'oak', size: 1, bump: 0.6, macro: 0.08, soft: 0.45 },
  walnut: { layer: 'walnut', size: 1, bump: 0.6, macro: 0.08, soft: 0.45 },
  parquet: { layer: 'parquet', size: 1.6, bump: 0.7, macro: 0.16 },
  fabric: { layer: 'fabric', size: 0.25, bump: 0.8, macro: 0.05 },
  mesh: { layer: 'fabric', size: 0.12, bump: 1.4 },
  plastic: { layer: 'plastic', size: 0.25, bump: 0.7 },
  metal: { layer: 'metal', size: 0.5, bump: 0.12, metal: 0.8, rough: 1.05, soft: 0.75 },
  coat: { layer: 'plastic', size: 0.25, bump: 0.5, rough: 0.95 },
  leather: { layer: 'leather', size: 0.12, bump: 0.3 },
  ceramic: { layer: 'plastic', size: 1, bump: 0, rough: 0.35 },
  paper: { layer: 'paint', size: 0.4, bump: 0.15 },
  coffee: { layer: 'plastic', size: 1, bump: 0, rough: 0.15 },
  soil: { layer: 'leather', size: 0.3, bump: 1.6, rough: 1.7 },
  leaf: { layer: 'plastic', size: 0.4, bump: 0.4, rough: 0.95 },
  lamp: { layer: 'plastic', size: 1, bump: 0, glow: 3.2 },
  glow: { layer: 'plastic', size: 1, bump: 0, glow: 0.7 },
  led: { layer: 'plastic', size: 1, bump: 0, glow: 1.6 },
}
export const KIND_ID: Record<string, number> = Object.fromEntries(Object.keys(KINDS).map((k, i) => [k, i]))
const N = Object.keys(KINDS).length
const kindA = Object.values(KINDS).map((k) => new THREE.Vector4(LAYERS.indexOf(k.layer), 1 / k.size, k.metal ?? 0, k.rough ?? 1))
const kindB = Object.values(KINDS).map((k) => new THREE.Vector4(k.bump ?? 1, k.macro ?? 0, k.glow ?? 0, k.soft ?? 0))

/** Əks olunma xəritəsinin çəkildiyi nöqtə: tools/art/rooms.py → ENV */
const ENV_AT: Record<string, [number, number, number]> = { open: [16, 1.5, 6], corridor: [12.5, 1.5, 13.25], soc: [5.2, 1.45, 17.2], server: [14, 1.5, 16.3], ceo: [21.5, 1.6, 16.6], reception: [28, 1.5, 15.6] }

export const PARS = /* glsl */ `
  uniform sampler2D tMacro, tProbe;
  uniform vec3 roomMin, roomMax, roomAt;
  /* Əks olunma otağın divarlarına uyğunlaşdırılır: pəncərə döşəmədə öz yerində görünür */
  vec3 boxed(vec3 p, vec3 r) {
    vec3 a = (roomMax - p) / r, b = (roomMin - p) / r, m = max(a, b);
    float d = max(0.0, min(min(m.x, m.y), m.z));
    return p + r * d - roomAt;
  }
  vec3 envAt(vec3 dir, float rough) { return textureLod(envMap, envMapRotation * normalize(dir), roughnessToMip(rough)).rgb; }`
/** Hazır işıq: shell üçün lightmap, əşya üçün 1 m hündürlükdə ölçülmüş işıq planı + otağın öz panoraması */
export const LIGHT = /* glsl */ `
  {
    vec3 wn = inverseTransformDirection(normal, viewMatrix);
    vec3 wr = inverseTransformDirection(reflect(-geometryViewDir, normal), viewMatrix);
    #ifdef LM
      vec3 lit = texture2D(tLight, vec2(vL.x, 1.0 - vL.y)).rgb;
      irradiance = lit * PI;
      float occ = clamp(dot(lit, vec3(0.6)) / max(0.02, dot(envAt(vWN, 1.0), vec3(0.6))), 0.0, 1.0);
      iblRadiance = envAt(mix(boxed(vWP, wr), wr, 0.15), material.roughness) * mix(0.35, 1.0, occ);
      reflectedLight.directDiffuse = vec3(0.0); reflectedLight.directSpecular = vec3(0.0);
    #else
      #ifdef NOSUN
        reflectedLight.directDiffuse = vec3(0.0); reflectedLight.directSpecular = vec3(0.0);
      #endif
      vec3 up = max(envAt(vec3(0.0, 1.0, 0.0), 1.0), vec3(0.01));
      vec3 here = texture2D(tProbe, vWP.xz / vec2(${W.toFixed(1)}, ${D.toFixed(1)})).rgb;
      vec3 k = clamp(here / up, 0.25, 3.0);
      k = mix(k, vec3(dot(k, vec3(0.333))), 0.35);
      // Ölçü yuxarıya baxan səth üçündür: yan üzlər lampanın yaxınlığından az asılıdır
      k = mix(mix(vec3(1.0), k, 0.35), k, clamp(wn.y, 0.0, 1.0));
      irradiance = envAt(wn, 1.0) * k * PI * AO;
      iblRadiance = envAt(boxed(vWP, wr), material.roughness) * mix(vec3(1.0), k, 0.6) * mix(0.3, 1.0, AO);
    #endif
    radiance = iblRadiance;
  }`

export interface RoomMaterials { shell: THREE.MeshStandardMaterial; props: THREE.MeshStandardMaterial }
export function roomUniforms(a: Assets, id: string) {
  const r = ROOMS.find((v) => v.id === id)!
  return { tMacro: { value: a.macro }, tProbe: { value: a.probe }, roomMin: { value: new THREE.Vector3(r.x0, 0, r.z0) }, roomMax: { value: new THREE.Vector3(r.x1, H, r.z1) }, roomAt: { value: new THREE.Vector3(...ENV_AT[id]!) } }
}
/** Bir material bütün səthləri çəkir: hansı səth olduğu təpədəki "kind" nömrəsindən bilinir. Beləcə otağın bütün əşyaları bir çəkimdir. */
function uber(a: Assets, id: string, env: THREE.Texture, shell: boolean, simple: boolean): THREE.MeshStandardMaterial {
  const m = new THREE.MeshStandardMaterial({ envMap: env, roughness: 1, metalness: 1 })
  if (shell) m.defines = { ...m.defines, LM: '' }
  if (simple) m.defines = { ...m.defines, SIMPLE: '' }
  if (id !== 'open') m.defines = { ...m.defines, NOSUN: '' }
  const u = { ...roomUniforms(a, id), tCol: { value: a.color }, tNor: { value: a.normal }, tAO: { value: a.ao }, tLight: { value: a.light[id]!.map }, kA: { value: kindA }, kB: { value: kindB } }
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u)
    s.vertexShader = s.vertexShader
      .replace('#include <common>', `#include <common>
        attribute vec2 lm; attribute vec3 tint; attribute float kind;
        varying vec2 vU, vL; varying vec3 vT, vWP, vWN; flat varying float vK;`)
      .replace('#include <project_vertex>', `#include <project_vertex>
        vU = uv; vL = lm; vT = tint; vK = kind;
        vWP = (modelMatrix * vec4(transformed, 1.0)).xyz; vWN = normalize(mat3(modelMatrix) * objectNormal);`)
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>
        precision highp sampler2DArray;
        uniform sampler2DArray tCol, tNor; uniform sampler2D tAO, tLight; uniform vec4 kA[${N}], kB[${N}];
        varying vec2 vU, vL; varying vec3 vT, vWP, vWN; flat varying float vK;`)
      .replace('#include <lights_physical_pars_fragment>', `#include <lights_physical_pars_fragment>\n${PARS}`)
      .replace('#include <map_fragment>', `
        int ki = int(vK + 0.5); vec4 A = kA[ki], B = kB[ki];
        vec3 tc = vec3(vU * A.y, A.x);
        vec3 nr = texture(tNor, tc).rgb;
        float mac = texture2D(tMacro, vWP.xz * 0.11 + vWP.y * 0.17).r + texture2D(tMacro, vWP.zx * 0.37 + vWP.y * 0.23).r - 1.0;
        diffuseColor.rgb = vT * mix(texture(tCol, tc).rgb, textureLod(tCol, tc, 20.0).rgb, B.w) * (1.0 + mac * B.y);
        float AO = 1.0;
        #ifndef LM
          AO = pow(texture2D(tAO, vL).r, 0.75);
        #endif`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = clamp(nr.b * A.w * (1.0 - mac * B.y * 0.6), 0.06, 1.0);')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = A.z;')
      .replace('#include <normal_fragment_maps>', `
        #ifndef SIMPLE
        if (B.x > 0.0) {
          vec3 q0 = dFdx(-vViewPosition), q1 = dFdy(-vViewPosition); vec2 s0 = dFdx(vU), s1 = dFdy(vU);
          vec3 q1p = cross(q1, normal), q0p = cross(normal, q0);
          vec3 T = q1p * s0.x + q0p * s1.x, Bt = q1p * s0.y + q0p * s1.y;
          float det = max(dot(T, T), dot(Bt, Bt)), sc = det == 0.0 ? 0.0 : inversesqrt(det);
          vec2 nx = (nr.rg * 2.0 - 1.0) * B.x;
          normal = normalize(T * sc * nx.x - Bt * sc * nx.y + normal * sqrt(max(0.05, 1.0 - dot(nx, nx))));
        }
        #endif`)
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance = vT * B.z;')
      .replace('#include <lights_fragment_maps>', `vec3 iblRadiance;\n${LIGHT}`)
  }
  m.customProgramCacheKey = () => `uber${shell}${simple}${id === 'open'}`
  return m
}
export function roomMaterials(gl: THREE.WebGLRenderer, a: Assets, simple: boolean): { rooms: Record<string, RoomMaterials>; env: Record<string, THREE.Texture>; dispose: () => void } {
  const gen = new THREE.PMREMGenerator(gl)
  const env: Record<string, THREE.Texture> = {}, rooms: Record<string, RoomMaterials> = {}, targets: THREE.WebGLRenderTarget[] = []
  for (const r of ROOMS) {
    const e = a.light[r.id]!.env
    e.mapping = THREE.EquirectangularReflectionMapping
    const t = gen.fromEquirectangular(e)
    targets.push(t)
    env[r.id] = t.texture
    rooms[r.id] = { shell: uber(a, r.id, t.texture, true, simple), props: uber(a, r.id, t.texture, false, simple) }
  }
  gen.dispose()
  return { rooms, env, dispose: () => { targets.forEach((t) => t.dispose()); Object.values(rooms).forEach((m) => { m.shell.dispose(); m.props.dispose() }) } }
}

/** Adi teksturalı material (insan, şəkil, lövhə) – eyni bişmiş işıqla */
export function lit<T extends THREE.MeshStandardMaterial>(a: Assets, id: string, env: THREE.Texture, m: T, person = false): T {
  m.envMap = env
  if (id !== 'open') m.defines = { ...m.defines, NOSUN: '' }
  const u = roomUniforms(a, id)
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u)
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP;')
      .replace('#include <project_vertex>', '#include <project_vertex>\nvWP = (modelMatrix * vec4(transformed, 1.0)).xyz;')
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP;')
      .replace('#include <lights_physical_pars_fragment>', `#include <lights_physical_pars_fragment>\n${PARS}`)
      .replace('#include <lights_fragment_maps>', `vec3 iblRadiance; float AO = 1.0;\n${LIGHT}`)
    // Normal xəritəsinin mavi kanalında kələ-kötürlük saxlanır
    if (person) s.fragmentShader = s.fragmentShader
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = texture2D(normalMap, vNormalMapUv).b;')
      .replace('radiance = iblRadiance;', 'radiance = iblRadiance * (1.0 - 0.92 * smoothstep(0.88, 0.96, roughnessFactor));')
      .replace('#include <normal_fragment_maps>', 'vec3 mapN = vec3(texture2D(normalMap, vNormalMapUv).xy * 2.0 - 1.0, 0.0); mapN.z = sqrt(max(0.05, 1.0 - dot(mapN.xy, mapN.xy))); normal = normalize(tbn * mapN);')
  }
  m.customProgramCacheKey = () => `lit${person}${id === 'open'}`
  return m
}
