import * as T from 'three'

export type CosmicMoodId = 'songket' | 'eclipse' | 'monsoon_gold' | 'merdeka_indigo'

export interface CosmicMoodPreset {
  id: CosmicMoodId
  name: string
  exposure: number
  bloomGain: number
  nebulaGain: number
  voidDepth: number
  nebulaTint: [number, number, number]
  sunColor: string
  sunIntensity: number
  rimColor: string
  rimIntensity: number
  hemiSky: string
  hemiGround: string
}

export const COSMIC_MOODS: readonly CosmicMoodPreset[] = [
  {
    id: 'songket',
    name: 'Songket Nebula',
    exposure: 1.02,
    bloomGain: 1.05,
    nebulaGain: 0.84,
    voidDepth: 1.18,
    nebulaTint: [0.46, 0.16, 0.64],
    sunColor: '#ffbe70',
    sunIntensity: 4.1,
    rimColor: '#3ec4ff',
    rimIntensity: 2.15,
    hemiSky: '#a8d8ff',
    hemiGround: '#5d53b8',
  },
  {
    id: 'eclipse',
    name: 'Deep Void Eclipse',
    exposure: 0.98,
    bloomGain: 1.2,
    nebulaGain: 0.52,
    voidDepth: 1.38,
    nebulaTint: [0.12, 0.24, 0.62],
    sunColor: '#ffd6a1',
    sunIntensity: 3.7,
    rimColor: '#4ff2ff',
    rimIntensity: 2.75,
    hemiSky: '#7ab8f5',
    hemiGround: '#1a2756',
  },
  {
    id: 'monsoon_gold',
    name: 'Solar Monsoon',
    exposure: 1.06,
    bloomGain: 1.18,
    nebulaGain: 0.92,
    voidDepth: 1.12,
    nebulaTint: [0.72, 0.28, 0.18],
    sunColor: '#ffad4c',
    sunIntensity: 4.65,
    rimColor: '#ffde8a',
    rimIntensity: 1.85,
    hemiSky: '#ffd9aa',
    hemiGround: '#552a38',
  },
  {
    id: 'merdeka_indigo',
    name: 'Merdeka Indigo',
    exposure: 1.04,
    bloomGain: 1.28,
    nebulaGain: 0.78,
    voidDepth: 1.24,
    nebulaTint: [0.28, 0.14, 0.76],
    sunColor: '#ffd46b',
    sunIntensity: 4.3,
    rimColor: '#2de6ff',
    rimIntensity: 2.45,
    hemiSky: '#98c4ff',
    hemiGround: '#3d2880',
  },
] as const

export class CosmicAtmosphere {
  currentMood: CosmicMoodId = 'songket'
  exposureOffset = 0
  atmosphereScale = 1
  feelScale = 1
  overdrive = 0

  readonly uniforms = {
    uNebulaGain: { value: 0.84 },
    uVoidDepth: { value: 1.18 },
    uNebulaTint: { value: new T.Color(0.46, 0.16, 0.64) },
    uBloomGain: { value: 1.05 },
  }

  private preset: CosmicMoodPreset = COSMIC_MOODS[0]
  private targetTint = new T.Color(0.46, 0.16, 0.64)
  private targetSun = new T.Color('#ffbe70')
  private targetRim = new T.Color('#3ec4ff')
  private targetHemiSky = new T.Color('#a8d8ff')
  private targetHemiGround = new T.Color('#5d53b8')

  setMood(id: CosmicMoodId) {
    const found = COSMIC_MOODS.find((m) => m.id === id)
    if (!found) return
    this.preset = found
    this.currentMood = found.id
    this.targetTint.setRGB(...found.nebulaTint)
    this.targetSun.set(found.sunColor)
    this.targetRim.set(found.rimColor)
    this.targetHemiSky.set(found.hemiSky)
    this.targetHemiGround.set(found.hemiGround)
  }

  getPreset() {
    return this.preset
  }

  triggerOverdrive() {
    this.overdrive = 1.6
  }

  update(
    dt: number,
    renderer: T.WebGLRenderer,
    lights: { sun: T.DirectionalLight; edge: T.DirectionalLight; hemi: T.HemisphereLight },
  ) {
    const rate = 1 - Math.exp(-dt * 4.5)
    const p = this.preset
    this.overdrive = Math.max(0, this.overdrive - dt * 0.18)

    const targetExp = T.MathUtils.clamp(p.exposure + this.exposureOffset + this.overdrive * 0.1, 0.65, 1.5)
    renderer.toneMappingExposure += (targetExp - renderer.toneMappingExposure) * rate

    this.uniforms.uNebulaGain.value += (p.nebulaGain * this.atmosphereScale - this.uniforms.uNebulaGain.value) * rate
    this.uniforms.uVoidDepth.value += (p.voidDepth - this.uniforms.uVoidDepth.value) * rate
    this.uniforms.uBloomGain.value +=
      (p.bloomGain * this.atmosphereScale + this.overdrive * 0.35 - this.uniforms.uBloomGain.value) * rate
    this.uniforms.uNebulaTint.value.lerp(this.targetTint, rate)

    lights.sun.color.lerp(this.targetSun, rate)
    lights.sun.intensity += (p.sunIntensity + this.overdrive * 0.7 - lights.sun.intensity) * rate
    lights.edge.color.lerp(this.targetRim, rate)
    lights.edge.intensity += (p.rimIntensity - lights.edge.intensity) * rate
    lights.hemi.color.lerp(this.targetHemiSky, rate)
    lights.hemi.groundColor.lerp(this.targetHemiGround, rate)
  }
}
