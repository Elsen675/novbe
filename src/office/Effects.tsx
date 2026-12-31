import { useFrame, useThree } from '@react-three/fiber'
import { N8AOPostPass } from 'n8ao'
import { BloomEffect, BrightnessContrastEffect, EffectComposer, EffectPass, HueSaturationEffect, RenderPass, SMAAEffect, ToneMappingEffect, ToneMappingMode } from 'postprocessing'
import { useEffect, useMemo } from 'react'
import * as THREE from 'three'

/** "Yüksək" rejim: yarım ölçülü AO, kənar hamarlama, yalnız lampa və ekranda zəif parıltı, yüngül rəng tənzimi */
export function Effects() {
  const { gl, scene, camera, size, viewport } = useThree()
  const fx = useMemo(() => {
    const c = new EffectComposer(gl, { frameBufferType: THREE.HalfFloatType, multisampling: 0 })
    c.addPass(new RenderPass(scene, camera))
    const ao = new N8AOPostPass(scene, camera, size.width, size.height)
    ao.configuration.halfRes = true
    ao.configuration.aoRadius = 0.45
    ao.configuration.distanceFalloff = 0.6
    ao.configuration.intensity = 1.6
    ao.configuration.gammaCorrection = false
    ao.setQualityMode('Medium')
    c.addPass(ao)
    const bloom = new BloomEffect({ intensity: 0.18, luminanceThreshold: 1.4, luminanceSmoothing: 0.4, mipmapBlur: true, radius: 0.55 })
    c.addPass(new EffectPass(camera, bloom, new ToneMappingEffect({ mode: ToneMappingMode.NEUTRAL }), new BrightnessContrastEffect({ contrast: 0.04 }), new HueSaturationEffect({ saturation: 0.05 })))
    c.addPass(new EffectPass(camera, new SMAAEffect()))
    return c
  }, [gl, scene, camera]) // ölçü aşağıda ayrıca verilir
  useEffect(() => {
    const old = gl.toneMapping
    gl.toneMapping = THREE.NoToneMapping
    gl.info.autoReset = false // sayğac bütün keçidləri birlikdə saysın
    return () => { gl.info.autoReset = true; gl.toneMapping = old; fx.dispose() }
  }, [gl, fx])
  useEffect(() => fx.setSize(size.width, size.height), [fx, size, viewport.dpr])
  useFrame((_, dt) => { gl.info.reset(); fx.render(dt) }, 1)
  return null
}
